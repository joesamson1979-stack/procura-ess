import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";

/**
 * Admin-configurable fee schedule for qualified tender opportunities.
 *
 * One row per opportunity_type (e.g. "c_and_i_tender_invite").
 * fee_amount_eur_cents defaults to 0 — founding/beta cohort is fee-free.
 * The UNIQUE constraint on opportunity_type is enforced by the startup migration
 * (opportunity_fee_config_type_unique index) enabling ON CONFLICT upserts.
 */
export const opportunityFeeConfig = pgTable("opportunity_fee_config", {
  id:                  serial("id").primaryKey(),
  opportunityType:     text("opportunity_type").notNull(),
  feeAmountEurCents:   integer("fee_amount_eur_cents").notNull().default(0),
  currency:            text("currency").notNull().default("EUR"),
  label:               text("label").notNull(),
  notes:               text("notes"),
  isActive:            boolean("is_active").notNull().default(true),
  createdAt:           timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:           timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
