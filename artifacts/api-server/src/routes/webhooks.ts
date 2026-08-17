/**
 * webhooks.ts — Stripe webhook handler.
 *
 * POST /webhooks/stripe — raw body required for signature verification.
 *
 * This route MUST be registered BEFORE express.json() in app.ts so it
 * receives the raw request body (Stripe requires the raw bytes to verify
 * the webhook signature).
 *
 * Security invariants:
 *   - Signature verified on every request with env-specific webhook secret.
 *   - All handlers are idempotent on Stripe event ID.
 *   - Payment state is ONLY updated via verified webhook events — never from
 *     client-submitted data or browser redirects.
 *   - Client-submitted payment IDs or amounts are never trusted.
 *
 * Handled events:
 *   checkout.session.completed   — payment succeeded; mark paid, update rfq
 *   checkout.session.expired     — checkout expired; mark failed
 *   charge.refunded              — refund processed (full or partial)
 *   charge.dispute.created       — dispute/chargeback opened
 *   charge.dispute.updated       — dispute status changed
 *   charge.dispute.funds_reinstated — dispute won; funds returned to merchant
 *   charge.dispute.funds_withdrawn  — dispute lost; funds taken from merchant
 *   charge.dispute.closed        — dispute closed
 */

import { Router, type IRouter, type Request, type Response } from "express";
import { eq, and, sql } from "drizzle-orm";
import {
  db,
  rfqsTable,
  stripePayments,
  stripeDisputes,
} from "@workspace/db";
import { getStripeClient, getWebhookSecret } from "../lib/stripe";
import { appendEvidence } from "../lib/payment-evidence";
import { logger } from "../lib/logger";
import type Stripe from "stripe";

const router: IRouter = Router();

// ─── Idempotency guard ────────────────────────────────────────────────────────

/** Returns true if we have already processed this Stripe event. */
async function isEventProcessed(stripeEventId: string): Promise<boolean> {
  // We store the last processed event ID on the payment row.
  // Also use payment_evidence_events as a secondary idempotency check.
  const result = await db.execute(sql`
    SELECT 1 FROM payment_evidence_events
    WHERE stripe_event_id = ${stripeEventId}
    LIMIT 1
  `);
  return (result.rows?.length ?? 0) > 0;
}

// ─── POST / (mounted at /api/webhooks/stripe in app.ts) ─────────────────────
//
// Processing happens BEFORE the 200 response so Stripe retries on failure.
// All handlers are idempotent — safe for Stripe to retry with the same event.

router.post(
  "/",
  async (req: Request, res: Response): Promise<void> => {
    const sig = req.headers["stripe-signature"];
    if (!sig) {
      res.status(400).json({ error: "Missing stripe-signature header" });
      return;
    }

    let webhookSecret: string;
    try {
      webhookSecret = getWebhookSecret();
    } catch (err) {
      logger.error({ err }, "[webhook] webhook secret not configured — rejecting");
      res.status(500).json({ error: "Webhook secret not configured" });
      return;
    }

    let event: Stripe.Event;
    const stripe = getStripeClient();
    try {
      event = stripe.webhooks.constructEvent(
        req.body as Buffer,
        sig,
        webhookSecret,
      );
    } catch (err) {
      logger.warn({ err }, "[webhook] signature verification failed");
      res.status(400).json({ error: "Webhook signature verification failed" });
      return;
    }

    // Process the event BEFORE responding.
    // If processing fails we return 500 so Stripe retries the event.
    // All handlers must be idempotent (stripe_event_id unique constraint).
    try {
      await handleEvent(event);
      res.status(200).json({ received: true });
    } catch (err) {
      logger.error({ err, eventType: event.type, eventId: event.id }, "[webhook] handler error — returning 500 so Stripe retries");
      res.status(500).json({ error: "Internal processing error" });
    }
  },
);

// ─── Event dispatcher ─────────────────────────────────────────────────────────

