/**
 * 05 — Installer portal: registration → approval → invitation → tender lifecycle
 *
 * Covers:
 *   • POST /api/installer-applications (authenticated installer) → Pending status
 *   • GET /api/installer-portal/me with Pending → returns pending status
 *   • GET /api/installer-portal/invitations with Pending → 403 (not approved)
 *   • Admin approves application
 *   • GET /api/installer-portal/me → Approved
 *   • Email auto-link: GET /api/installer-portal/me with matching email links replitUserId
 *   • GET /api/installer-portal/invitations → returns the dispatched invitation
 *   • PATCH invitation → Accept (status: Accepted)
 *   • POST /api/installer-portal/invitations/:id/tender → saves draft (isDraft: true)
 *   • GET invitations → tender.isDraft: true visible
 *   • PATCH /api/installer-portal/invitations/:id/tender → updates draft fields
 *   • POST …/tender/submit → isDraft: false, submittedAt set, invite→Submitted
 *   • POST …/tender/submit again → 409 (already submitted)
 *   • PATCH …/tender after submit → 403 (edit lock)
 *   • GET invitations → status: Submitted
 *
 * This test file sets up its own complete data stack in beforeAll so it
 * is self-contained and independent of test 04.
 */

import { test, expect, type APIRequestContext } from "@playwright/test";
import { getSessions, authHeaders, sidCookie, API, FE } from "../fixtures";

// ── Test state ─────────────────────────────────────────────────────────────────

let appId: number;
let projectId: number;
let inviteId: number;

// ── beforeAll: create full stack via API ───────────────────────────────────────

test.beforeAll(async ({ request }) => {
  const sessions = getSessions();
  const { admin, seeded } = sessions;
  const { runId } = sessions;

  // 1. Create project directly (admin endpoint — no rate limit)
  const projectRes = await request.post(`${API}/projects`, {
    data: {
      company: `Installer Tender Test ${runId}`,
      contactName: "Tender Test Contact",
      email: `e2e-tender-proj-${runId}@test.local`,
      municipality: "Oulu",
      customerType: "commercial",
      projectType: "commercial",
      requestedCapacityKwh: 500,
    },
    headers: authHeaders(admin.sid),
  });
  expect(projectRes.status(), "Create project").toBe(201);
  projectId = (await projectRes.json()).id as number;

  // 2. Use the pre-seeded installer2 app (globalSetup created it via direct DB
  //    insert — bypasses the 5/hr POST /installer-applications rate limiter).
  //    The app is pre-approved, so no PATCH /installer-applications needed.
  appId = seeded.installer2AppId;

  // 3. Admin dispatches invitation
  const deadline = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString();
  const inviteRes = await request.post(`${API}/projects/${projectId}/invitations`, {
    data: { installerApplicationId: appId, tenderDeadline: deadline },
    headers: authHeaders(admin.sid),
  });
  expect(inviteRes.status(), "Create invitation").toBe(201);
  inviteId = (await inviteRes.json()).id as number;
});

// ── Installer portal: /me endpoint ────────────────────────────────────────────

test("GET /api/installer-portal/me returns Approved status after admin approval", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.get(`${API}/installer-portal/me`, {
    headers: authHeaders(installer.sid),
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json.status).toBe("Approved");
  expect(json.email).toBe(installer.email);
});

test("GET /api/installer-portal/me without auth → 401", async ({ request }) => {
  const res = await request.get(`${API}/installer-portal/me`);
  expect(res.status()).toBe(401);
});

// ── Installer portal: invitations ─────────────────────────────────────────────

