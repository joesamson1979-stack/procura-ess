import { pgTable, serial, text, boolean, real, integer, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { rfqsTable } from "./rfqs";

/**
 * Customer project pipeline — one record per installation opportunity.
 * May be created from an inbound RFQ or entered manually by admin.
 *
 * Status flow: Enquiry → Qualified → Packaged → Tendering → Awarded → Quoted
 */
export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  projectNumber: text("project_number").notNull().unique(),
  rfqId: integer("rfq_id").references(() => rfqsTable.id), // null for manually created

  status: text("status").notNull().default("Enquiry"),
  title: text("title"),

  // Customer information
  company: text("company").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  municipality: text("municipality"),
  projectType: text("project_type"),
  customerType: text("customer_type"), // residential | commercial
  requestedCapacityKwh: real("requested_capacity_kwh"),
  hasSolar: boolean("has_solar").notNull().default(false),
  existingSolarCapacityKwp: real("existing_solar_capacity_kwp"),
  existingInverter: text("existing_inverter"),
  backupRequired: boolean("backup_required").notNull().default(false),
  vppInterest: boolean("vpp_interest").notNull().default(false),
  preferredManufacturer: text("preferred_manufacturer"),
  targetInstallationDate: text("target_installation_date"),
  customerNotes: text("customer_notes"),

  // Admin-only procurement fields
  packageNotes: text("package_notes"),
  adminNotes: text("admin_notes"),

  // Award — references installer_applications (new flow)
  awardedInstallerApplicationId: integer("awarded_installer_application_id"),
  awardedAt: timestamp("awarded_at", { withTimezone: true }),
  awardNotes: text("award_notes"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  // One project per RFQ — enforced at DB level with a unique index that allows nulls
  // (manually created projects have rfqId = null, and multiple nulls are permitted)
  uniqueIndex("projects_rfq_id_unique").on(table.rfqId),
]);

export type Project = typeof projectsTable.$inferSelect;