async function handleEvent(event: Stripe.Event): Promise<void> {
  logger.info({ eventType: event.type, eventId: event.id }, "[webhook] processing");

  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event);
      break;
    case "checkout.session.expired":
      await handleCheckoutExpired(event);
      break;
    case "charge.refunded":
      await handleChargeRefunded(event);
      break;
    case "charge.dispute.created":
      await handleDisputeCreated(event);
      break;
    case "charge.dispute.updated":
      await handleDisputeUpdated(event);
      break;
    case "charge.dispute.funds_reinstated":
      await handleDisputeClosed(event, "won");
      break;
    case "charge.dispute.funds_withdrawn":
      await handleDisputeClosed(event, "lost");
      break;
    case "charge.dispute.closed":
      await handleDisputeClosed(event, null);
      break;
    default:
      logger.debug({ eventType: event.type }, "[webhook] unhandled event type — ignoring");
  }
}

// ─── checkout.session.completed ───────────────────────────────────────────────

async function handleCheckoutCompleted(event: Stripe.Event): Promise<void> {
  if (await isEventProcessed(event.id)) {
    logger.info({ eventId: event.id }, "[webhook] checkout.session.completed already processed — skipping");
    return;
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const sessionId = session.id;

  const [payment] = await db
    .select()
    .from(stripePayments)
    .where(eq(stripePayments.stripeCheckoutSessionId, sessionId));

  if (!payment) {
    // No record found by session ID — try looking up by metadata.payment_id
    // (set in Phase 4 metadata during checkout). This handles the edge case where
    // the session was created but binding the session ID to the payment record
    // failed transiently.
    const metaPaymentId = typeof (event.data.object as any).metadata?.payment_id === "string"
      ? parseInt((event.data.object as any).metadata.payment_id, 10)
      : null;
    if (metaPaymentId && !isNaN(metaPaymentId)) {
      const [byId] = await db.select().from(stripePayments).where(eq(stripePayments.id, metaPaymentId));
      if (byId) {
        // Reconcile: bind the session ID to this record if it's still pending
        if (byId.paymentStatus === "pending" && !byId.stripeCheckoutSessionId) {
          await db.execute(sql`
            UPDATE stripe_payments SET stripe_checkout_session_id = ${sessionId}, updated_at = NOW()
            WHERE id = ${metaPaymentId}
          `);
        }
        // Re-fetch with session ID for unified processing path below
        const [reconciled] = await db.select().from(stripePayments).where(eq(stripePayments.id, metaPaymentId));
        if (reconciled) {
          logger.info({ paymentId: metaPaymentId, sessionId }, "[webhook] reconciled payment record via metadata.payment_id");
          return reconcileAndMarkPaid(event, reconciled, session);
        }
      }
    }
    // Still not found — throw so Stripe retries
    throw new Error(`[webhook] checkout.session.completed: no payment record for session ${sessionId} — Stripe will retry`);
  }

  // Guard: a superseded payment record means the customer completed a stale
  // session URL.  Flow into reconcileAndMarkPaid — its atomic RFQ lock will
  // either credit the payment (if no paid record exists) or auto-refund it
  // (if the RFQ is already paid).
  if (payment.paymentStatus === "superseded" || payment.paymentStatus === "failed") {
    logger.warn(
      { paymentId: payment.id, paymentStatus: payment.paymentStatus, sessionId },
      "[webhook] checkout.session.completed for a superseded/failed payment — reconciling via atomic lock",
    );
  }

  return reconcileAndMarkPaid(event, payment, session);
}

// ─── reconcileAndMarkPaid ─────────────────────────────────────────────────────
// Credits exactly one payment per RFQ using a SELECT … FOR UPDATE on the rfq
// row.  If the RFQ is already paid when we acquire the lock, the incoming
// payment is a duplicate: we initiate a Stripe refund immediately and throw on
// refund failure so Stripe retries the webhook.
//
// Called from:
//   • Normal checkout.session.completed (pending record)
//   • Superseded/failed record completions (both paths converge here)
//   • Metadata-reconciliation fallback (session ID lookup miss)
//
async function reconcileAndMarkPaid(
  event: Stripe.Event,
  payment: typeof stripePayments.$inferSelect,
  session: Stripe.Checkout.Session,
): Promise<void> {
  const sessionId = session.id;
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : payment.stripePaymentIntentId;
  const customerId =
    typeof session.customer === "string" ? session.customer : null;
  const now = new Date();

  // ── Atomic credit with duplicate guard ────────────────────────────────────
  // Lock the RFQ row so that two concurrent checkout.session.completed events
  // (e.g. old superseded session + new session) cannot both be credited.
  // One request wins the lock and marks the RFQ paid; the second sees
  // payment_status='paid' and exits with isDuplicateCharge=true.
  let isDuplicateCharge = false;

  if (payment.rfqId) {
    await db.transaction(async (tx) => {
      const rfqLock = await tx.execute<{ id: number; payment_status: string }>(sql`
        SELECT id, payment_status FROM rfqs WHERE id = ${payment.rfqId} FOR UPDATE
      `);
      const lockedRfq = rfqLock.rows[0];

      if (lockedRfq && lockedRfq.payment_status === "paid") {
        // RFQ already credited — check if this is the SAME payment being
        // retried (idempotent delivery) or a genuinely different charge.
        const paidRecord = await tx.execute<{ id: number }>(sql`
          SELECT id FROM stripe_payments
          WHERE rfq_id = ${payment.rfqId} AND payment_status = 'paid'
          ORDER BY paid_at DESC LIMIT 1
        `);
        if (paidRecord.rows[0]?.id === payment.id) {
          // Same payment, same session — idempotent delivery; do nothing in the
          // transaction so appendEvidence's stripeEventId UNIQUE constraint
          // handles the dedup after we return.
          return; // transaction commits; isDuplicateCharge remains false
        }
        // Different payment → genuine duplicate charge
        isDuplicateCharge = true;
        // Mark this payment for refund (do not mark as 'paid')
        await tx.execute(sql`
          UPDATE stripe_payments
          SET payment_status     = 'failed',
              refund_status      = 'pending',
              refund_reason      = 'duplicate_charge_auto_refund',
              last_stripe_event_id = ${event.id},
              updated_at         = NOW()
          WHERE id = ${payment.id}
        `);
        return; // transaction commits; isDuplicateCharge handled below
      }

      // Credit: mark both the payment record and the RFQ as paid inside the lock
      await tx.execute(sql`
        UPDATE stripe_payments
        SET payment_status          = 'paid',
            stripe_payment_intent_id = COALESCE(${paymentIntentId}, stripe_payment_intent_id),
            stripe_customer_id       = COALESCE(${customerId}, stripe_customer_id),
            last_stripe_event_id     = ${event.id},
            paid_at                  = ${now},
            updated_at               = ${now}
        WHERE id = ${payment.id}
      `);
      await tx.execute(sql`
        UPDATE rfqs SET payment_status = 'paid' WHERE id = ${payment.rfqId}
      `);
    });
  } else {
    // No rfqId — orphaned payment, credit it unconditionally
    await db
      .update(stripePayments)
      .set({
        paymentStatus: "paid",
        stripePaymentIntentId: paymentIntentId ?? payment.stripePaymentIntentId,
        stripeCustomerId: customerId ?? payment.stripeCustomerId,
        lastStripeEventId: event.id,
        paidAt: now,
        updatedAt: now,
      })
      .where(eq(stripePayments.id, payment.id));
  }

  // ── Handle duplicate charge ───────────────────────────────────────────────
  if (isDuplicateCharge) {
    logger.error(
      { paymentId: payment.id, rfqId: payment.rfqId, paymentIntentId, sessionId },
      "[webhook] DUPLICATE CHARGE — RFQ already paid; initiating auto-refund",
    );
    if (paymentIntentId) {
      // Throws on failure so Stripe retries the webhook — giving us another
      // chance to issue the refund rather than silently losing it.
      const stripeForRefund = getStripeClient();
      await stripeForRefund.refunds.create({
        payment_intent: paymentIntentId,
        reason: "duplicate",
        metadata: {
          duplicate_payment_id: String(payment.id),
          rfq_id: String(payment.rfqId),
        },
      });
      await db.execute(sql`
        UPDATE stripe_payments
        SET refund_status = 'full', updated_at = NOW()
        WHERE id = ${payment.id}
      `);
      await appendEvidence({
        paymentId: payment.id,
        rfqId: payment.rfqId,
        replitUserId: payment.replitUserId,
        eventType: "admin_refund_issued",
        stripeEventId: event.id,
        occurredAt: new Date(),
        payload: {
          reason: "duplicate_charge_auto_refund",
          stripePaymentIntentId: paymentIntentId,
        },
      });
      logger.info({ paymentId: payment.id }, "[webhook] duplicate charge auto-refunded");
    } else {
      // No payment intent ID — log critical; manual review required
      logger.error(
        { paymentId: payment.id, rfqId: payment.rfqId },
        "[webhook] CRITICAL: duplicate charge detected but no paymentIntentId — manual refund required",
      );
    }
    return;
  }

  // ── Append evidence for the confirmed payment ─────────────────────────────
  await appendEvidence({
    paymentId: payment.id,
    rfqId: payment.rfqId,
    replitUserId: payment.replitUserId,
    eventType: "payment_confirmed",
    stripeEventId: event.id,
    occurredAt: now,
    payload: {
      stripeSessionId: sessionId,
      stripePaymentIntentId: paymentIntentId,
      stripeCustomerId: customerId,
      amountEurCents: session.amount_total,
      currency: session.currency,
      rfqNumber: payment.rfqNumber,
      productKey: payment.productKey,
      termsVersion: payment.termsVersion,
    },
  });

  logger.info({ paymentId: payment.id, rfqId: payment.rfqId }, "[webhook] payment marked paid");
}

// ─── checkout.session.expired ─────────────────────────────────────────────────

async function handleCheckoutExpired(event: Stripe.Event): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const session = event.data.object as Stripe.Checkout.Session;
  const sessionId = session.id;

  const [payment] = await db
    .select()
    .from(stripePayments)
    .where(eq(stripePayments.stripeCheckoutSessionId, sessionId));

  if (!payment) {
    // Throw so Stripe retries in case of a race between session creation and DB insert.
    throw new Error(`[webhook] checkout.session.expired: no payment record for session ${sessionId} — Stripe will retry`);
  }

  await db
    .update(stripePayments)
    .set({ paymentStatus: "failed", lastStripeEventId: event.id, updatedAt: new Date() })
    .where(eq(stripePayments.id, payment.id));

  // Revert RFQ payment status to unpaid ONLY if no other paid payment exists
  // for this RFQ. A stale expired session for a superseded checkout must not
  // overwrite the "paid" state that a newer completed session established.
  if (payment.rfqId) {
    const paidRows = await db
      .select({ id: stripePayments.id })
      .from(stripePayments)
      .where(and(
        eq(stripePayments.rfqId, payment.rfqId),
        eq(stripePayments.paymentStatus, "paid"),
      ));

    if (paidRows.length === 0) {
      await db
        .update(rfqsTable)
        .set({ paymentStatus: "unpaid" })
        .where(eq(rfqsTable.id, payment.rfqId));
    } else {
      logger.info({ paymentId: payment.id, rfqId: payment.rfqId },
        "[webhook] checkout expired but a paid session exists — RFQ payment status preserved");
    }
  }

  await appendEvidence({
    paymentId: payment.id,
    rfqId: payment.rfqId,
    replitUserId: payment.replitUserId,
    eventType: "payment_failed",
    stripeEventId: event.id,
    payload: { stripeSessionId: sessionId, reason: "checkout_expired" },
  });

  logger.info({ paymentId: payment.id }, "[webhook] checkout expired — payment marked failed");
}

