import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";

/**
 * Admin-configurable Stripe payment product config.
 *
 * One row per product_key (e.g. "professional_feasibility_report").
 * price_eur_cents defaults to 0 — operator must set before live-mode activation.
 *
 * product_description and terms_version are snapshot-persisted into the evidence
 * record at checkout creation so historical pricing is never derived from live config.
 *
 * The UNIQUE constraint on product_key is enforced by the startup migration
 * (stripe_payment_config_key_unique index) enabling ON CONFLICT upserts.
 */
export const stripePaymentConfig = pgTable("stripe_payment_config", {
  id:                 serial("id").primaryKey(),
  productKey:         text("product_key").notNull(),
  productName:        text("product_name").notNull(),
  productDescription: text("product_description").notNull(),
  priceEurCents:      integer("price_eur_cents").notNull().default(0),
  currency:           text("currency").notNull().default("EUR"),
  vatRatePct:         integer("vat_rate_pct").notNull().default(0),
  termsVersion:       text("terms_version").notNull().default("v1"),
  isActive:           boolean("is_active").notNull().default(false),
  notes:              text("notes"),
  createdAt:          timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:          timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
