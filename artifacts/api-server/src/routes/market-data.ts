/**
 * Market Data Metadata Routes
 *
 * Provides a managed metadata record for the Fingrid/market data used in the
 * calculators. The actual numeric constants remain in the frontend
 * calculator-data.ts; this table records the provenance and verification
 * status so the displayed timestamp is accurate and admin-controlled.
 *
 * GET  /api/market-data/meta        — public (read by calculators)
 * PATCH /api/market-data/meta       — admin only (update verification record)
 */

import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireAdminAuth } from "../lib/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// Ensure the table exists (idempotent — also created at startup in index.ts)
async function ensureTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS market_data_meta (
      id              SERIAL PRIMARY KEY,
      source          TEXT NOT NULL DEFAULT 'Fingrid Open Data (avoin.fingrid.fi) — CC-BY 4.0',
      period          TEXT NOT NULL DEFAULT '2024 calendar year (Jan–Dec 2024, provisional figures)',
      last_verified   DATE NOT NULL DEFAULT CURRENT_DATE,
      verified_by     TEXT NOT NULL DEFAULT 'Procura ESS team',
      notes           TEXT,
      updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}
ensureTable().catch((err) => logger.warn({ err }, "[market-data] table ensure failed"));

// ── GET /api/market-data/meta — public ───────────────────────────────────────

router.get("/market-data/meta", async (_req, res): Promise<void> => {
  try {
    const result = await db.execute<{
      source: string;
      period: string;
      last_verified: string;
      verified_by: string;
      notes: string | null;
      updated_at: string;
    }>(sql`SELECT source, period, last_verified, verified_by, notes, updated_at FROM market_data_meta ORDER BY id DESC LIMIT 1`);

    if (result.rows.length === 0) {
      // No row yet — return the hardcoded defaults so the calculator falls back gracefully
      res.json({
        source: "Fingrid Open Data (avoin.fingrid.fi) — CC-BY 4.0",
        period: "2024 calendar year (Jan–Dec 2024, provisional figures)",
        lastVerified: null,
        verifiedBy: null,
        notes: null,
        managed: false,
      });
      return;
    }

    const row = result.rows[0];
    res.json({
      source: row.source,
      period: row.period,
      lastVerified: row.last_verified,
      verifiedBy: row.verified_by,
      notes: row.notes ?? null,
      managed: true,
    });
  } catch (err) {
    logger.warn({ err }, "[market-data] GET meta failed — returning fallback");
    res.json({
      source: "Fingrid Open Data (avoin.fingrid.fi) — CC-BY 4.0",
      period: "2024 calendar year (Jan–Dec 2024, provisional figures)",
      lastVerified: null,
      verifiedBy: null,
      notes: null,
      managed: false,
    });
  }
});

// ── PATCH /api/market-data/meta — admin only ─────────────────────────────────

router.patch("/market-data/meta", requireAdminAuth, async (req, res): Promise<void> => {
  const { source, period, lastVerified, verifiedBy, notes } = req.body as {
    source?: string;
    period?: string;
    lastVerified?: string;
    verifiedBy?: string;
    notes?: string;
  };

  if (!source && !period && !lastVerified && !verifiedBy && notes === undefined) {
    res.status(400).json({ error: "At least one field required: source, period, lastVerified, verifiedBy, notes" });
    return;
  }

  // Validate date format
  if (lastVerified) {
    const d = new Date(lastVerified);
    if (isNaN(d.getTime())) {
      res.status(400).json({ error: "lastVerified must be a valid ISO date string (YYYY-MM-DD)" });
      return;
    }
  }

  try {
    // Upsert: delete existing row and insert new (single-row table pattern)
    // First fetch existing to merge
    const existing = await db.execute<{
      source: string; period: string; last_verified: string; verified_by: string; notes: string | null;
    }>(sql`SELECT source, period, last_verified, verified_by, notes FROM market_data_meta ORDER BY id DESC LIMIT 1`);

    const current = existing.rows[0] ?? {
      source: "Fingrid Open Data (avoin.fingrid.fi) — CC-BY 4.0",
      period: "2024 calendar year (Jan–Dec 2024, provisional figures)",
      last_verified: new Date().toISOString().split("T")[0],
      verified_by: "Procura ESS team",
      notes: null,
    };

    const newSource = source ?? current.source;
    const newPeriod = period ?? current.period;
    const newLastVerified = lastVerified ?? current.last_verified;
    const newVerifiedBy = verifiedBy ?? current.verified_by;
    const newNotes = notes !== undefined ? (notes || null) : current.notes;

    // Delete old rows and insert one clean row
    await db.execute(sql`DELETE FROM market_data_meta`);
    await db.execute(sql`
      INSERT INTO market_data_meta (source, period, last_verified, verified_by, notes, updated_at)
      VALUES (
        ${newSource},
        ${newPeriod},
        ${newLastVerified}::date,
        ${newVerifiedBy},
        ${newNotes},
        NOW()
      )
    `);

    res.json({
      source: newSource,
      period: newPeriod,
      lastVerified: newLastVerified,
      verifiedBy: newVerifiedBy,
      notes: newNotes,
      managed: true,
    });
  } catch (err: any) {
    logger.error({ err }, "[market-data] PATCH meta failed");
    res.status(500).json({ error: "Failed to update market data metadata" });
  }
});

export default router;
