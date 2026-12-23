import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";

/**
 * PostgreSQL session store.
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
 * Application users — one row per account.
 *
 * passwordHash: `scrypt$<N>$<r>$<p>$<salt>$<key>` as produced by
 *   lib/password.ts (which also still verifies the original parameterless
 *   `scrypt$<salt>$<key>` form).
 *   Nullable, so a row may exist without a usable credential; login treats a
 *   null hash as a failed sign-in rather than an open door.
 *
 * role: 'user' | 'admin'
 *   - Default 'user'.
 *   - Set to 'admin' by the demo seed, or manually via SQL.
 */
export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profileImageUrl: text("profile_image_url"),
  passwordHash: text("password_hash"),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type User = typeof usersTable.$inferSelect;
