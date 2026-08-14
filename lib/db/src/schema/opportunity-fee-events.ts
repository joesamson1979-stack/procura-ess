import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

/**
 * Durable audit record of every opportunity fee event.
 *
 * One row per tender_invites.id — the UNIQUE constraint on invitation_id
 * (enforced by opportunity_fee_events_invitation_unique index) ensures
 * idempotency via ON CONFLICT (invitation_id) DO NOTHING.
 *
 * fee_amount_eur_cents is a SNAPSHOT of the configured fee at trigger time.
 * Later changes to opportunity_fee_config never retroactively alter existing rows.
 *
 * Statuses:
 *   waived            — fee is €0 or admin explicitly waived; no charge
 *   pending           — fee recorded, not yet invoiced
 *   invoiced          — invoice issued (manual admin action)
 *   paid              — payment confirmed (manual admin action)
 *   credited_cancelled — fee reversed or cancelled (manual admin action)
 *
 * Data isolation:
 *   This table contains NO supplier pricing, NO competing installer tender amounts,
 *   and NO customer quote data. FK columns are integer IDs only.
 */
export const opportunityFeeEvents = pgTable("opportunity_fee_events", {
  id:                       serial("id").primaryKey(),
  projectId:                integer("project_id").notNull(),
  invitationId:             integer("invitation_id").notNull(),
  installerApplicationId:   integer("installer_application_id").notNull(),
  opportunityType:          text("opportunity_type").notNull(),
  feeAmountEurCents:        integer("fee_amount_eur_cents").notNull(),
  currency:                 text("currency").notNull().default("EUR"),
  status:                   text("status").notNull().default("waived"),
  waiverReason:             text("waiver_reason"),
  triggeredBy:              text("triggered_by").notNull(),
  triggeredAt:              timestamp("triggered_at", { withTimezone: true }).notNull().defaultNow(),
  adminNotes:               text("admin_notes"),
  createdAt:                timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:                timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
