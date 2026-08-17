import { pgTable, serial, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";

/**
 * Stripe dispute (chargeback) record.
 *
 * One row per Stripe dispute ID, linked to its stripe_payments row.
 * Created when charge.dispute.created webhook is received.
 * Updated on subsequent charge.dispute.* webhooks.
 *
 * dispute_status mirrors Stripe's dispute statuses:
 *   warning_needs_response | needs_response | under_review |
 *   charge_refunded | won | lost
 *
 * evidence_submitted: whether ProcuraESS has submitted evidence to Stripe
 *   (always via Stripe Dashboard in V1 — no auto-submission).
 *
 * The evidence_pack_json field holds a snapshot of the assembled evidence pack
 * at the time of dispute creation (or last update).  It references evidence
 * items by type and timestamp — the actual content lives in
 * payment_evidence_events rows.
 */
export const stripeDisputes = pgTable("stripe_disputes", {
  id:                       serial("id").primaryKey(),
  paymentId:                integer("payment_id").notNull(),      // stripe_payments.id
  rfqId:                    integer("rfq_id"),
  replitUserId:             text("replit_user_id"),               // customer users.id

  // Stripe identifiers
  stripeDisputeId:          text("stripe_dispute_id").notNull().unique(),
  stripeChargeId:           text("stripe_charge_id"),
  stripePaymentIntentId:    text("stripe_payment_intent_id"),

  // Dispute metadata
  disputeStatus:            text("dispute_status").notNull(),
  disputeReason:            text("dispute_reason"),               // e.g. "fraudulent", "product_not_received"
  amountEurCents:           integer("amount_eur_cents").notNull(),
  currency:                 text("currency").notNull().default("EUR"),
  stripeDeadline:           timestamp("stripe_deadline", { withTimezone: true }),
  isChargeRefunded:         boolean("is_charge_refunded").notNull().default(false),

  // Evidence management
  evidenceSubmitted:        boolean("evidence_submitted").notNull().default(false),
  evidenceSubmittedAt:      timestamp("evidence_submitted_at", { withTimezone: true }),
  evidencePackJson:         jsonb("evidence_pack_json"),          // assembled evidence snapshot

  // Checklist completeness (booleans set as evidence accumulates)
  hasTransactionSummary:    boolean("has_transaction_summary").notNull().default(false),
  hasTosAcceptance:         boolean("has_tos_acceptance").notNull().default(false),
  hasProductDescription:    boolean("has_product_description").notNull().default(false),
  hasPricingAtPurchase:     boolean("has_pricing_at_purchase").notNull().default(false),
  hasDeliveryEvidence:      boolean("has_delivery_evidence").notNull().default(false),
  hasCustomerComms:         boolean("has_customer_comms").notNull().default(false),
  hasRefundHistory:         boolean("has_refund_history").notNull().default(false),
  hasAdminNotes:            boolean("has_admin_notes").notNull().default(false),

  // Raw Stripe webhook payload (latest)
  stripeDisputeRaw:         jsonb("stripe_dispute_raw"),

  // Admin tracking
  adminNotes:               text("admin_notes"),

  // Dispute lifecycle timestamps
  disputeCreatedAt:         timestamp("dispute_created_at", { withTimezone: true }).notNull(),
  disputeClosedAt:          timestamp("dispute_closed_at", { withTimezone: true }),
  createdAt:                timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:                timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
