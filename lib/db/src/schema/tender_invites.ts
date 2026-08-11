import { pgTable, serial, text, integer, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projectsTable } from "./projects";
import { installerApplicationsTable } from "./installer_applications";

/**
 * Admin invites a specific approved installer to tender on a project.
 * inviteToken is a UUID — used as the public auth token for tender submission.
 *
 * Status: Invited → Accepted | Declined | Submitted | Awarded | Unsuccessful
 */
export const tenderInvitesTable = pgTable("tender_invites", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id),
  installerApplicationId: integer("installer_application_id").notNull().references(() => installerApplicationsTable.id),

  status: text("status").notNull().default("Invited"),
  inviteToken: text("invite_token").notNull().unique(), // UUID

  // Tender deadline — after this, submitted tenders are locked
  tenderDeadline: timestamp("tender_deadline", { withTimezone: true }),

  declineReason: text("decline_reason"),
  adminNotes: text("admin_notes"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  respondedAt: timestamp("responded_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  // Only one invitation per project may ever reach Awarded status.
  // Partial unique index enforces the single-winner invariant at the database level.
  uniqueIndex("tender_invites_one_awarded_per_project")
    .on(table.projectId)
    .where(sql`${table.status} = 'Awarded'`),
]);

export type TenderInvite = typeof tenderInvitesTable.$inferSelect;
