/**
 * payments.ts — Customer payment routes (Stripe Checkout).
 *
 * POST /payments/checkout   — create a Stripe Checkout session for an RFQ
 * GET  /payments/:id        — get payment record by internal ID (auth-required)
 * GET  /payments/by-rfq/:rfqId — get payment for an RFQ (auth-required)
 *
 * Security invariants:
 *   - Auth required: unauthenticated users cannot initiate or query payments.
 *   - Ownership enforced: a user can only query their own payment.
 *   - All pricing comes from server-side config — never from client input.
 *   - Browser redirect never marks a payment paid; only webhook events can.
 */

import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import {
  db,
  rfqsTable,
  stripePayments,
  stripePaymentConfig,
} from "@workspace/db";
import { requireAuth } from "../lib/auth";
import { getStripeClient, currentStripeMode } from "../lib/stripe";
import { appendEvidence } from "../lib/payment-evidence";
import { logger } from "../lib/logger";
import rateLimit from "express-rate-limit";

const router: IRouter = Router();

const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many checkout attempts — please wait before trying again." },
});

// ─── Product key constant ─────────────────────────────────────────────────────

export const PROFESSIONAL_FEASIBILITY_KEY = "professional_feasibility_report";

/** Compute VAT-inclusive total in cents. */
function computeTotal(priceEurCents: number, vatRatePct: number): number {
  return priceEurCents + Math.round(priceEurCents * vatRatePct / 100);
}

// ─── GET /payments/config — PUBLIC safe pricing info ────────────────────────
// Returns only data a customer needs to display the checkout page.
// No admin auth required — prices/descriptions are not sensitive.

router.get("/payments/config", async (_req, res): Promise<void> => {
  const [config] = await db
    .select({
      productKey:         stripePaymentConfig.productKey,
      productName:        stripePaymentConfig.productName,
      productDescription: stripePaymentConfig.productDescription,
      priceEurCents:      stripePaymentConfig.priceEurCents,
      currency:           stripePaymentConfig.currency,
      vatRatePct:         stripePaymentConfig.vatRatePct,
      termsVersion:       stripePaymentConfig.termsVersion,
      isActive:           stripePaymentConfig.isActive,
    })
    .from(stripePaymentConfig)
    .where(eq(stripePaymentConfig.productKey, PROFESSIONAL_FEASIBILITY_KEY));

  if (!config) {
    res.json({
      productKey: PROFESSIONAL_FEASIBILITY_KEY,
      productName: "Professional Feasibility Report",
      productDescription: "",
      priceEurCents: 0,
      currency: "EUR",
      vatRatePct: 0,
      totalEurCents: 0,
      termsVersion: "v1",
      isActive: false,
    });
    return;
  }

  res.json({
    ...config,
    totalEurCents: computeTotal(config.priceEurCents, config.vatRatePct),
  });
});

// ─── POST /payments/checkout ──────────────────────────────────────────────────

