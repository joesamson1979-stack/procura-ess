/**
 * admin-disputes.ts — Admin payment, dispute, and refund management routes.
 *
 * All routes require admin authentication.
 *
 * Payment routes:
 *   GET  /admin/payments              — list all payment records
 *   GET  /admin/payments/:id          — payment detail + evidence log
 *   POST /admin/payments/:id/refund   — issue a Stripe refund (admin-only)
 *
 * Dispute routes:
 *   GET  /admin/disputes              — list all disputes (filter by status)
 *   GET  /admin/disputes/:id          — dispute detail + evidence + checklist
 *   POST /admin/disputes/:id/notes    — append admin note to evidence log
 *
 * Stripe config:
 *   GET  /admin/stripe-config         — current payment product config
 *   PUT  /admin/stripe-config         — update price / product description
 */

import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import {
  db,
  stripePayments,
  stripeDisputes,
  stripePaymentConfig,
  paymentEvidenceEvents,
  rfqsTable,
} from "@workspace/db";
import { requireAdminAuth } from "../lib/auth";
import { getStripeClient } from "../lib/stripe";
import { appendEvidence } from "../lib/payment-evidence";
import { PROFESSIONAL_FEASIBILITY_KEY } from "./payments";
import { logger } from "../lib/logger";
import rateLimit from "express-rate-limit";

const router: IRouter = Router();

const refundLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Stripe config ────────────────────────────────────────────────────────────

router.get("/admin/stripe-config", requireAdminAuth, async (_req, res): Promise<void> => {
  const [config] = await db
    .select()
    .from(stripePaymentConfig)
    .where(eq(stripePaymentConfig.productKey, PROFESSIONAL_FEASIBILITY_KEY));

  if (!config) {
    // Return default (not yet seeded)
    res.json({
      id: null,
      productKey: PROFESSIONAL_FEASIBILITY_KEY,
      productName: "Professional Feasibility Report",
      productDescription: "Site-specific C&I BESS feasibility assessment including financial modelling, technology recommendation, and procurement-ready specification.",
      priceEurCents: 0,
      currency: "EUR",
      vatRatePct: 0,
      termsVersion: "v1",
      isActive: false,
      notes: null,
    });
    return;
  }

  res.json(config);
});

router.put("/admin/stripe-config", requireAdminAuth, async (req, res): Promise<void> => {
  const {
    priceEurCents,
    productName,
    productDescription,
    vatRatePct,
    termsVersion,
    isActive,
    notes,
  } = req.body as {
    priceEurCents?: unknown;
    productName?: unknown;
    productDescription?: unknown;
    vatRatePct?: unknown;
    termsVersion?: unknown;
    isActive?: unknown;
    notes?: unknown;
  };

  if (
    priceEurCents !== undefined &&
    (typeof priceEurCents !== "number" || !Number.isInteger(priceEurCents) || priceEurCents < 0)
  ) {
    res.status(400).json({ error: "priceEurCents must be a non-negative integer" });
    return;
  }

  await db.execute(sql`
    INSERT INTO stripe_payment_config (
      product_key, product_name, product_description,
      price_eur_cents, currency, vat_rate_pct,
      terms_version, is_active, notes,
      created_at, updated_at
    ) VALUES (
      ${PROFESSIONAL_FEASIBILITY_KEY},
      ${typeof productName === "string" ? productName : "Professional Feasibility Report"},
      ${typeof productDescription === "string" ? productDescription : "Site-specific C&I BESS feasibility assessment."},
      ${typeof priceEurCents === "number" ? priceEurCents : 0},
      'EUR',
      ${typeof vatRatePct === "number" ? vatRatePct : 0},
      ${typeof termsVersion === "string" ? termsVersion : "v1"},
      ${typeof isActive === "boolean" ? isActive : false},
      ${typeof notes === "string" ? notes : null},
      NOW(), NOW()
    )
    ON CONFLICT (product_key) DO UPDATE SET
      product_name        = COALESCE(${typeof productName === "string" ? productName : null}, stripe_payment_config.product_name),
      product_description = COALESCE(${typeof productDescription === "string" ? productDescription : null}, stripe_payment_config.product_description),
      price_eur_cents     = COALESCE(${typeof priceEurCents === "number" ? priceEurCents : null}::integer, stripe_payment_config.price_eur_cents),
      vat_rate_pct        = COALESCE(${typeof vatRatePct === "number" ? vatRatePct : null}::integer, stripe_payment_config.vat_rate_pct),
      terms_version       = COALESCE(${typeof termsVersion === "string" ? termsVersion : null}, stripe_payment_config.terms_version),
      is_active           = COALESCE(${typeof isActive === "boolean" ? isActive : null}::boolean, stripe_payment_config.is_active),
      notes               = COALESCE(${typeof notes === "string" ? notes : null}, stripe_payment_config.notes),
      updated_at          = NOW()
  `);

  const [updated] = await db
    .select()
    .from(stripePaymentConfig)
    .where(eq(stripePaymentConfig.productKey, PROFESSIONAL_FEASIBILITY_KEY));

  res.json(updated);
});