// ─── charge.refunded ──────────────────────────────────────────────────────────

async function handleChargeRefunded(event: Stripe.Event): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const charge = event.data.object as Stripe.Charge;
  const paymentIntentId =
    typeof charge.payment_intent === "string" ? charge.payment_intent : null;

  if (!paymentIntentId) {
    logger.warn({ chargeId: charge.id }, "[webhook] charge.refunded — no payment_intent, skipping");
    return;
  }

  const [payment] = await db
    .select()
    .from(stripePayments)
    .where(eq(stripePayments.stripePaymentIntentId, paymentIntentId));

  if (!payment) {
    throw new Error(`[webhook] charge.refunded: no payment record for payment_intent ${paymentIntentId} — Stripe will retry`);
  }

  const refundedAmount = charge.amount_refunded;
  const isFullRefund = refundedAmount >= charge.amount;
  const refundStatus = isFullRefund ? "full" : "partial";
  const paymentStatus = isFullRefund ? "refunded" : payment.paymentStatus;

  // Get the latest refund ID from charge.refunds
  const latestRefund = charge.refunds?.data?.[0];

  await db
    .update(stripePayments)
    .set({
      refundStatus,
      paymentStatus,
      refundedAmountEurCents: refundedAmount,
      stripeRefundId: latestRefund?.id ?? payment.stripeRefundId,
      refundedAt: new Date(),
      lastStripeEventId: event.id,
      updatedAt: new Date(),
    })
    .where(eq(stripePayments.id, payment.id));

  if (isFullRefund && payment.rfqId) {
    await db
      .update(rfqsTable)
      .set({ paymentStatus: "refunded" })
      .where(eq(rfqsTable.id, payment.rfqId));
  }

  await appendEvidence({
    paymentId: payment.id,
    rfqId: payment.rfqId,
    replitUserId: payment.replitUserId,
    eventType: "refund_issued",
    stripeEventId: event.id,
    payload: {
      chargeId: charge.id,
      refundStatus,
      refundedAmountEurCents: refundedAmount,
      totalChargeAmountEurCents: charge.amount,
      stripeRefundId: latestRefund?.id,
      isFullRefund,
    },
  });
}

