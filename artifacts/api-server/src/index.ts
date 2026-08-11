import app from "./app";
import { logger } from "./lib/logger";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

/**
 * Comprehensive idempotent startup schema migration.
 *
 * Creates all marketplace tables, sequences, foreign keys, and unique
 * constraints needed by the sealed-tender pipeline. Every statement is
 * guarded by IF NOT EXISTS so it is safe to run on every boot and on an
 * existing database that already has the schema.
 *
 * Throws on any error — startup is aborted rather than serving requests
 * against a broken schema.
 */
async function applyStartupMigration(): Promise<void> {
  // ── Sequences ────────────────────────────────────────────────────────────
  await db.execute(sql`CREATE SEQUENCE IF NOT EXISTS rfq_number_seq START 1 INCREMENT 1`);
  await db.execute(sql`CREATE SEQUENCE IF NOT EXISTS quote_number_seq START 1 INCREMENT 1`);
  await db.execute(sql`CREATE SEQUENCE IF NOT EXISTS app_number_seq START 1 INCREMENT 1`);
  await db.execute(sql`CREATE SEQUENCE IF NOT EXISTS project_number_seq START 1 INCREMENT 1`);

  // ── installer_applications ────────────────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS installer_applications (
      id                        SERIAL PRIMARY KEY,
      application_number        TEXT NOT NULL UNIQUE,
      status                    TEXT NOT NULL DEFAULT 'Pending',
      company_name              TEXT NOT NULL,
      contact_name              TEXT NOT NULL,
      email                     TEXT NOT NULL,
      phone                     TEXT,
      municipality              TEXT,
      capabilities              JSONB NOT NULL DEFAULT '[]',
      years_in_business         INTEGER,
      number_of_technicians     INTEGER,
      certifications            TEXT,
      previous_installations    TEXT,
      notable_projects          TEXT,
      annual_installation_capacity INTEGER,
      public_liability_insurer  TEXT,
      public_liability_expiry   TEXT,
      professional_indemnity_insurer TEXT,
      professional_indemnity_expiry TEXT,
      about_company             TEXT,
      unique_value_proposition  TEXT,
      admin_review_notes        TEXT,
      admin_info_request_message TEXT,
      clerk_user_id             TEXT,
      created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── projects ──────────────────────────────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS projects (
      id                               SERIAL PRIMARY KEY,
      project_number                   TEXT NOT NULL UNIQUE,
      rfq_id                           INTEGER REFERENCES rfqs(id),
      status                           TEXT NOT NULL DEFAULT 'Enquiry',
      title                            TEXT,
      company                          TEXT NOT NULL,
      contact_name                     TEXT NOT NULL,
      email                            TEXT NOT NULL,
      phone                            TEXT,
      municipality                     TEXT,
      project_type                     TEXT,
      customer_type                    TEXT,
      requested_capacity_kwh           REAL,
      has_solar                        BOOLEAN NOT NULL DEFAULT FALSE,
      existing_solar_capacity_kwp      REAL,
      existing_inverter                TEXT,
      backup_required                  BOOLEAN NOT NULL DEFAULT FALSE,
      vpp_interest                     BOOLEAN NOT NULL DEFAULT FALSE,
      preferred_manufacturer           TEXT,
      target_installation_date         TEXT,
      customer_notes                   TEXT,
      package_notes                    TEXT,
      admin_notes                      TEXT,
      awarded_installer_application_id INTEGER,
      awarded_at                       TIMESTAMPTZ,
      award_notes                      TEXT,
      created_at                       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at                       TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── tender_invites ────────────────────────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS tender_invites (
      id                        SERIAL PRIMARY KEY,
      project_id                INTEGER NOT NULL REFERENCES projects(id),
      installer_application_id  INTEGER NOT NULL REFERENCES installer_applications(id),
      status                    TEXT NOT NULL DEFAULT 'Invited',
      invite_token              TEXT NOT NULL UNIQUE,
      tender_deadline           TIMESTAMPTZ,
      decline_reason            TEXT,
      admin_notes               TEXT,
      sent_at                   TIMESTAMPTZ,
      responded_at              TIMESTAMPTZ,
      created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── tenders ───────────────────────────────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS tenders (
      id                          SERIAL PRIMARY KEY,
      invite_id                   INTEGER NOT NULL REFERENCES tender_invites(id),
      project_id                  INTEGER NOT NULL REFERENCES projects(id),
      installer_application_id    INTEGER NOT NULL REFERENCES installer_applications(id),
      total_amount_excl_vat       REAL NOT NULL,
      vat_treatment               TEXT NOT NULL DEFAULT 'standard',
      vat_explanation             TEXT,
      labour_total                REAL,
      equipment_total             REAL,
      proposed_start_date         TEXT,
      installation_duration_days  INTEGER,
      lead_time_weeks             INTEGER,
      scope_inclusions            TEXT,
      scope_exclusions            TEXT,
      assumptions                 TEXT,
      workmanship_warranty_years  INTEGER,
      additional_warranty_details TEXT,
      installer_notes             TEXT,
      tender_valid_until          TEXT,
      admin_comparison_notes      TEXT,
      submitted_at                TIMESTAMPTZ,
      created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── Constraints & indexes ─────────────────────────────────────────────────

  // One project per RFQ (nulls permitted — manual projects have no RFQ)
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS projects_rfq_id_unique
      ON projects(rfq_id)
  `);

  // Exactly one Awarded invite per project — enforces single-winner invariant
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS tender_invites_one_awarded_per_project
      ON tender_invites(project_id)
      WHERE status = 'Awarded'
  `);

  logger.info("Startup migration complete (idempotent)");
}

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// Run migration synchronously before accepting connections.
// If migration fails, the process exits — we do not serve against a broken schema.
applyStartupMigration()
  .then(() => {
    app.listen(port, (err) => {
      if (err) {
        logger.error({ err }, "Error listening on port");
        process.exit(1);
      }
      logger.info({ port }, "Server listening");
    });
  })
  .catch((err) => {
    logger.error({ err }, "Startup migration failed — aborting");
    process.exit(1);
  });