// ─── Payments list ────────────────────────────────────────────────────────────

router.get("/admin/payments", requireAdminAuth, async (req, res): Promise<void> => {
  const statusFilter = req.query.status as string | undefined;

  const rows = await db
    .select({
      id:                      stripePayments.id,
      rfqId:                   stripePayments.rfqId,
      rfqNumber:               stripePayments.rfqNumber,
      replitUserId:            stripePayments.replitUserId,
      paymentStatus:           stripePayments.paymentStatus,
      stripeMode:              stripePayments.stripeMode,
      productName:             stripePayments.productName,
      priceEurCents:           stripePayments.priceEurCents,
      currency:                stripePayments.currency,
      vatRatePct:              stripePayments.vatRatePct,
      customerEmail:           stripePayments.customerEmail,
      customerName:            stripePayments.customerName,
      refundStatus:            stripePayments.refundStatus,
      refundedAmountEurCents:  stripePayments.refundedAmountEurCents,
      disputeStatus:           stripePayments.disputeStatus,
      stripeDisputeId:         stripePayments.stripeDisputeId,
      checkoutCreatedAt:       stripePayments.checkoutCreatedAt,
      paidAt:                  stripePayments.paidAt,
    })
    .from(stripePayments)
    .orderBy(desc(stripePayments.checkoutCreatedAt));

  const filtered = statusFilter
    ? rows.filter(r => r.paymentStatus === statusFilter)
    : rows;

  res.json(filtered);
});

// ─── Payment detail ───────────────────────────────────────────────────────────

router.get("/admin/payments/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [payment] = await db
    .select()
    .from(stripePayments)
    .where(eq(stripePayments.id, id));

  if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }

  // Load evidence log
  const evidence = await db
    .select()
    .from(paymentEvidenceEvents)
    .where(eq(paymentEvidenceEvents.paymentId, id))
    .orderBy(paymentEvidenceEvents.occurredAt);

  // Load RFQ data if linked
  let rfq = null;
  if (payment.rfqId) {
    const [r] = await db
      .select({
        rfqNumber: rfqsTable.rfqNumber,
        status: rfqsTable.status,
        paymentStatus: rfqsTable.paymentStatus,
        company: rfqsTable.company,
        municipality: rfqsTable.municipality,
        customerType: rfqsTable.customerType,
      })
      .from(rfqsTable)
      .where(eq(rfqsTable.id, payment.rfqId));
    rfq = r ?? null;
  }

  res.json({ ...payment, evidence, rfq });
});

// ─── Admin refund ─────────────────────────────────────────────────────────────