// ─── charge.dispute.created ───────────────────────────────────────────────────

async function handleDisputeCreated(event: Stripe.Event): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const dispute = event.data.object as Stripe.Dispute;
  const paymentIntentId =
    typeof dispute.payment_intent === "string" ? dispute.payment_intent : null;
  const chargeId =
    typeof dispute.charge === "string" ? dispute.charge : null;

  // Find the payment by payment_intent or charge
  let payment = null;
  if (paymentIntentId) {
    const rows = await db
      .select()
      .from(stripePayments)
      .where(eq(stripePayments.stripePaymentIntentId, paymentIntentId));
    payment = rows[0] ?? null;
  }
  if (!payment && chargeId) {
    const rows = await db
      .select()
      .from(stripePayments)
      .where(eq(stripePayments.stripeChargeId, chargeId));
    payment = rows[0] ?? null;
  }

  if (!payment) {
    throw new Error(`[webhook] charge.dispute.created: no payment record for dispute ${dispute.id} — Stripe will retry`);
  }

  const deadline = dispute.evidence_details?.due_by
    ? new Date(dispute.evidence_details.due_by * 1000)
    : null;

  // Create dispute record
  await db.execute(sql`
    INSERT INTO stripe_disputes (
      payment_id, rfq_id, replit_user_id,
      stripe_dispute_id, stripe_charge_id, stripe_payment_intent_id,
      dispute_status, dispute_reason, amount_eur_cents, currency,
      stripe_deadline, is_charge_refunded,
      has_transaction_summary, has_tos_acceptance, has_product_description,
      has_pricing_at_purchase,
      stripe_dispute_raw, dispute_created_at, created_at, updated_at
    ) VALUES (
      ${payment.id},
      ${payment.rfqId ?? null},
      ${payment.replitUserId ?? null},
      ${dispute.id},
      ${chargeId},
      ${paymentIntentId},
      ${dispute.status},
      ${dispute.reason},
      ${dispute.amount},
      ${dispute.currency.toUpperCase()},
      ${deadline},
      ${dispute.is_charge_refundable},
      TRUE,
      (SELECT COUNT(*) > 0 FROM payment_evidence_events
        WHERE payment_id = ${payment.id} AND event_type = 'tos_accepted'),
      TRUE,
      TRUE,
      ${JSON.stringify(dispute)},
      ${new Date(dispute.created * 1000)},
      NOW(),
      NOW()
    )
    ON CONFLICT (stripe_dispute_id) DO NOTHING
  `);

  // Update payment dispute state
  await db
    .update(stripePayments)
    .set({
      disputeStatus: dispute.status,
      stripeDisputeId: dispute.id,
      paymentStatus: "disputed",
      lastStripeEventId: event.id,
      updatedAt: new Date(),
    })
    .where(eq(stripePayments.id, payment.id));

  if (payment.rfqId) {
    await db
      .update(rfqsTable)
      .set({ paymentStatus: "disputed" })
      .where(eq(rfqsTable.id, payment.rfqId));
  }

  await appendEvidence({
    paymentId: payment.id,
    rfqId: payment.rfqId,
    replitUserId: payment.replitUserId,
    eventType: "dispute_created",
    stripeEventId: event.id,
    payload: {
      stripeDisputeId: dispute.id,
      disputeStatus: dispute.status,
      disputeReason: dispute.reason,
      amountEurCents: dispute.amount,
      currency: dispute.currency,
      stripeDeadline: deadline?.toISOString(),
      rfqNumber: payment.rfqNumber,
      productKey: payment.productKey,
      termsVersion: payment.termsVersion,
      productDescription: payment.productDescription,
      priceEurCents: payment.priceEurCents,
      customerEmail: payment.customerEmail,
    },
  });

  logger.warn({ paymentId: payment.id, disputeId: dispute.id, reason: dispute.reason }, "[webhook] dispute created");
}

