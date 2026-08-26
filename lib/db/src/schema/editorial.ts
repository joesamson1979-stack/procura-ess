import { date, integer, jsonb, pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";

export const EDITORIAL_LIFECYCLE_STATES = [
  "draft",
  "pending_review",
  "approved",
  "published",
  "suspended",
  "archived",
  "rejected",
] as const;
export type EditorialLifecycleState = (typeof EDITORIAL_LIFECYCLE_STATES)[number];

export const editorialResourcesTable = pgTable("editorial_resources", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  body: text("body").notNull(),
  category: text("category").notNull().default("Professional guidance"),
  resourceType: text("resource_type").notNull().default("guide"),
  status: text("status").notNull().default("draft"),
  substantive: boolean("substantive").notNull().default(false),
  verificationNote: text("verification_note"),
  disclosure: text("disclosure"),
  outboundLinks: jsonb("outbound_links").$type<unknown[]>().notNull().default([]),
  reviewerId: text("reviewer_id"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const editorialOrganisationsTable = pgTable("editorial_organisations", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  summary: text("summary").notNull(),
  body: text("body").notNull(),
  websiteUrl: text("website_url"),
  status: text("status").notNull().default("draft"),
  substantive: boolean("substantive").notNull().default(false),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  verificationNote: text("verification_note"),
  disclosure: text("disclosure"),
  reviewerId: text("reviewer_id"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const editorialContributorsTable = pgTable("editorial_contributors", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  displayName: text("display_name").notNull(),
  roleTitle: text("role_title").notNull(),
  bio: text("bio").notNull(),
  expertise: text("expertise").notNull(),
  websiteUrl: text("website_url"),
  status: text("status").notNull().default("draft"),
  substantive: boolean("substantive").notNull().default(false),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  verificationNote: text("verification_note"),
  disclosure: text("disclosure"),
  reviewerId: text("reviewer_id"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

/** Private by design: this table is never selected by public routes. */
export const editorialContactsTable = pgTable("editorial_contacts", {
  id: serial("id").primaryKey(),
  organisationId: integer("organisation_id"),
  name: text("name").notNull(),
  email: text("email").notNull(),
  roleTitle: text("role_title"),
  lawfulBasis: text("lawful_basis").notNull(),
  consentAt: timestamp("consent_at", { withTimezone: true }),
  notes: text("notes"),
  status: text("status").notNull().default("active"),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

/** Private by design: contains outreach history and link-acquisition metadata. */
export const editorialOutreachTable = pgTable("editorial_outreach", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id"),
  targetType: text("target_type").notNull().default("content"),
  targetResourceId: integer("target_resource_id"),
  targetTitle: text("target_title").notNull(),
  targetUrl: text("target_url"),
  assetType: text("asset_type").notNull().default("editorial_resource"),
  outreachStatus: text("outreach_status").notNull().default("planned"),
  followUpDate: date("follow_up_date", { mode: "string" }),
  contributionStatus: text("contribution_status").notNull().default("not_discussed"),
  earnedCoverageUrl: text("earned_coverage_url"),
  linkStatus: text("link_status").notNull().default("unknown"),
  linkClassification: text("link_classification").notNull().default("editorial"),
  disclosure: text("disclosure"),
  notes: text("notes"),
  reviewerId: text("reviewer_id"),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const editorialRevisionsTable = pgTable("editorial_revisions", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  snapshot: jsonb("snapshot").notNull(),
  changeReason: text("change_reason"),
  changedBy: text("changed_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const editorialAuditEventsTable = pgTable("editorial_audit_events", {
  id: serial("id").primaryKey(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  action: text("action").notNull(),
  fromStatus: text("from_status"),
  toStatus: text("to_status"),
  metadata: jsonb("metadata"),
  actorId: text("actor_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const editorialIndexnowRunsTable = pgTable("editorial_indexnow_runs", {
  id: serial("id").primaryKey(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  reason: text("reason").notNull(),
  status: text("status").notNull(),
  urlCount: integer("url_count").notNull().default(0),
  responseCode: integer("response_code"),
  errorCode: text("error_code"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});