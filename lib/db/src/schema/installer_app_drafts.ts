import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Stores in-progress installer application form state for authenticated users.
 * One draft per Clerk account — upserted on every step, deleted on successful submit.
 */
export const installerAppDraftsTable = pgTable("installer_app_drafts", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  draftData: text("draft_data").notNull(), // JSON: { form, uploadedDocs, step }
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type InstallerAppDraft = typeof installerAppDraftsTable.$inferSelect;
