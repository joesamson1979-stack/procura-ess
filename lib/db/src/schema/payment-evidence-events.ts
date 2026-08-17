import { pgTable, serial, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";

/**
 * Append-only audit trail for every material event on a Stripe payment.
 *
 * Rows are INSERT-ONLY — no UPDATE or DELETE path exists anywhere in the
 * codebase.  This invariant is what makes the table useful for chargeback
 * evidence: the chronological record cannot be silently overwritten.
 *
 * event_type vocabulary (non-exhaustive, extend as needed):
 *   checkout_created         — Checkout session initiated; price+ToS snapshotted
 *   payment_confirmed        — checkout.session.completed webhook received
 *   payment_failed           — checkout.session.expired webhook received
 *   refund_issued            — charge.refunded webhook / admin action
 *   dispute_created          — charge.dispute.created webhook
 *   dispute_updated          — charge.dispute.updated webhook
 *   dispute_closed           — charge.dispute.closed / funds_reinstated / funds_withdrawn
 *   email_sent               — transactional email dispatch attempt
 *   report_requested         — admin qualified the RFQ into a project (delivery start)
 *   report_access            — customer accessed/downloaded their report
 *   admin_note               — admin appended a free-text note
 *   refund_requested         — customer or admin initiated a refund
 *   tos_accepted             — Terms of Service accepted (snapshot of version + timestamp)
 */
export const paymentEvidenceEvents = pgTable("payment_evidence_events", {
  id:             serial("id").primaryKey(),
  paymentId:      integer("payment_id").notNull(),               // stripe_payments.id
  rfqId:          integer("rfq_id"),                             // rfqs.id (may be null for pre-submit)
  replitUserId:   text("replit_user_id"),                        // users.id (actor)
  eventType:      text("event_type").notNull(),
  // Flexible JSONB payload — store whatever is relevant for the event type.
  // Examples: { termsVersion, pricingShown, productDescription } for checkout_created;
  //           { stripeEventId, amount } for payment_confirmed.
  payload:        jsonb("payload"),
  adminNote:      text("admin_note"),                            // free-text for admin_note events
  stripeEventId:  text("stripe_event_id"),                       // idempotency for webhook-driven events
  occurredAt:     timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt:      timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