router.post(
  "/admin/payments/:id/refund",
  requireAdminAuth,
  refundLimiter,
  async (req, res): Promise<void> => {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

    const { amountEurCents, reason } = req.body as {
      amountEurCents?: unknown;
      reason?: unknown;
    };

    const adminUserId = req.user!.id;

    if (
      typeof amountEurCents !== "number" ||
      !Number.isInteger(amountEurCents) ||
      amountEurCents <= 0
    ) {
      res.status(400).json({ error: "amountEurCents must be a positive integer" });
      return;
    }

    const [payment] = await db
      .select()
      .from(stripePayments)
      .where(eq(stripePayments.id, id));

    if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }

    if (payment.paymentStatus !== "paid" && payment.paymentStatus !== "disputed") {
      res.status(400).json({
        error: `Cannot refund a payment with status "${payment.paymentStatus}". Only paid or disputed payments can be refunded.`,
      });
      return;
    }

    if (!payment.stripePaymentIntentId) {
      res.status(400).json({ error: "Payment has no Stripe PaymentIntent ID — cannot issue refund" });
      return;
    }

    // Use chargedTotalEurCents (VAT-inclusive amount sent to Stripe) as the cap.
    // This is the authoritative amount the customer actually paid; priceEurCents
    // is only the ex-VAT accounting reference.
    const chargedTotal = payment.chargedTotalEurCents > 0
      ? payment.chargedTotalEurCents
      : payment.priceEurCents; // fallback for records created before this field was added
    const maxRefundable = chargedTotal - payment.refundedAmountEurCents;
    if (amountEurCents > maxRefundable) {
      res.status(400).json({
        error: `Refund amount (${amountEurCents}¢) exceeds refundable balance (${maxRefundable}¢ of ${chargedTotal}¢ charged)`,
      });
      return;
    }

    const stripe = getStripeClient();
    let stripeRefund;
    try {
      stripeRefund = await stripe.refunds.create({
        payment_intent: payment.stripePaymentIntentId,
        amount: amountEurCents,
        reason: typeof reason === "string" ? (reason as any) : "requested_by_customer",
        metadata: {
          admin_user_id: adminUserId,
          rfq_id: String(payment.rfqId ?? ""),
          rfq_number: payment.rfqNumber ?? "",
        },
      });
    } catch (err) {
      logger.error({ err, paymentId: id }, "[admin-refund] Stripe refund failed");
      res.status(502).json({ error: "Stripe refund failed. Check Stripe dashboard." });
      return;
    }

    const newRefundedAmount = payment.refundedAmountEurCents + amountEurCents;
    // Full-refund threshold: compare against VAT-inclusive chargedTotal, not ex-VAT priceEurCents.
    // A refund of the full charged amount (e.g. €120 incl. VAT) must be treated as full
    // even when it exceeds the ex-VAT priceEurCents (€100).
    const isFullRefund = newRefundedAmount >= chargedTotal;
    const newRefundStatus = isFullRefund ? "full" : "partial";
    const newPaymentStatus = isFullRefund ? "refunded" : payment.paymentStatus;

    await db
      .update(stripePayments)
      .set({
        refundStatus: newRefundStatus,
        paymentStatus: newPaymentStatus,
        refundedAmountEurCents: newRefundedAmount,
        stripeRefundId: stripeRefund.id,
        refundReason: typeof reason === "string" ? reason : null,
        refundedAt: new Date(),
        refundedByAdminId: adminUserId,
        updatedAt: new Date(),
      })
      .where(eq(stripePayments.id, id));

    if (payment.rfqId && isFullRefund) {
      await db
        .update(rfqsTable)
        .set({ paymentStatus: "refunded" })
        .where(eq(rfqsTable.id, payment.rfqId));
    }

    await appendEvidence({
      paymentId: id,
      rfqId: payment.rfqId,
      replitUserId: payment.replitUserId,
      eventType: "refund_issued",
      adminNote: `Admin refund by ${adminUserId}: ${reason ?? "no reason given"}`,
      payload: {
        stripeRefundId: stripeRefund.id,
        amountEurCents,
        totalRefundedEurCents: newRefundedAmount,
        refundStatus: newRefundStatus,
        isFullRefund,
        reason: typeof reason === "string" ? reason : null,
        adminUserId,
      },
    });

    res.json({
      ok: true,
      stripeRefundId: stripeRefund.id,
      amountEurCents,
      refundStatus: newRefundStatus,
      paymentStatus: newPaymentStatus,
    });
  },
);

// ─── Disputes list ────────────────────────────────────────────────────────────

