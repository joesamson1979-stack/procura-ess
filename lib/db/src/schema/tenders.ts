import { pgTable, serial, text, real, integer, timestamp } from "drizzle-orm/pg-core";
import { tenderInvitesTable } from "./tender_invites";
import { projectsTable } from "./projects";
import { installerApplicationsTable } from "./installer_applications";

/**
 * ⚠️  SEALED TENDER — ADMIN-ONLY ⚠️
 *
 * No column of this table may appear in any installer-facing API response.
 * Installers must NEVER learn:
 *   - how many tenders exist on a project
 *   - who else tendered or was invited
 *   - any competing price, scope, or timeline
 *   - any ranking or score
 *   - admin comparison notes
 *   - supplier equipment costs or Procura margins
 */
export const tendersTable = pgTable("tenders", {
  id: serial("id").primaryKey(),
  inviteId: integer("invite_id").notNull().unique().references(() => tenderInvitesTable.id), // one tender per invite
  projectId: integer("project_id").notNull().references(() => projectsTable.id),
  installerApplicationId: integer("installer_application_id").notNull().references(() => installerApplicationsTable.id),

  // Sealed bid financials
  totalAmountExclVat: real("total_amount_excl_vat").notNull(),
  vatTreatment: text("vat_treatment").notNull().default("standard"), // standard | exempt | other
  vatExplanation: text("vat_explanation"),
  labourTotal: real("labour_total"),
  equipmentTotal: real("equipment_total"),

  // Timeline
  proposedStartDate: text("proposed_start_date"),
  installationDurationDays: integer("installation_duration_days"),
  leadTimeWeeks: integer("lead_time_weeks"),

  // Scope
  scopeInclusions: text("scope_inclusions"),
  scopeExclusions: text("scope_exclusions"),
  assumptions: text("assumptions"),

  // Warranty
  workmanshipWarrantyYears: integer("workmanship_warranty_years"),
  additionalWarrantyDetails: text("additional_warranty_details"),

  // Tender notes
  installerNotes: text("installer_notes"),
  tenderValidUntil: text("tender_valid_until"),

  // Admin comparison annotation — INTERNAL ONLY, never expose
  adminComparisonNotes: text("admin_comparison_notes"),

  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Tender = typeof tendersTable.$inferSelect;
