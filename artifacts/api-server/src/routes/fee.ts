/**
 * fee.ts — Opportunity fee accounting routes
 *
 * Admin routes (requireAdminAuth):
 *   GET  /admin/fee-config               — read current configured fee rate
 *   PUT  /admin/fee-config               — update fee rate (euro-cents, non-negative integer)
 *   GET  /admin/fee-events               — list all fee events with safe context fields
 *   PATCH /admin/fee-events/:id          — update status / admin notes
 *
 * Installer portal route (requireAuth):
 *   GET  /installer-portal/fee-disclosure — current rate + disclosure text (no event data)
 *
 * Data isolation invariants upheld throughout:
 *   — Fee events join only projects (title, company) and installer_applications (company_name).
 *   — No joins to quotes, quote_items, supplier_products, or any other installer's tenders.
 *   — The fee-disclosure endpoint never returns individual fee event records.
 */

import { Router } from "express";
import { eq, sql } from "drizzle-orm";
import { db, opportunityFeeConfig, opportunityFeeEvents } from "@workspace/db";
import { requireAdminAuth, requireAuth } from "../lib/auth";
import { C_AND_I_TENDER_INVITE, FEE_STATUSES } from "../lib/opportunity-fee";

const router = Router();

// ─── GET /admin/fee-config ────────────────────────────────────────────────────

router.get("/admin/fee-config", requireAdminAuth, async (_req, res): Promise<void> => {
  const [config] = await db
    .select()
    .from(opportunityFeeConfig)
    .where(eq(opportunityFeeConfig.opportunityType, C_AND_I_TENDER_INVITE));

  if (!config) {
    // Seed row not yet inserted — return the known default (€0, fee-free).
    res.json({
      id:               null,
      opportunityType:  C_AND_I_TENDER_INVITE,
      feeAmountEurCents: 0,
      currency:         "EUR",
      label:            "C&I Tender Opportunity Fee",
      notes:            "Founding-cohort rate: €0 (fee-free). Update this value to activate the fee.",
      isActive:         true,
    });
    return;
  }

  res.json(config);
});

// ─── PUT /admin/fee-config ────────────────────────────────────────────────────

router.put("/admin/fee-config", requireAdminAuth, async (req, res): Promise<void> => {
  const { feeAmountEurCents, notes } = req.body as {
    feeAmountEurCents: unknown;
    notes?:            unknown;
  };

  if (
    typeof feeAmountEurCents !== "number" ||
    !Number.isInteger(feeAmountEurCents) ||
    feeAmountEurCents < 0
  ) {
    res.status(400).json({
      error: "feeAmountEurCents must be a non-negative integer (value in euro-cents, e.g. 50000 = €500.00)",
    });
    return;
  }

  const notesValue = typeof notes === "string" ? notes : null;

  // Upsert: one config row per opportunity_type.
  // The startup migration creates opportunity_fee_config_type_unique to back this ON CONFLICT.
  await db.execute(sql`
    INSERT INTO opportunity_fee_config (
      opportunity_type, fee_amount_eur_cents, currency, label, notes,
      is_active, created_at, updated_at
    ) VALUES (
      ${C_AND_I_TENDER_INVITE},
      ${feeAmountEurCents},
      'EUR',
      'C&I Tender Opportunity Fee',
      ${notesValue},
      TRUE,
      NOW(),
      NOW()
    )
    ON CONFLICT (opportunity_type) DO UPDATE SET
      fee_amount_eur_cents = EXCLUDED.fee_amount_eur_cents,
      notes                = EXCLUDED.notes,
      updated_at           = NOW()
  `);

  const [updated] = await db
    .select()
    .from(opportunityFeeConfig)
    .where(eq(opportunityFeeConfig.opportunityType, C_AND_I_TENDER_INVITE));

  res.json(updated);
});

// ─── GET /admin/fee-events ────────────────────────────────────────────────────

/**
 * Returns all fee events enriched with safe public context fields only.
 * Joins: projects (project_number, title, company) and installer_applications
 * (company_name). No financial data from quotes or competing tenders is included.
 */
