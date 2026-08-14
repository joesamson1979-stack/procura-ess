import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";

/**
 * PostgreSQL session store for Replit Auth.
 * sid: opaque random hex string (64 chars)
 * sess: full SessionData JSON blob
 * expire: session expiry timestamp
 */
export const sessionsTable = pgTable("sessions", {
  sid: text("sid").primaryKey(),
  sess: jsonb("sess").notNull().$type<Record<string, unknown>>(),
  expire: timestamp("expire", { withTimezone: true }).notNull(),
});

export type Session = typeof sessionsTable.$inferSelect;

/**
 * Replit Auth users — one row per stable Replit user ID.
 * Upserted on every successful OIDC callback.
 *
 * role: 'user' | 'admin'
 *   - Default 'user'.
 *   - Set to 'admin' automatically on first login if the user's email
 *     matches the ADMIN_EMAIL environment variable, or manually via SQL.
 */
export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profileImageUrl: text("profile_image_url"),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type User = typeof usersTable.$inferSelect;