router.post(
  "/payments/checkout",
  requireAuth,
  checkoutLimiter,
  async (req, res): Promise<void> => {
    const { rfqId, tosAccepted } = req.body as { rfqId?: unknown; tosAccepted?: unknown };
    const userId = req.user!.id;

    if (!tosAccepted) {
      res.status(400).json({ error: "Terms of Service acceptance is required (tosAccepted: true)" });
      return;
    }

    if (!rfqId || typeof rfqId !== "number") {
      res.status(400).json({ error: "rfqId (integer) is required" });
      return;
    }

    // ── PHASE 1: Claim the RFQ slot (transaction + row lock) ─────────────
    //
    // To prevent two concurrent requests from both creating chargeable Stripe
    // sessions, we use a SELECT … FOR UPDATE transaction that:
    //   a) Locks the rfq row so concurrent requests queue
    //   b) Validates ownership, paid guard, and product config inside the lock
    //   c) Marks any existing pending payment records as 'superseded'
    //   d) Inserts a new payment record with stripeCheckoutSessionId=NULL
    //      (the record is durable before any Stripe call is made)
    //   e) Marks rfq.paymentStatus = 'pending' atomically
    //   f) COMMITS — lock released; second concurrent request now sees a
    //      pending record and supersedes it rather than creating a duplicate
    //
    // All post-claim Stripe API calls happen after commit so no DB lock is
    // held during external I/O.

    type ClaimResult = {
      rfq: {
        id: number; rfqNumber: string; replitUserId: string | null;
        email: string | null; contactName: string | null; company: string | null; status: string | null;
      };
      payment: { id: number; rfqId: number | null };
      config: {
        productKey: string; productName: string; productDescription: string;
        priceEurCents: number; chargedTotalEurCents: number; currency: string;
        vatRatePct: number; termsVersion: string; isActive: boolean;
      };
      supersededSessionIds: string[];
      mode: string;
    };

    let claim: ClaimResult;
    try {
      claim = await db.transaction(async (tx) => {
        // Lock the rfq row
        const lockResult = await tx.execute<{
          id: number; rfq_number: string; replit_user_id: string | null;
          payment_status: string; email: string | null;
          contact_name: string | null; company: string | null; status: string | null;
        }>(sql`
          SELECT id, rfq_number, replit_user_id, payment_status,
                 email, contact_name, company, status
          FROM rfqs WHERE id = ${rfqId} FOR UPDATE
        `);

        const lockedRfq = lockResult.rows[0];
        if (!lockedRfq) {
          throw Object.assign(new Error("RFQ not found"), { statusCode: 404 });
        }
        if (lockedRfq.replit_user_id !== userId) {
          throw Object.assign(new Error("You do not own this RFQ"), { statusCode: 403 });
        }
        if (lockedRfq.payment_status === "paid") {
          throw Object.assign(new Error("This RFQ has already been paid for"), { statusCode: 409 });
        }

        // Validate product config inside the lock so we don't claim 'pending'
        // on an inactive or unconfigured product
        const configResult = await tx.execute<{
          product_key: string; product_name: string; product_description: string;
          price_eur_cents: number; currency: string;
          vat_rate_pct: number; terms_version: string; is_active: boolean;
        }>(sql`
          SELECT product_key, product_name, product_description, price_eur_cents,
                 currency, vat_rate_pct, terms_version, is_active
          FROM stripe_payment_config WHERE product_key = ${PROFESSIONAL_FEASIBILITY_KEY}
        `);
        const cfg = configResult.rows[0];
        if (!cfg) {
          throw Object.assign(
            new Error("Payment configuration not found. Please contact support@procuraess.fi."),
            { statusCode: 503 }
          );
        }
        if (!cfg.is_active) {
          throw Object.assign(
            new Error("Online payment is not yet active for this product. Please contact support@procuraess.fi."),
            { statusCode: 503 }
          );
        }
        if (cfg.price_eur_cents <= 0) {
          throw Object.assign(
            new Error("Product price has not been configured. Please contact support@procuraess.fi."),
            { statusCode: 503 }
          );
        }

        const totalEurCentsTx = computeTotal(cfg.price_eur_cents, cfg.vat_rate_pct);
        const modeTx = currentStripeMode();

        // Inspect existing pending payment records (inside lock)
        // Distinguish in-flight claims (NULL session_id, recent) from
        // ready-to-supersede claims (bound session_id):
        //   • NULL session_id + age < 60s → another request is actively
        //     creating its Stripe session right now → return 409 so the
        //     customer retries rather than racing to create a duplicate session.
        //   • NULL session_id + age ≥ 60s → stale abandoned claim (server
        //     crashed mid-flight) → supersede safely.
        //   • non-NULL session_id → fully bound; expire old session, supersede.
        const oldResult = await tx.execute<{
          id: number; stripe_checkout_session_id: string | null; created_at: string;
        }>(sql`
          SELECT id, stripe_checkout_session_id, created_at
          FROM stripe_payments
          WHERE rfq_id = ${rfqId} AND payment_status = 'pending'
        `);

        const supersededSessionIds: string[] = [];
        for (const old of oldResult.rows) {
          if (!old.stripe_checkout_session_id) {
            // NULL session_id — check age
            const ageMs = Date.now() - new Date(old.created_at).getTime();
            if (ageMs < 60_000) {
              // In-flight: another request is creating a session RIGHT NOW.
              // Tell the customer to retry rather than racing.
              throw Object.assign(
                new Error("A checkout session is already being created for this request. Please try again in a moment."),
                { statusCode: 429 }
              );
            }
            // Stale (> 60 s) — supersede without an old session to expire
          } else {
            supersededSessionIds.push(old.stripe_checkout_session_id);
          }
          await tx.execute(sql`
            UPDATE stripe_payments
            SET payment_status = 'superseded', updated_at = NOW()
            WHERE id = ${old.id}
          `);
        }

        // Claim: insert payment record with NULL session ID (durable before Stripe call)
        const now = new Date();
        const insertResult = await tx.execute<{ id: number; rfq_id: number | null }>(sql`
          INSERT INTO stripe_payments (
            rfq_id, replit_user_id, stripe_checkout_session_id,
            payment_status, stripe_mode,
            product_key, product_name, product_description,
            price_eur_cents, charged_total_eur_cents, currency, vat_rate_pct, terms_version,
            customer_email, customer_name, rfq_number,
            checkout_created_at, created_at, updated_at
          ) VALUES (
            ${rfqId}, ${userId}, NULL,
            'pending', ${modeTx},
            ${cfg.product_key}, ${cfg.product_name}, ${cfg.product_description},
            ${cfg.price_eur_cents}, ${totalEurCentsTx}, ${cfg.currency}, ${cfg.vat_rate_pct}, ${cfg.terms_version},
            ${lockedRfq.email}, ${lockedRfq.contact_name}, ${lockedRfq.rfq_number},
            ${now}, ${now}, ${now}
          ) RETURNING id, rfq_id
        `);
        const newPayment = insertResult.rows[0];
        if (!newPayment) throw new Error("Failed to create payment record");

        // Mark RFQ as pending atomically
        await tx.execute(sql`UPDATE rfqs SET payment_status = 'pending' WHERE id = ${rfqId}`);

        return {
          rfq: {
            id: lockedRfq.id,
            rfqNumber: lockedRfq.rfq_number,
            replitUserId: lockedRfq.replit_user_id,
            email: lockedRfq.email,
            contactName: lockedRfq.contact_name,
            company: lockedRfq.company,
            status: lockedRfq.status,
          },
          payment: { id: newPayment.id, rfqId: newPayment.rfq_id },
          config: {
            productKey: cfg.product_key, productName: cfg.product_name,
            productDescription: cfg.product_description, priceEurCents: cfg.price_eur_cents,
            chargedTotalEurCents: totalEurCentsTx, currency: cfg.currency,
            vatRatePct: cfg.vat_rate_pct, termsVersion: cfg.terms_version, isActive: cfg.is_active,
          },
          supersededSessionIds,
          mode: modeTx,
        };
      });
    } catch (txErr: unknown) {
      const e = txErr as { statusCode?: number; message?: string };
      const status = e.statusCode ?? 500;
      const message = e.message ?? "Checkout initialization failed";
      if (status === 404) { res.status(404).json({ error: message }); return; }
      if (status === 403) { res.status(403).json({ error: message }); return; }
      if (status === 409) { res.status(409).json({ error: message }); return; }
      if (status === 503) { res.status(503).json({ error: message }); return; }
      if (status === 429) { res.status(429).json({ error: message }); return; }
      logger.error({ err: txErr, rfqId, userId }, "[payments] checkout claim transaction failed");
      res.status(500).json({ error: "Failed to initialize checkout. Please try again." });
      return;
    }

    const { rfq, payment, config, supersededSessionIds, mode } = claim;
    const totalEurCents = config.chargedTotalEurCents;

    // ── PHASE 2: Expire superseded Stripe sessions (best-effort, outside lock) ──
    // Old pending sessions captured in Phase 1 are now expired so customers
    // cannot complete a payment on a superseded session URL.
    const stripe = getStripeClient();
    for (const oldSessionId of supersededSessionIds) {
      try {
        await stripe.checkout.sessions.expire(oldSessionId);
        logger.info({ oldSessionId }, "[payments] expired superseded checkout session");
      } catch (expireErr) {
        // Session may already be expired/completed — log and continue
        logger.warn({ err: expireErr, oldSessionId }, "[payments] could not expire superseded session");
      }
    }

    // ── PHASE 3: Create Stripe Checkout Session ────────────────────────────
    // Use FRONTEND_URL directly — the same pattern all other server-side
    // email/redirect URL builders use.  Do NOT append /procura-ess; that is
    // only the Replit dev-preview path prefix, not a real production segment.
    const baseUrl = process.env.FRONTEND_URL ?? "https://procuraess.fi";
    // Idempotency key scoped to this payment attempt — prevents Stripe from
    // creating a duplicate session if we retry due to a network timeout.
    const stripeIdempotencyKey = `checkout_payment_${payment.id}`;

    let session;
    try {
      session = await stripe.checkout.sessions.create(
        {
          mode: "payment",
          currency: config.currency.toLowerCase(),
          line_items: [
            {
              price_data: {
                currency: config.currency.toLowerCase(),
                product_data: {
                  name: config.productName,
                  description: config.productDescription,
                  metadata: {
                    product_key: config.productKey,
                    terms_version: config.termsVersion,
                    rfq_number: rfq.rfqNumber,
                  },
                },
                // VAT-inclusive total — same amount displayed to the customer
                unit_amount: totalEurCents,
              },
              quantity: 1,
            },
          ],
          customer_email: rfq.email ?? undefined,
          metadata: {
            rfq_id: String(rfq.id),
            rfq_number: rfq.rfqNumber,
            replit_user_id: userId,
            product_key: config.productKey,
            terms_version: config.termsVersion,
            stripe_mode: mode,
            payment_id: String(payment.id), // link back to our payment record
          },
          success_url: `${baseUrl}/payment/success?rfqNumber=${encodeURIComponent(rfq.rfqNumber)}&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${baseUrl}/payment/cancel?rfqId=${rfq.id}&rfqNumber=${encodeURIComponent(rfq.rfqNumber)}`,
          payment_intent_data: {
            metadata: {
              rfq_id: String(rfq.id),
              rfq_number: rfq.rfqNumber,
              replit_user_id: userId,
              product_key: config.productKey,
              payment_id: String(payment.id),
            },
          },
        },
        { idempotencyKey: stripeIdempotencyKey },
      );
    } catch (stripeErr) {
      // Compensation: cancel the payment claim so the customer can retry
      logger.error({ err: stripeErr, rfqId, paymentId: payment.id }, "[payments] Stripe session creation failed — reverting claim");
      try {
        await db.execute(sql`
          UPDATE stripe_payments SET payment_status = 'failed', updated_at = NOW() WHERE id = ${payment.id}
        `);
        // Revert RFQ only if no other paid payment exists
        const paid = await db.execute<{ id: number }>(sql`
          SELECT id FROM stripe_payments WHERE rfq_id = ${rfq.id} AND payment_status = 'paid' LIMIT 1
        `);
        if (paid.rows.length === 0) {
          await db.execute(sql`UPDATE rfqs SET payment_status = 'unpaid' WHERE id = ${rfq.id}`);
        }
      } catch (compensationErr) {
        logger.error({ err: compensationErr }, "[payments] compensation after Stripe failure also failed");
      }
      res.status(502).json({ error: "Payment gateway error. Please try again or contact support." });
      return;
    }

    // ── PHASE 4: Bind Stripe session ID to payment record ─────────────────
    // Atomically bind the Stripe session ID using a conditional UPDATE that
    // only succeeds if our payment record is still 'pending'.  If it was
    // superseded by a concurrent request between Phase 1's commit and now,
    // RETURNING returns zero rows — we detect this, expire the newly created
    // Stripe session, and return an error rather than handing the customer a
    // URL with no backing payment record.
    let bindRowCount = 0;
    try {
      const bindResult = await db.execute<{ id: number }>(sql`
        UPDATE stripe_payments
        SET stripe_checkout_session_id = ${session.id}, updated_at = NOW()
        WHERE id = ${payment.id} AND payment_status = 'pending'
        RETURNING id
      `);
      bindRowCount = bindResult.rows.length;
    } catch (updateErr) {
      logger.error({ err: updateErr, sessionId: session.id, paymentId: payment.id },
        "[payments] Phase 4 bind query threw — expiring session (compensation)");
      try { await stripe.checkout.sessions.expire(session.id); } catch (_) {}
      res.status(500).json({ error: "Failed to record checkout session. Please try again." });
      return;
    }

    if (bindRowCount === 0) {
      // Our claim was superseded by a concurrent request while we were calling
      // Stripe (between Phase 1 commit and now).  Expire the newly created
      // session so the customer cannot complete a payment with no backing record.
      logger.warn({ paymentId: payment.id, sessionId: session.id },
        "[payments] Phase 4 bind matched 0 rows — claim was superseded; expiring session");
      try { await stripe.checkout.sessions.expire(session.id); } catch (_) {}
      res.status(409).json({ error: "Another checkout session was initiated. Please return to checkout and try again." });
      return;
    }

    // ── PHASE 5: Persist ToS acceptance — MANDATORY before issuing URL ────
    // Server-authoritative proof the customer accepted ToS before being sent
    // to Stripe. If this fails: expire the session (compensation), return 500.
    const now = new Date();
    try {
      await appendEvidence({
        paymentId: payment.id,
        rfqId: payment.rfqId,
        replitUserId: userId,
        eventType: "tos_accepted",
        payload: {
          termsVersion: config.termsVersion,
          rfqNumber: rfq.rfqNumber,
          productKey: config.productKey,
          priceEurCents: config.priceEurCents,
          vatRatePct: config.vatRatePct,
          totalEurCents,
          currency: config.currency,
          acceptedByUserId: userId,
          acceptedAt: now.toISOString(),
        },
      });
    } catch (tosErr) {
      logger.error({ err: tosErr, paymentId: payment.id, sessionId: session.id },
        "[payments] ToS evidence write failed — expiring session (compensation)");
      try { await stripe.checkout.sessions.expire(session.id); } catch (_) {}
      try {
        await db.execute(sql`
          UPDATE stripe_payments SET payment_status = 'failed', updated_at = NOW() WHERE id = ${payment.id}
        `);
        const paid = await db.execute<{ id: number }>(sql`
          SELECT id FROM stripe_payments WHERE rfq_id = ${rfq.id} AND payment_status = 'paid' LIMIT 1
        `);
        if (paid.rows.length === 0) {
          await db.execute(sql`UPDATE rfqs SET payment_status = 'unpaid' WHERE id = ${rfq.id}`);
        }
      } catch (_) {}
      res.status(500).json({ error: "Failed to record Terms of Service acceptance. Please try again." });
      return;
    }

    // ── PHASE 6: Fire-and-forget checkout_created evidence ────────────────
    void (async () => {
      try {
        await appendEvidence({
          paymentId: payment.id,
          rfqId: payment.rfqId,
          replitUserId: userId,
          eventType: "checkout_created",
          payload: {
            stripeSessionId: session.id,
            stripeMode: mode,
            productKey: config.productKey,
            productName: config.productName,
            productDescription: config.productDescription,
            priceEurCents: config.priceEurCents,
            vatRatePct: config.vatRatePct,
            totalEurCents,
            currency: config.currency,
            termsVersion: config.termsVersion,
            rfqNumber: rfq.rfqNumber,
            customerEmail: rfq.email,
            customerName: rfq.contactName,
            customerCompany: rfq.company,
            ipAddress: req.ip ?? null,
            userAgent: req.headers["user-agent"] ?? null,
          },
        });
      } catch (err) {
        logger.warn({ err, paymentId: payment.id }, "[payments] checkout_created evidence write failed — non-critical");
      }
    })();

    // ── PHASE 7: Return session URL ────────────────────────────────────────
    res.status(201).json({
      sessionId: session.id,
      sessionUrl: session.url,
      paymentId: payment.id,
      stripeMode: mode,
    });
  },
);