router.get("/admin/fee-events", requireAdminAuth, async (_req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT
      fe.id,
      fe.project_id,
      fe.invitation_id,
      fe.installer_application_id,
      fe.opportunity_type,
      fe.fee_amount_eur_cents,
      fe.currency,
      fe.status,
      fe.waiver_reason,
      fe.triggered_by,
      fe.triggered_at,
      fe.admin_notes,
      fe.created_at,
      fe.updated_at,
      p.project_number,
      p.title        AS project_title,
      p.company      AS customer_company,
      ia.company_name AS installer_company
    FROM opportunity_fee_events fe
    JOIN projects                p  ON p.id  = fe.project_id
    JOIN installer_applications  ia ON ia.id = fe.installer_application_id
    ORDER BY fe.triggered_at DESC
  `);

  res.json(result.rows ?? result);
});

// ─── PATCH /admin/fee-events/:id ─────────────────────────────────────────────

/**
 * Admin updates the status and/or notes on a specific fee event.
 * Valid statuses: waived | pending | invoiced | paid | credited_cancelled.
 * No automated state-machine enforcement — admin has full discretion.
 */
router.patch("/admin/fee-events/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { status, adminNotes } = req.body as {
    status?:     unknown;
    adminNotes?: unknown;
  };

  if (status !== undefined && !FEE_STATUSES.includes(status as (typeof FEE_STATUSES)[number])) {
    res.status(400).json({
      error: `Invalid status. Must be one of: ${FEE_STATUSES.join(", ")}`,
    });
    return;
  }

  const [existing] = await db
    .select({ id: opportunityFeeEvents.id })
    .from(opportunityFeeEvents)
    .where(eq(opportunityFeeEvents.id, id));

  if (!existing) { res.status(404).json({ error: "Fee event not found" }); return; }

  await db.execute(sql`
    UPDATE opportunity_fee_events SET
      status      = COALESCE(${status       ?? null}, status),
      admin_notes = COALESCE(${adminNotes   ?? null}, admin_notes),
      updated_at  = NOW()
    WHERE id = ${id}
  `);

  const [updated] = await db
    .select()
    .from(opportunityFeeEvents)
    .where(eq(opportunityFeeEvents.id, id));

  res.json(updated);
});

// ─── GET /installer-portal/fee-disclosure ────────────────────────────────────

/**
 * Returns the current configured fee rate and a human-readable disclosure string.
 *
 * Deliberately restricted to rate-level information ONLY:
 *   — No individual fee event records returned.
 *   — No project, invitation, or competing installer data.
 *   — Installers learn only "what is the current platform fee" — nothing more.
 */
router.get("/installer-portal/fee-disclosure", requireAuth, async (_req, res): Promise<void> => {
  const [config] = await db
    .select({
      opportunityType:   opportunityFeeConfig.opportunityType,
      feeAmountEurCents: opportunityFeeConfig.feeAmountEurCents,
      currency:          opportunityFeeConfig.currency,
      label:             opportunityFeeConfig.label,
      notes:             opportunityFeeConfig.notes,
    })
    .from(opportunityFeeConfig)
    .where(eq(opportunityFeeConfig.opportunityType, C_AND_I_TENDER_INVITE));

  const feeAmountEurCents = config?.feeAmountEurCents ?? 0;

  const disclosureText =
    feeAmountEurCents === 0
      ? "No opportunity fee applies to founding-cohort members. You will be notified in advance before any fee takes effect."
      : `A fixed opportunity fee of €${(feeAmountEurCents / 100).toFixed(2)} applies when you receive a qualified C&I tender invitation. ` +
        `This fee is fixed, disclosed before acceptance, and independent of tender outcome or value.`;

  res.json({
    opportunityType:   config?.opportunityType ?? C_AND_I_TENDER_INVITE,
    feeAmountEurCents,
    currency:          config?.currency ?? "EUR",
    label:             config?.label    ?? "C&I Tender Opportunity Fee",
    notes:             config?.notes    ?? null,
    disclosureText,
  });
});

export default router;