// ─── charge.dispute.updated ───────────────────────────────────────────────────

async function handleDisputeUpdated(event: Stripe.Event): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const dispute = event.data.object as Stripe.Dispute;

  const [disputeRecord] = await db
    .select({ id: stripeDisputes.id, paymentId: stripeDisputes.paymentId, rfqId: stripeDisputes.rfqId, replitUserId: stripeDisputes.replitUserId })
    .from(stripeDisputes)
    .where(eq(stripeDisputes.stripeDisputeId, dispute.id));

  if (!disputeRecord) {
    throw new Error(`[webhook] charge.dispute.updated: no dispute record for ${dispute.id} — Stripe will retry`);
  }

  const deadline = dispute.evidence_details?.due_by
    ? new Date(dispute.evidence_details.due_by * 1000)
    : null;

  await db.execute(sql`
    UPDATE stripe_disputes SET
      dispute_status = ${dispute.status},
      stripe_deadline = ${deadline},
      is_charge_refunded = ${dispute.is_charge_refundable},
      stripe_dispute_raw = ${JSON.stringify(dispute)},
      updated_at = NOW()
    WHERE id = ${disputeRecord.id}
  `);

  await db
    .update(stripePayments)
    .set({ disputeStatus: dispute.status, lastStripeEventId: event.id, updatedAt: new Date() })
    .where(eq(stripePayments.id, disputeRecord.paymentId));

  await appendEvidence({
    paymentId: disputeRecord.paymentId,
    rfqId: disputeRecord.rfqId,
    replitUserId: disputeRecord.replitUserId,
    eventType: "dispute_updated",
    stripeEventId: event.id,
    payload: {
      stripeDisputeId: dispute.id,
      disputeStatus: dispute.status,
      stripeDeadline: deadline?.toISOString(),
      isChargeRefunded: dispute.is_charge_refundable,
    },
  });
}

