import { pgTable, serial, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";

/**
 * Durable payment record for every Stripe Checkout session initiated.
 *
 * Created at checkout-session creation (status: pending).
 * Status is updated ONLY via verified Stripe webhook events — never from
 * client-submitted data or browser redirects.
 *
 * payment_status values: pending | paid | failed | refunded | disputed
 * refund_status values:  none | partial | full
 * dispute_status values: none | warning_needs_response | needs_response |
 *                        under_review | charge_refunded | won | lost
 *
 * Evidence fields (snapshot-frozen at checkout creation):
 *   product_key, product_name, product_description, price_eur_cents,
 *   currency, vat_rate_pct, terms_version — these are never derived from
 *   the current live config so historical evidence is always accurate.
 */
export const stripePayments = pgTable("stripe_payments", {
  id:                        serial("id").primaryKey(),

  // Internal references
  rfqId:                     integer("rfq_id"),                     // rfqs.id (nullable — may be created before rfq linkage)
  replitUserId:              text("replit_user_id"),                // users.id

  // Stripe identifiers
  stripeCheckoutSessionId:   text("stripe_checkout_session_id").unique(),           // nullable: set after Stripe session created
  stripePaymentIntentId:     text("stripe_payment_intent_id"),
  stripeCustomerId:          text("stripe_customer_id"),
  stripeChargeId:            text("stripe_charge_id"),

  // Payment state
  paymentStatus:             text("payment_status").notNull().default("pending"),
  stripeMode:                text("stripe_mode").notNull().default("test"), // "test" | "live"

  // Product snapshot (frozen at checkout creation)
  productKey:                text("product_key").notNull(),
  productName:               text("product_name").notNull(),
  productDescription:        text("product_description").notNull(),
  priceEurCents:             integer("price_eur_cents").notNull(),          // ex-VAT amount
  chargedTotalEurCents:      integer("charged_total_eur_cents").notNull(),  // VAT-inclusive amount sent to Stripe
  currency:                  text("currency").notNull().default("EUR"),
  vatRatePct:                integer("vat_rate_pct").notNull().default(0),
  termsVersion:              text("terms_version").notNull(),

  // Customer snapshot (frozen at checkout)
  customerEmail:             text("customer_email"),
  customerName:              text("customer_name"),
  rfqNumber:                 text("rfq_number"),                    // frozen display ref

  // Refund state
  refundStatus:              text("refund_status").notNull().default("none"),
  refundedAmountEurCents:    integer("refunded_amount_eur_cents").notNull().default(0),
  refundReason:              text("refund_reason"),
  stripeRefundId:            text("stripe_refund_id"),
  refundedAt:                timestamp("refunded_at", { withTimezone: true }),
  refundedByAdminId:         text("refunded_by_admin_id"),         // users.id of admin who issued refund

  // Dispute state
  disputeStatus:             text("dispute_status").notNull().default("none"),
  stripeDisputeId:           text("stripe_dispute_id"),            // denormalised for fast lookup

  // IP / device (where lawfully available via Stripe)
  customerIpAddress:         text("customer_ip_address"),

  // Idempotency — last Stripe event processed for this payment
  lastStripeEventId:         text("last_stripe_event_id"),

  // Audit timestamps
  checkoutCreatedAt:         timestamp("checkout_created_at", { withTimezone: true }).notNull().defaultNow(),
  paidAt:                    timestamp("paid_at", { withTimezone: true }),
  createdAt:                 timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:                 timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
