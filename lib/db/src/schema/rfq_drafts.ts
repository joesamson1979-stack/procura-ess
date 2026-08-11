import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Stores in-progress RFQ form state for authenticated customers.
 * One draft per (clerkUserId, rfqType) pair — upserted on save, deleted on submit.
 * unauthenticated users fall back to localStorage; this table is the server-side
 * equivalent for signed-in users.
 */
export const rfqDraftsTable = pgTable("rfq_drafts", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull(),
  rfqType: text("rfq_type").notNull(), // 'residential' | 'commercial'
  draftData: text("draft_data").notNull(), // JSON: { survey, attachments, stepIndex }
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type RfqDraft = typeof rfqDraftsTable.$inferSelect;
