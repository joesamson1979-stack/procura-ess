import { pgTable, serial, text, boolean, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const rfqsTable = pgTable("rfqs", {
  id: serial("id").primaryKey(),
  rfqNumber: text("rfq_number").notNull().unique(),
  status: text("status").notNull().default("New"),
  company: text("company").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  municipality: text("municipality").notNull(),
  projectType: text("project_type").notNull(),
  customerType: text("customer_type").notNull(),
  requestedCapacityKwh: real("requested_capacity_kwh"),
  hasSolar: boolean("has_solar").notNull().default(false),
  existingSolarCapacityKwp: real("existing_solar_capacity_kwp"),
  existingInverter: text("existing_inverter"),
  backupRequired: boolean("backup_required").notNull().default(false),
  vppInterest: boolean("vpp_interest").notNull().default(false),
  preferredManufacturer: text("preferred_manufacturer"),
  targetInstallationDate: text("target_installation_date"),
  notes: text("notes"),
  adminNotes: text("admin_notes"),
  surveyData: text("survey_data"),
  attachments: text("attachments"),
  // Calculator snapshot from the customer's pre-submission calculator session.
  // Stored verbatim (JSONB); bypasses Zod validation like surveyData/attachments.
  calculatorSnapshot: jsonb("calculator_snapshot"),
  // Linked to authenticated customer — nullable because anonymous submissions are allowed
  clerkUserId: text("clerk_user_id"),
  // Replit Auth user ID (replaces clerkUserId for new submissions)
  replitUserId: text("replit_user_id"),
  // Payment status for paid feasibility products.
  // unpaid   — no payment initiated (default; also covers free-tier RFQs)
  // pending  — Stripe Checkout session open
  // paid     — payment confirmed via Stripe webhook
  // refunded — payment refunded
  // disputed — payment under dispute/chargeback
  paymentStatus: text("payment_status").notNull().default("unpaid"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertRfqSchema = createInsertSchema(rfqsTable).omit({
  id: true,
  rfqNumber: true,
  status: true,
  adminNotes: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertRfq = z.infer<typeof insertRfqSchema>;
export type Rfq = typeof rfqsTable.$inferSelect;