router.get("/admin/disputes", requireAdminAuth, async (req, res): Promise<void> => {
  const statusFilter = req.query.status as string | undefined;

  const rows = await db
    .select({
      id:                  stripeDisputes.id,
      paymentId:           stripeDisputes.paymentId,
      rfqId:               stripeDisputes.rfqId,
      stripeDisputeId:     stripeDisputes.stripeDisputeId,
      disputeStatus:       stripeDisputes.disputeStatus,
      disputeReason:       stripeDisputes.disputeReason,
      amountEurCents:      stripeDisputes.amountEurCents,
      currency:            stripeDisputes.currency,
      stripeDeadline:      stripeDisputes.stripeDeadline,
      isChargeRefunded:    stripeDisputes.isChargeRefunded,
      evidenceSubmitted:   stripeDisputes.evidenceSubmitted,
      hasTransactionSummary: stripeDisputes.hasTransactionSummary,
      hasTosAcceptance:    stripeDisputes.hasTosAcceptance,
      hasProductDescription: stripeDisputes.hasProductDescription,
      hasPricingAtPurchase: stripeDisputes.hasPricingAtPurchase,
      hasDeliveryEvidence: stripeDisputes.hasDeliveryEvidence,
      hasCustomerComms:    stripeDisputes.hasCustomerComms,
      hasRefundHistory:    stripeDisputes.hasRefundHistory,
      hasAdminNotes:       stripeDisputes.hasAdminNotes,
      disputeCreatedAt:    stripeDisputes.disputeCreatedAt,
      disputeClosedAt:     stripeDisputes.disputeClosedAt,
    })
    .from(stripeDisputes)
    .orderBy(desc(stripeDisputes.disputeCreatedAt));

  const filtered = statusFilter
    ? rows.filter(r => r.disputeStatus === statusFilter)
    : rows;

  res.json(filtered);
});

// ─── Dispute detail ───────────────────────────────────────────────────────────

router.get("/admin/disputes/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [dispute] = await db
    .select()
    .from(stripeDisputes)
    .where(eq(stripeDisputes.id, id));

  if (!dispute) { res.status(404).json({ error: "Dispute not found" }); return; }

  // Load associated payment
  const [payment] = await db
    .select()
    .from(stripePayments)
    .where(eq(stripePayments.id, dispute.paymentId));

  // Load full evidence log for this payment
  const evidence = await db
    .select()
    .from(paymentEvidenceEvents)
    .where(eq(paymentEvidenceEvents.paymentId, dispute.paymentId))
    .orderBy(paymentEvidenceEvents.occurredAt);

  // Assemble evidence pack summary
  const evidencePack = {
    disputeId: dispute.stripeDisputeId,
    disputeReason: dispute.disputeReason,
    disputeStatus: dispute.disputeStatus,
    stripeDeadline: dispute.stripeDeadline,
    transactionSummary: payment
      ? {
          rfqNumber: payment.rfqNumber,
          customerName: payment.customerName,
          customerEmail: payment.customerEmail,
          productKey: payment.productKey,
          productName: payment.productName,
          priceEurCents: payment.priceEurCents,
          currency: payment.currency,
          vatRatePct: payment.vatRatePct,
          paidAt: payment.paidAt,
          stripeMode: payment.stripeMode,
        }
      : null,
    evidenceChecklist: {
      transactionSummary: dispute.hasTransactionSummary,
      tosAcceptance: dispute.hasTosAcceptance,
      productDescription: dispute.hasProductDescription,
      pricingAtPurchase: dispute.hasPricingAtPurchase,
      deliveryEvidence: dispute.hasDeliveryEvidence,
      customerComms: dispute.hasCustomerComms,
      refundHistory: dispute.hasRefundHistory,
      adminNotes: dispute.hasAdminNotes,
    },
    evidenceLog: evidence,
  };

  res.json({ ...dispute, payment, evidence, evidencePack });
});

// ─── Dispute admin note ───────────────────────────────────────────────────────

router.post("/admin/disputes/:id/notes", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { note } = req.body as { note?: unknown };
  if (typeof note !== "string" || note.trim().length === 0) {
    res.status(400).json({ error: "note (non-empty string) is required" });
    return;
  }

  const adminUserId = req.user!.id;

  const [dispute] = await db
    .select({ id: stripeDisputes.id, paymentId: stripeDisputes.paymentId, rfqId: stripeDisputes.rfqId })
    .from(stripeDisputes)
    .where(eq(stripeDisputes.id, id));

  if (!dispute) { res.status(404).json({ error: "Dispute not found" }); return; }

  // Update dispute to mark admin notes present
  await db.execute(sql`
    UPDATE stripe_disputes SET has_admin_notes = TRUE, updated_at = NOW() WHERE id = ${id}
  `);

  await appendEvidence({
    paymentId: dispute.paymentId,
    rfqId: dispute.rfqId,
    replitUserId: adminUserId,
    eventType: "admin_note",
    adminNote: note.trim(),
    payload: { adminUserId, disputeId: id, stripeDisputeId: (dispute as any).stripeDisputeId },
  });

  res.json({ ok: true });
});

export default router;
