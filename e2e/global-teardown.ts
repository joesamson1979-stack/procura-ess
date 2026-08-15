/**
 * Playwright global teardown — runs once after the whole suite.
 *
 * Deletes the four injected sessions created by global-setup.
 * Test data created during test runs (RFQs, projects, installer applications,
 * tenders) is deliberately NOT deleted here: it stays visible in the shared
 * dev DB for post-run inspection.  All such records use the e2e-{runId}-*
 * namespace in their key identifiers and are recognisable at a glance.
 *
 * To purge all e2e test data manually:
 *   DELETE FROM sessions WHERE sid IN (... the four sids from the JSON file);
 *   DELETE FROM installer_applications WHERE email LIKE 'e2e-%@test.local';
 *   DELETE FROM rfqs WHERE email LIKE 'e2e-%@test.local';
 */

import pg from "pg";
import { readFileSync, existsSync } from "node:fs";

const { Pool } = pg;

export default async function globalTeardown(): Promise<void> {
  const sessionsFile = "/tmp/procura-e2e-sessions.json";
  if (!existsSync(sessionsFile)) {
    console.log("[E2E global-teardown] No sessions file found — skipping cleanup");
    return;
  }

  const sessions = JSON.parse(readFileSync(sessionsFile, "utf-8"));
  const sids: string[] = [
    sessions.customer?.sid,
    sessions.admin?.sid,
    sessions.installer?.sid,
    sessions.installer2?.sid,
    sessions.nonadmin?.sid,
  ].filter(Boolean);

  if (sids.length === 0) return;

  const pool = new Pool({ connectionString: process.env["DATABASE_URL"] });
  try {
    const placeholders = sids.map((_, i) => `$${i + 1}`).join(", ");
    const result = await pool.query(
      `DELETE FROM sessions WHERE sid IN (${placeholders})`,
      sids
    );
    console.log(`\n[E2E global-teardown] Deleted ${result.rowCount} test sessions  runId=${sessions.runId}`);
  } finally {
    await pool.end();
  }
}
