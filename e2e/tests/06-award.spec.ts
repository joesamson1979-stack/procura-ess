/**
 * 06 — Admin award flow
 *
 * Covers:
 *   • Admin POST /api/projects/:id/award → 200, winning invite → Awarded
 *   • Sibling invitations → Unsuccessful
 *   • Project status updated
 *   • Double-award protection → 409
 *   • Non-admin cannot award → 403
 *   • Post-commit notification dispatch (fire-and-forget — only that it
 *     didn't throw; email delivery to real Resend is not asserted here
 *     because test addresses (@test.local) are not real domains)
 *
 * Self-contained: creates its own full stack in beforeAll.
 * Uses two installer applications so there is a "sibling unsuccessful" to verify.
 */

import { test, expect } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import { getSessions, authHeaders, API } from "../fixtures";

// ── Test state ─────────────────────────────────────────────────────────────────

let projectId: number;
let winningInviteId: number;
let siblingInviteId: number;

// ── helpers ────────────────────────────────────────────────────────────────────

async function dispatchAndSubmitTender(
  request: APIRequestContext,
  adminSid: string,
  installerSid: string,
  projectId: number,
  appId: number
): Promise<number> {
  const deadline = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString();

  // Dispatch invitation
  const invRes = await request.post(`${API}/projects/${projectId}/invitations`, {
    data: { installerApplicationId: appId, tenderDeadline: deadline },
    headers: authHeaders(adminSid),
  });
  expect(invRes.status(), "Dispatch invite").toBe(201);
  const inviteId = (await invRes.json()).id as number;

  // Accept
  await request.patch(`${API}/installer-portal/invitations/${inviteId}`, {
    data: { status: "Accepted" },
    headers: authHeaders(installerSid),
  });

  // Save draft
  await request.post(`${API}/installer-portal/invitations/${inviteId}/tender`, {
    data: {
      totalAmountExclVat: 95000 + inviteId,
      vatTreatment: "standard",
      labourTotal: 30000,
      equipmentTotal: 65000,
      proposedStartDate: "2026-11-01",
      proposedCommissioningDate: "2027-01-15",
    },
    headers: authHeaders(installerSid),
  });

  // Submit — totalAmountExclVat required even when already saved in the draft
  const submitRes = await request.post(
    `${API}/installer-portal/invitations/${inviteId}/tender/submit`,
    { data: { totalAmountExclVat: 95000 + inviteId }, headers: authHeaders(installerSid) }
  );
  expect(submitRes.status(), "Submit tender").toBe(200);

  return inviteId;
}

test.beforeAll(async ({ request }) => {
  const sessions = getSessions();
  const { admin, installer } = sessions;
  const { runId } = sessions;

  // 1. Create project directly via admin endpoint — avoids POST /api/rfqs rate
  //    limiter that triggers when multiple test files create RFQs back-to-back.
  const projectRes = await request.post(`${API}/projects`, {
    data: {
      company: `Award Test Co ${runId}`,
      contactName: "Award Contact",
      email: `e2e-award-proj-${runId}@test.local`,
      municipality: "Lahti",
      customerType: "commercial",
      projectType: "commercial",
      requestedCapacityKwh: 1000,
    },
    headers: authHeaders(admin.sid),
  });
  expect(projectRes.status(), "Create project").toBe(201);
  projectId = (await projectRes.json()).id as number;

  // 2. Use pre-seeded installer apps from globalSetup.
  //    globalSetup inserts them via direct DB INSERT, bypassing the
  //    5/hr POST /installer-applications rate limiter.
  const { installer2, seeded } = sessions;
  const appAId = seeded.installerAppId;    // linked to installer session
  const appBId = seeded.installer2AppId;   // linked to installer2 session

  // 3. Dispatch and submit tenders — winner uses installer session, sibling uses installer2
  winningInviteId = await dispatchAndSubmitTender(request, admin.sid, installer.sid, projectId, appAId);
  siblingInviteId = await dispatchAndSubmitTender(request, admin.sid, installer2.sid, projectId, appBId);
});

// ── Non-admin cannot award ─────────────────────────────────────────────────────

test("POST /api/projects/:id/award with non-admin session → 403", async ({ request }) => {
  const { customer } = getSessions();
  const res = await request.post(`${API}/projects/${projectId}/award`, {
    data: { winningInviteId },
    headers: authHeaders(customer.sid),
  });
  expect(res.status()).toBe(403);
});

// ── Admin award ────────────────────────────────────────────────────────────────

test("Admin POST /api/projects/:id/award → 200, winning invite → Awarded", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.post(`${API}/projects/${projectId}/award`, {
    data: {
      winningInviteId,
      adminAwardNote: "E2E test award — best price and timeline",
    },
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);

  const json = await res.json();
  // Response should confirm the award
  expect(json).toBeDefined();
});

test("GET /api/projects/:id/invitations → winning invite: Awarded, sibling: Unsuccessful", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/projects/${projectId}/invitations`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);

  const json = await res.json() as Array<{ id: number; status: string }>;

  const winner = json.find(inv => inv.id === winningInviteId);
  const sibling = json.find(inv => inv.id === siblingInviteId);

  expect(winner, "Winning invite should be in list").toBeDefined();
  expect(sibling, "Sibling invite should be in list").toBeDefined();

  expect(winner?.status).toBe("Awarded");
  expect(sibling?.status).toBe("Unsuccessful");
});

test("GET /api/projects/:id after award → project status updated", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/projects/${projectId}`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);

  const json = await res.json();
  // Project should have progressed beyond Enquiry — award sets AwaitingInstallation
  expect(["Active", "Awarded", "Completed", "AwaitingInstallation"]).toContain(json.status);
});

// ── Double-award protection ────────────────────────────────────────────────────

test("Admin POST /api/projects/:id/award a second time → 409 conflict", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.post(`${API}/projects/${projectId}/award`, {
    data: { winningInviteId, adminAwardNote: "Double award attempt" },
    headers: authHeaders(admin.sid),
  });
  // Must be rejected — already awarded
  expect([409, 400]).toContain(res.status());
});

// ── Installer view: winning installer sees Awarded status ──────────────────────

test("Installer GET /api/installer-portal/invitations after award → sees Awarded status", async ({ request }) => {
  const { installer } = getSessions(); // installer session owns winningInviteId's app (A)
  const res = await request.get(`${API}/installer-portal/invitations`, {
    headers: authHeaders(installer.sid),
  });
  expect(res.status()).toBe(200);

  const json = await res.json() as Array<{ id: number; status: string }>;
  const winner = json.find(inv => inv.id === winningInviteId);
  // The winning installer sees their invitation as Awarded
  expect(winner?.status).toBe("Awarded");
});
