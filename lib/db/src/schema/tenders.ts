import { pgTable, serial, text, real, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { tenderInvitesTable } from "./tender_invites";
import { projectsTable } from "./projects";
import { installerApplicationsTable } from "./installer_applications";

/**
 * ⚠️  SEALED TENDER — ADMIN-ONLY ⚠️
 *
 * No column of this table may appear in any installer-facing API response
 * except the installer's OWN tender (after they have submitted it) and only
 * for the specific invite that is theirs.
 *
 * Installers must NEVER learn:
 *   - how many tenders exist on a project
 *   - who else tendered or was invited
 *   - any competing price, scope, or timeline
 *   - any ranking or score
 *   - adminComparisonNotes
 *   - supplier equipment costs or Procura margins
 *
 * Draft lifecycle:
 *   isDraft=true  → in-progress; invite stays "Accepted"; submittedAt is null
 *   isDraft=false → sealed submission; invite advances to "Submitted"; submittedAt is set
 */
export const tendersTable = pgTable("tenders", {
  id: serial("id").primaryKey(),
  inviteId: integer("invite_id").notNull().unique().references(() => tenderInvitesTable.id),
  projectId: integer("project_id").notNull().references(() => projectsTable.id),
  installerApplicationId: integer("installer_application_id").notNull().references(() => installerApplicationsTable.id),

  // Draft flag — true until installer explicitly submits the sealed tender
  isDraft: boolean("is_draft").notNull().default(true),

  // Sealed bid financials (nullable so drafts can be saved before all figures are known)
  totalAmountExclVat: real("total_amount_excl_vat"),
  vatTreatment: text("vat_treatment").notNull().default("standard"), // standard | exempt | other
  vatExplanation: text("vat_explanation"),
  labourTotal: real("labour_total"),
  equipmentTotal: real("equipment_total"),

  // Commercial project cost breakdown — stored as JSON; only present when customerType='commercial'
  commercialBreakdown: text("commercial_breakdown"),

  // Timeline
  proposedStartDate: text("proposed_start_date"),
  proposedCommissioningDate: text("proposed_commissioning_date"),
  installationDurationDays: integer("installation_duration_days"),
  leadTimeWeeks: integer("lead_time_weeks"),

  // Scope
  scopeInclusions: text("scope_inclusions"),
  scopeExclusions: text("scope_exclusions"),
  assumptions: text("assumptions"),

  // Terms
  paymentTerms: text("payment_terms"),

  // Warranty
  workmanshipWarrantyYears: integer("workmanship_warranty_years"),
  additionalWarrantyDetails: text("additional_warranty_details"),

  // Tender notes
  installerNotes: text("installer_notes"),
  tenderValidUntil: text("tender_valid_until"),

  // Admin comparison annotation — INTERNAL ONLY, never expose
  adminComparisonNotes: text("admin_comparison_notes"),

  // null when draft; set when installer explicitly submits
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Tender = typeof tendersTable.$inferSelect;