// ─── charge.dispute.closed / funds_reinstated / funds_withdrawn ──────────────

async function handleDisputeClosed(event: Stripe.Event, outcome: "won" | "lost" | null): Promise<void> {
  if (await isEventProcessed(event.id)) return;

  const dispute = event.data.object as Stripe.Dispute;

  const [disputeRecord] = await db
    .select({ id: stripeDisputes.id, paymentId: stripeDisputes.paymentId, rfqId: stripeDisputes.rfqId, replitUserId: stripeDisputes.replitUserId })
    .from(stripeDisputes)
    .where(eq(stripeDisputes.stripeDisputeId, dispute.id));

  if (!disputeRecord) {
    throw new Error(`[webhook] ${event.type}: no dispute record for ${dispute.id} — Stripe will retry`);
  }

  const finalStatus = outcome ?? dispute.status;
  const now = new Date();

  await db.execute(sql`
    UPDATE stripe_disputes SET
      dispute_status = ${finalStatus},
      dispute_closed_at = ${now},
      is_charge_refunded = ${dispute.is_charge_refundable},
      stripe_dispute_raw = ${JSON.stringify(dispute)},
      updated_at = NOW()
    WHERE id = ${disputeRecord.id}
  `);

  await db
    .update(stripePayments)
    .set({ disputeStatus: finalStatus, lastStripeEventId: event.id, updatedAt: now })
    .where(eq(stripePayments.id, disputeRecord.paymentId));

  const eventType =
    event.type === "charge.dispute.funds_reinstated" ? "dispute_won" :
    event.type === "charge.dispute.funds_withdrawn"  ? "dispute_lost" :
    "dispute_closed";

  await appendEvidence({
    paymentId: disputeRecord.paymentId,
    rfqId: disputeRecord.rfqId,
    replitUserId: disputeRecord.replitUserId,
    eventType,
    stripeEventId: event.id,
    payload: {
      stripeDisputeId: dispute.id,
      disputeStatus: finalStatus,
      outcome,
      isChargeRefunded: dispute.is_charge_refundable,
    },
  });

  logger.info({ disputeId: dispute.id, outcome: finalStatus }, "[webhook] dispute closed");
}

export default router;