// ─── GET /payments/by-rfq/:rfqId ─────────────────────────────────────────────

router.get("/payments/by-rfq/:rfqId", requireAuth, async (req, res): Promise<void> => {
  const rfqId = parseInt(String(req.params.rfqId), 10);
  if (isNaN(rfqId)) {
    res.status(400).json({ error: "Invalid rfqId" });
    return;
  }

  const userId = req.user!.id;

  // Ownership check via RFQ
  const [rfq] = await db
    .select({ replitUserId: rfqsTable.replitUserId })
    .from(rfqsTable)
    .where(eq(rfqsTable.id, rfqId));

  if (!rfq || rfq.replitUserId !== userId) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  const [payment] = await db
    .select({
      id:              stripePayments.id,
      paymentStatus:   stripePayments.paymentStatus,
      rfqNumber:       stripePayments.rfqNumber,
      priceEurCents:   stripePayments.priceEurCents,
      currency:        stripePayments.currency,
      vatRatePct:      stripePayments.vatRatePct,
      productName:     stripePayments.productName,
      checkoutCreatedAt: stripePayments.checkoutCreatedAt,
      paidAt:          stripePayments.paidAt,
      refundStatus:    stripePayments.refundStatus,
      disputeStatus:   stripePayments.disputeStatus,
    })
    .from(stripePayments)
    .where(eq(stripePayments.rfqId, rfqId));

  if (!payment) {
    res.status(404).json({ error: "No payment found for this RFQ" });
    return;
  }

  res.json(payment);
});

// ─── GET /payments/:id ────────────────────────────────────────────────────────

router.get("/payments/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const userId = req.user!.id;

  const [payment] = await db
    .select()
    .from(stripePayments)
    .where(eq(stripePayments.id, id));

  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  if (payment.replitUserId !== userId) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  // Return safe subset — never expose raw Stripe secret data
  const {
    stripeCheckoutSessionId: _sess,
    stripeCustomerId: _cust,
    customerIpAddress: _ip,
    lastStripeEventId: _ev,
    ...safePayment
  } = payment;

  res.json(safePayment);
});

export default router;
