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

  // Idempotent column additions for installer_applications (added in later sessions)
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS business_id TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS website TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS years_in_business TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS regions_served TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS operating_area_description TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS electrical_contractor_licence TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS licence_holder_name TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS licence_registration_number TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS tukes_registration_number TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS seti_or_kiwa_number TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS brands_installed TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS ess_installations_last_12_months TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS largest_project_kwh TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS public_liability_policy_number TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS has_professional_indemnity TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS has_iso9001 TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS other_certifications TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS team_description TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS uploaded_documents TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS pricing_profile TEXT`);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS admin_info_request_message TEXT`);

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
      is_draft                    BOOLEAN NOT NULL DEFAULT TRUE,
      total_amount_excl_vat       REAL,
      vat_treatment               TEXT NOT NULL DEFAULT 'standard',
      vat_explanation             TEXT,
      labour_total                REAL,
      equipment_total             REAL,
      commercial_breakdown        TEXT,
      proposed_start_date         TEXT,
      proposed_commissioning_date TEXT,
      installation_duration_days  INTEGER,
      lead_time_weeks             INTEGER,
      scope_inclusions            TEXT,
      scope_exclusions            TEXT,
      assumptions                 TEXT,
      payment_terms               TEXT,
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

  // Idempotent column additions for tenders (backwards-compat with older schema)
  await db.execute(sql`ALTER TABLE tenders ADD COLUMN IF NOT EXISTS is_draft BOOLEAN NOT NULL DEFAULT FALSE`);
  await db.execute(sql`ALTER TABLE tenders ADD COLUMN IF NOT EXISTS commercial_breakdown TEXT`);
  await db.execute(sql`ALTER TABLE tenders ADD COLUMN IF NOT EXISTS proposed_commissioning_date TEXT`);
  await db.execute(sql`ALTER TABLE tenders ADD COLUMN IF NOT EXISTS payment_terms TEXT`);
  await db.execute(sql`ALTER TABLE tenders ALTER COLUMN submitted_at DROP NOT NULL`);
  await db.execute(sql`ALTER TABLE tenders ALTER COLUMN total_amount_excl_vat DROP NOT NULL`);

  // ── rfqs ─ add clerk_user_id for customer account linkage ─────────────────
  await db.execute(sql`ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS clerk_user_id TEXT`);

  // ── rfqs ─ add calculator_snapshot for Pass 2 snap handoff ────────────────
  await db.execute(sql`ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS calculator_snapshot JSONB`);

  // ── rfq_drafts — customer RFQ draft storage ───────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS rfq_drafts (
      id            SERIAL PRIMARY KEY,
      clerk_user_id TEXT NOT NULL,
      rfq_type      TEXT NOT NULL,
      draft_data    TEXT NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS rfq_drafts_user_type_unique
      ON rfq_drafts(clerk_user_id, rfq_type)
  `);

  // ── installer_app_drafts — installer application draft storage ────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS installer_app_drafts (
      id            SERIAL PRIMARY KEY,
      clerk_user_id TEXT NOT NULL UNIQUE,
      draft_data    TEXT NOT NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── market_data_meta — admin-managed provenance for Fingrid/market data ──
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS market_data_meta (
      id            SERIAL PRIMARY KEY,
      source        TEXT NOT NULL DEFAULT 'Fingrid Open Data (avoin.fingrid.fi) — CC-BY 4.0',
      period        TEXT NOT NULL DEFAULT '2024 calendar year (Jan–Dec 2024, provisional figures)',
      last_verified DATE NOT NULL DEFAULT CURRENT_DATE,
      verified_by   TEXT NOT NULL DEFAULT 'Procura ESS team',
      notes         TEXT,
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── opportunity_fee_config ────────────────────────────────────────────────
  // Admin-configurable fee schedule. One row per opportunity_type.
  // Default: €0 (founding/beta cohort fee-free).
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS opportunity_fee_config (
      id                   SERIAL PRIMARY KEY,
      opportunity_type     TEXT    NOT NULL,
      fee_amount_eur_cents INTEGER NOT NULL DEFAULT 0,
      currency             TEXT    NOT NULL DEFAULT 'EUR',
      label                TEXT    NOT NULL,
      notes                TEXT,
      is_active            BOOLEAN NOT NULL DEFAULT TRUE,
      created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // UNIQUE on opportunity_type enables ON CONFLICT (opportunity_type) upsert.
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS opportunity_fee_config_type_unique
      ON opportunity_fee_config(opportunity_type)
  `);

  // Seed the single V1 config row if it doesn't exist yet.
  await db.execute(sql`
    INSERT INTO opportunity_fee_config
      (opportunity_type, fee_amount_eur_cents, currency, label, notes, is_active)
    VALUES (
      'c_and_i_tender_invite',
      0,
      'EUR',
      'C&I Tender Opportunity Fee',
      'Founding-cohort rate: €0 (fee-free). Update fee_amount_eur_cents to activate.',
      TRUE
    )
    ON CONFLICT (opportunity_type) DO NOTHING
  `);

  // ── opportunity_fee_events ────────────────────────────────────────────────
  // Durable billing record — one row per tender_invites.id.
  // fee_amount_eur_cents is a snapshot frozen at trigger time.
  // Statuses: waived | pending | invoiced | paid | credited_cancelled
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS opportunity_fee_events (
      id                       SERIAL PRIMARY KEY,
      project_id               INTEGER NOT NULL REFERENCES projects(id),
      invitation_id            INTEGER NOT NULL REFERENCES tender_invites(id),
      installer_application_id INTEGER NOT NULL REFERENCES installer_applications(id),
      opportunity_type         TEXT    NOT NULL,
      fee_amount_eur_cents     INTEGER NOT NULL,
      currency                 TEXT    NOT NULL DEFAULT 'EUR',
      status                   TEXT    NOT NULL DEFAULT 'waived',
      waiver_reason            TEXT,
      triggered_by             TEXT    NOT NULL,
      triggered_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      admin_notes              TEXT,
      created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // UNIQUE on invitation_id enforces idempotency via ON CONFLICT (invitation_id) DO NOTHING.
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS opportunity_fee_events_invitation_unique
      ON opportunity_fee_events(invitation_id)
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

  // ── Auth — sessions and users tables ────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sessions (
      sid     TEXT PRIMARY KEY,
      sess    JSONB NOT NULL,
      expire  TIMESTAMPTZ NOT NULL
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS sessions_expire_idx ON sessions(expire)
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id                 TEXT PRIMARY KEY,
      email              TEXT,
      first_name         TEXT,
      last_name          TEXT,
      profile_image_url  TEXT,
      password_hash      TEXT,
      role               TEXT NOT NULL DEFAULT 'user',
      created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Credential login: scrypt hash in `scrypt$<salt>$<key>` form. Nullable so
  // rows created before credential login (or by the seed before hashing) are
  // valid; a null hash simply cannot sign in.
  await db.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT`);

  // ── Replit Auth — replit_user_id columns on auth-aware tables ──────────
  await db.execute(sql`ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS replit_user_id TEXT`);
  await db.execute(sql`ALTER TABLE rfq_drafts ADD COLUMN IF NOT EXISTS replit_user_id TEXT`);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS rfq_drafts_replit_user_type_unique
      ON rfq_drafts(replit_user_id, rfq_type)
      WHERE replit_user_id IS NOT NULL
  `);
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE rfq_drafts ALTER COLUMN clerk_user_id DROP NOT NULL;
    EXCEPTION WHEN others THEN NULL; END $$
  `);
  await db.execute(sql`ALTER TABLE installer_applications ADD COLUMN IF NOT EXISTS replit_user_id TEXT`);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS installer_applications_replit_user_id_unique
      ON installer_applications(replit_user_id)
      WHERE replit_user_id IS NOT NULL
  `);
  await db.execute(sql`ALTER TABLE installer_app_drafts ADD COLUMN IF NOT EXISTS replit_user_id TEXT`);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS installer_app_drafts_replit_user_id_unique
      ON installer_app_drafts(replit_user_id)
      WHERE replit_user_id IS NOT NULL
  `);
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE installer_app_drafts ALTER COLUMN clerk_user_id DROP NOT NULL;
    EXCEPTION WHEN others THEN NULL; END $$
  `);

  // ── Stripe payment tables ─────────────────────────────────────────────────
  //
  // Each CREATE TABLE statement lists ALL columns from the Drizzle schema so a
  // fresh deployment gets the full schema.  ALTER TABLE statements follow each
  // CREATE TABLE to add any columns that may be missing in an existing deployment
  // where the table was created by an earlier, incomplete migration run.
  // Every statement is guarded by IF NOT EXISTS / IF NOT EXISTS so it is safe
  // to run on every boot.

  // stripe_payment_config ────────────────────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS stripe_payment_config (
      id                   SERIAL PRIMARY KEY,
      product_key          TEXT NOT NULL UNIQUE,
      product_name         TEXT NOT NULL,
      product_description  TEXT NOT NULL DEFAULT '',
      price_eur_cents      INTEGER NOT NULL DEFAULT 0,
      currency             TEXT NOT NULL DEFAULT 'EUR',
      vat_rate_pct         INTEGER NOT NULL DEFAULT 0,
      terms_version        TEXT NOT NULL DEFAULT 'v1',
      is_active            BOOLEAN NOT NULL DEFAULT false,
      notes                TEXT,
      created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Additive columns for existing deployments
  await db.execute(sql`ALTER TABLE stripe_payment_config ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
  await db.execute(sql`ALTER TABLE stripe_payment_config ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);

  // Seed default Professional Feasibility Report config if absent
  await db.execute(sql`
    INSERT INTO stripe_payment_config (
      product_key, product_name, product_description,
      price_eur_cents, currency, vat_rate_pct, terms_version, is_active
    ) VALUES (
      'professional_feasibility_report',
      'Professional Feasibility Report',
      'Site-specific C&I BESS feasibility assessment, covering financial modelling, grid connection requirements, indicative system sizing and project ROI.',
      0, 'EUR', 0, 'v1', false
    )
    ON CONFLICT (product_key) DO NOTHING
  `);

  // stripe_payments ──────────────────────────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS stripe_payments (
      id                           SERIAL PRIMARY KEY,
      rfq_id                       INTEGER REFERENCES rfqs(id) ON DELETE SET NULL,
      replit_user_id               TEXT,
      stripe_checkout_session_id   TEXT UNIQUE,             -- nullable: set after Stripe session created
      stripe_payment_intent_id     TEXT UNIQUE,
      stripe_customer_id           TEXT,
      stripe_charge_id             TEXT,
      payment_status               TEXT NOT NULL DEFAULT 'pending',
      stripe_mode                  TEXT NOT NULL DEFAULT 'test',
      product_key                  TEXT NOT NULL,
      product_name                 TEXT NOT NULL,
      product_description          TEXT NOT NULL DEFAULT '',
      price_eur_cents              INTEGER NOT NULL,
      charged_total_eur_cents      INTEGER NOT NULL DEFAULT 0,
      currency                     TEXT NOT NULL DEFAULT 'EUR',
      vat_rate_pct                 INTEGER NOT NULL DEFAULT 0,
      terms_version                TEXT NOT NULL,
      customer_email               TEXT,
      customer_name                TEXT,
      rfq_number                   TEXT,
      refund_status                TEXT NOT NULL DEFAULT 'none',
      refunded_amount_eur_cents    INTEGER NOT NULL DEFAULT 0,
      refund_reason                TEXT,
      stripe_refund_id             TEXT,
      refunded_at                  TIMESTAMPTZ,
      refunded_by_admin_id         TEXT,
      dispute_status               TEXT NOT NULL DEFAULT 'none',
      stripe_dispute_id            TEXT,
      customer_ip_address          TEXT,
      last_stripe_event_id         TEXT,
      checkout_created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      paid_at                      TIMESTAMPTZ,
      created_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Additive columns for existing deployments (columns missing from first DDL)
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS replit_user_id TEXT`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS stripe_charge_id TEXT`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS rfq_number TEXT`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS refund_reason TEXT`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS stripe_refund_id TEXT`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS refunded_by_admin_id TEXT`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS customer_ip_address TEXT`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS last_stripe_event_id TEXT`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
  // charged_total_eur_cents = VAT-inclusive amount sent to Stripe (may differ from price_eur_cents when vatRatePct > 0)
  await db.execute(sql`ALTER TABLE stripe_payments ADD COLUMN IF NOT EXISTS charged_total_eur_cents INTEGER NOT NULL DEFAULT 0`);
  // Allow NULL on stripe_checkout_session_id — payment record is now inserted
  // before the Stripe session is created to prevent double-charge races.
  // Existing NOT NULL rows are unaffected (the column already has values).
  await db.execute(sql`
    ALTER TABLE stripe_payments
      ALTER COLUMN stripe_checkout_session_id DROP NOT NULL
  `);

  // Payment status column on rfqs
  await db.execute(sql`
    ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid'
  `);

  // payment_evidence_events ──────────────────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS payment_evidence_events (
      id               SERIAL PRIMARY KEY,
      payment_id       INTEGER NOT NULL REFERENCES stripe_payments(id) ON DELETE CASCADE,
      rfq_id           INTEGER,
      replit_user_id   TEXT,
      event_type       TEXT NOT NULL,
      payload          JSONB,
      admin_note       TEXT,
      stripe_event_id  TEXT UNIQUE,
      occurred_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Additive columns for existing deployments
  await db.execute(sql`ALTER TABLE payment_evidence_events ADD COLUMN IF NOT EXISTS rfq_id INTEGER`);
  await db.execute(sql`ALTER TABLE payment_evidence_events ADD COLUMN IF NOT EXISTS replit_user_id TEXT`);
  await db.execute(sql`ALTER TABLE payment_evidence_events ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);

  // stripe_disputes ──────────────────────────────────────────────────────────
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS stripe_disputes (
      id                       SERIAL PRIMARY KEY,
      payment_id               INTEGER NOT NULL REFERENCES stripe_payments(id) ON DELETE CASCADE,
      rfq_id                   INTEGER,
      replit_user_id           TEXT,
      stripe_dispute_id        TEXT NOT NULL UNIQUE,
      stripe_charge_id         TEXT,
      stripe_payment_intent_id TEXT,
      dispute_status           TEXT NOT NULL,
      dispute_reason           TEXT,
      amount_eur_cents         INTEGER NOT NULL,
      currency                 TEXT NOT NULL DEFAULT 'EUR',
      stripe_deadline          TIMESTAMPTZ,
      is_charge_refunded       BOOLEAN NOT NULL DEFAULT false,
      evidence_submitted       BOOLEAN NOT NULL DEFAULT false,
      evidence_submitted_at    TIMESTAMPTZ,
      evidence_pack_json       JSONB,
      has_transaction_summary  BOOLEAN NOT NULL DEFAULT false,
      has_tos_acceptance       BOOLEAN NOT NULL DEFAULT false,
      has_product_description  BOOLEAN NOT NULL DEFAULT false,
      has_pricing_at_purchase  BOOLEAN NOT NULL DEFAULT false,
      has_delivery_evidence    BOOLEAN NOT NULL DEFAULT false,
      has_customer_comms       BOOLEAN NOT NULL DEFAULT false,
      has_refund_history       BOOLEAN NOT NULL DEFAULT false,
      has_admin_notes          BOOLEAN NOT NULL DEFAULT false,
      stripe_dispute_raw       JSONB,
      admin_notes              TEXT,
      dispute_created_at       TIMESTAMPTZ NOT NULL,
      dispute_closed_at        TIMESTAMPTZ,
      created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Additive columns for existing deployments
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS rfq_id INTEGER`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS replit_user_id TEXT`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS stripe_charge_id TEXT`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS evidence_submitted_at TIMESTAMPTZ`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS evidence_pack_json JSONB`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS stripe_dispute_raw JSONB`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS admin_notes TEXT`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
  await db.execute(sql`ALTER TABLE stripe_disputes ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
  // Rename evidence_pack → evidence_pack_json if the old column exists (safe no-op if already done)
  await db.execute(sql`
    DO $$ BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'stripe_disputes' AND column_name = 'evidence_pack'
      ) THEN
        ALTER TABLE stripe_disputes RENAME COLUMN evidence_pack TO evidence_pack_json;
      END IF;
    EXCEPTION WHEN others THEN NULL; END $$
  `);

  // ── Editorial authority workspace ─────────────────────────────────────────
  // These tables are deliberately separate from procurement, customer, and
  // payment data. Public routes select only approved substantive fields.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS editorial_resources (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Professional guidance',
      resource_type TEXT NOT NULL DEFAULT 'guide',
      status TEXT NOT NULL DEFAULT 'draft',
      substantive BOOLEAN NOT NULL DEFAULT FALSE,
      verification_note TEXT,
      disclosure TEXT,
      outbound_links JSONB NOT NULL DEFAULT '[]'::jsonb,
      reviewer_id TEXT,
      reviewed_at TIMESTAMPTZ,
      published_at TIMESTAMPTZ,
      created_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS editorial_organisations (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      summary TEXT NOT NULL,
      body TEXT NOT NULL,
      website_url TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      substantive BOOLEAN NOT NULL DEFAULT FALSE,
      verified_at TIMESTAMPTZ,
      verification_note TEXT,
      disclosure TEXT,
      reviewer_id TEXT,
      reviewed_at TIMESTAMPTZ,
      published_at TIMESTAMPTZ,
      created_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS editorial_contributors (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      bio TEXT NOT NULL,
      expertise TEXT NOT NULL,
      website_url TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      substantive BOOLEAN NOT NULL DEFAULT FALSE,
      verified_at TIMESTAMPTZ,
      verification_note TEXT,
      disclosure TEXT,
      reviewer_id TEXT,
      reviewed_at TIMESTAMPTZ,
      published_at TIMESTAMPTZ,
      created_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS editorial_contacts (
      id SERIAL PRIMARY KEY,
      organisation_id INTEGER,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      role_title TEXT,
      lawful_basis TEXT NOT NULL,
      consent_at TIMESTAMPTZ,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS editorial_outreach (
      id SERIAL PRIMARY KEY,
      contact_id INTEGER,
      target_type TEXT NOT NULL DEFAULT 'content',
      target_resource_id INTEGER,
      target_title TEXT NOT NULL,
      target_url TEXT,
      asset_type TEXT NOT NULL DEFAULT 'editorial_resource',
      outreach_status TEXT NOT NULL DEFAULT 'planned',
      follow_up_date DATE,
      contribution_status TEXT NOT NULL DEFAULT 'not_discussed',
      earned_coverage_url TEXT,
      link_status TEXT NOT NULL DEFAULT 'unknown',
      link_classification TEXT NOT NULL DEFAULT 'editorial',
      disclosure TEXT,
      notes TEXT,
      reviewer_id TEXT,
      created_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS editorial_revisions (
      id SERIAL PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      snapshot JSONB NOT NULL,
      change_reason TEXT,
      changed_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS editorial_audit_events (
      id SERIAL PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      from_status TEXT,
      to_status TEXT,
      metadata JSONB,
      actor_id TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS editorial_indexnow_runs (
      id SERIAL PRIMARY KEY,
      idempotency_key TEXT NOT NULL UNIQUE,
      reason TEXT NOT NULL,
      status TEXT NOT NULL,
      url_count INTEGER NOT NULL DEFAULT 0,
      response_code INTEGER,
      error_code TEXT,
      submitted_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS editorial_resources_status_idx ON editorial_resources(status, substantive)`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS editorial_organisations_status_idx ON editorial_organisations(status, substantive)`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS editorial_contributors_status_idx ON editorial_contributors(status, substantive)`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS editorial_audit_entity_idx ON editorial_audit_events(entity_type, entity_id, created_at)`);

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