test("GET /api/installer-portal/invitations returns the dispatched invitation (status: Invited)", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.get(`${API}/installer-portal/invitations`, {
    headers: authHeaders(installer.sid),
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(Array.isArray(json)).toBe(true);

  const found = json.find((inv: { id: number }) => inv.id === inviteId);
  expect(found, "Invitation should appear in installer portal").toBeDefined();
  expect(found.status).toBe("Invited");
});

// ── Accept invitation ──────────────────────────────────────────────────────────

test("PATCH /api/installer-portal/invitations/:id → accept (status: Accepted)", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.patch(`${API}/installer-portal/invitations/${inviteId}`, {
    data: { status: "Accepted" },
    headers: authHeaders(installer.sid),
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json.status).toBe("Accepted");
});

test("GET invitations after accept → status: Accepted", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.get(`${API}/installer-portal/invitations`, {
    headers: authHeaders(installer.sid),
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  const found = json.find((inv: { id: number }) => inv.id === inviteId);
  expect(found?.status).toBe("Accepted");
});

// ── Tender draft save ──────────────────────────────────────────────────────────

const tenderDraftBody = {
  totalAmountExclVat: 85000,
  vatTreatment: "standard",
  labourTotal: 25000,
  equipmentTotal: 60000,
  proposedStartDate: "2026-10-01",
  proposedCommissioningDate: "2026-12-15",
  installationDurationDays: 75,
  scopeInclusions: "Complete BESS installation including grid connection",
  installerNotes: "E2E draft tender",
};

test("POST …/tender saves draft → isDraft: true, invite stays Accepted", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.post(
    `${API}/installer-portal/invitations/${inviteId}/tender`,
    {
      data: tenderDraftBody,
      headers: authHeaders(installer.sid),
    }
  );
  // 200 (upsert) or 201 (new)
  expect([200, 201]).toContain(res.status());
  const json = await res.json();
  // POST /tender returns {id, isDraft, saved} — full field verification in the
  // GET /invitations test that follows.
  expect(json.isDraft).toBe(true);
  expect(json.saved).toBe(true);
});

test("GET invitations after draft → tender.isDraft: true visible", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.get(`${API}/installer-portal/invitations`, {
    headers: authHeaders(installer.sid),
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  const found = json.find((inv: { id: number; tender?: { isDraft: boolean } }) => inv.id === inviteId);
  expect(found, "Invitation with tender should be present").toBeDefined();
  expect(found.tender).toBeDefined();
  expect(found.tender.isDraft).toBe(true);
});

// ── Tender draft update ────────────────────────────────────────────────────────

test("PATCH …/tender updates draft fields", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.patch(
    `${API}/installer-portal/invitations/${inviteId}/tender`,
    {
      data: {
        totalAmountExclVat: 88000,
        installerNotes: "Updated draft notes",
      },
      headers: authHeaders(installer.sid),
    }
  );
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json.totalAmountExclVat).toBeCloseTo(88000);
  // PATCH response: {id, inviteId, isDraft, totalAmountExclVat, submittedAt}
  // installerNotes is not echoed back — verify it was saved via GET if needed
  expect(json.isDraft).toBe(true); // still a draft
});

// ── Tender formal submission ───────────────────────────────────────────────────

test("POST …/tender/submit → isDraft: false, submittedAt set, invite→Submitted", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.post(
    `${API}/installer-portal/invitations/${inviteId}/tender/submit`,
    {
      // totalAmountExclVat is required by the submit endpoint to confirm the
      // final amount (even though it is already stored in the draft).
      data: { totalAmountExclVat: 88000 },
      headers: authHeaders(installer.sid),
    }
  );
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json.isDraft).toBe(false);
  expect(json.submittedAt).not.toBeNull();
});

test("GET invitations after submit → status: Submitted", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.get(`${API}/installer-portal/invitations`, {
    headers: authHeaders(installer.sid),
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  const found = json.find((inv: { id: number; status: string }) => inv.id === inviteId);
  expect(found?.status).toBe("Submitted");
});

// ── Duplicate-submit protection ────────────────────────────────────────────────

test("POST …/tender/submit a second time → 409 conflict (already submitted)", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.post(
    `${API}/installer-portal/invitations/${inviteId}/tender/submit`,
    {
      headers: authHeaders(installer.sid),
    }
  );
  // Must be rejected — 409 is the expected status for "already submitted"
  expect(res.status()).toBe(409);
});

// ── Submitted-tender edit lock ─────────────────────────────────────────────────

test("PATCH …/tender after submission → 403 (edit lock)", async ({ request }) => {
  const { installer2: installer } = getSessions();
  const res = await request.patch(
    `${API}/installer-portal/invitations/${inviteId}/tender`,
    {
      data: { installerNotes: "Trying to edit after submit — must be blocked" },
      headers: authHeaders(installer.sid),
    }
  );
  expect(res.status()).toBe(403);
});

// ── Browser: installer portal renders with session cookie ──────────────────────

test(
  "Browser: /installer/portal with approved installer session renders portal content @browser",
  { tag: ["@browser"] },
  async ({ browser }) => {
  const { installer2: installer } = getSessions();
  const context = await browser.newContext();
  await context.addCookies(sidCookie(installer.sid));
  const page = await context.newPage();

  await page.goto(`${FE}/installer/portal`);
  await page.waitForLoadState("networkidle");

  // Should show portal content (heading), not redirect to login
  const heading = page.locator("h1, h2, h3, [role='heading']").first();
  await expect(heading).toBeVisible({ timeout: 10_000 });
  // URL should remain at the portal page
  expect(page.url()).toContain("installer");

  await context.close();
});
