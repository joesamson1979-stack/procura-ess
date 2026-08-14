import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Stores in-progress RFQ form state for authenticated customers.
 * One draft per (userId, rfqType) pair — upserted on save, deleted on submit.
 *
 * clerkUserId: legacy Clerk-based user ID (nullable after migration to Replit Auth)
 * replitUserId: Replit Auth user ID (used for new sign-ins)
 *
 * Unauthenticated users fall back to localStorage.
 */
export const rfqDraftsTable = pgTable("rfq_drafts", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id"), // nullable post-migration
  replitUserId: text("replit_user_id"),
  rfqType: text("rfq_type").notNull(), // 'residential' | 'commercial'
  draftData: text("draft_data").notNull(), // JSON: { survey, attachments, stepIndex }
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type RfqDraft = typeof rfqDraftsTable.$inferSelect;
