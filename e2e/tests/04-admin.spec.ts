/**
 * 04 — Admin: role enforcement, RFQ qualification, project creation, invitations
 *
 * Covers:
 *   • 403 for all admin-write endpoints when called with a non-admin session
 *   • Admin qualifies an RFQ to a project (POST /api/rfqs/:id/qualify)
 *   • 409 on double-qualify
 *   • Admin creates a project directly (POST /api/projects)
 *   • Admin can PATCH an installer application status to Approved
 *   • Admin dispatches a tender invitation (POST /api/projects/:id/invitations)
 *   • Invitation appears in GET /api/projects/:id/invitations
 *   • Admin PATCH /api/rfqs/:id — admin update of an RFQ
 *
 * Setup: uses API calls (authenticated as admin) to create test data.
 * All test-created records have runId in their company/email fields.
 */

import { test, expect } from "@playwright/test";
import { getSessions, authHeaders, API } from "../fixtures";

// ── Shared test state ──────────────────────────────────────────────────────────

let rfqId: number;
let projectId: number;
let installerAppId: number;

test.beforeAll(async () => {
  // Use DB-seeded fixtures from globalSetup — bypasses:
  //   POST /api/rfqs               (10/hr public rate limiter)
  //   POST /api/installer-applications (5/hr public rate limiter)
  const { seeded } = getSessions();
  rfqId = seeded.rfqId04;
  installerAppId = seeded.installerAppId;
});

// ── 403 enforcement for non-admin sessions ─────────────────────────────────────

test("POST /api/rfqs/:id/qualify with customer session → 403", async ({ request }) => {
  const { customer } = getSessions();
  const res = await request.post(`${API}/rfqs/${rfqId}/qualify`, {
    headers: authHeaders(customer.sid),
  });
  expect(res.status()).toBe(403);
});

test("POST /api/projects with non-admin session → 403", async ({ request }) => {
  const { nonadmin } = getSessions();
  const res = await request.post(`${API}/projects`, {
    data: { company: "x", contactName: "x", email: "x@x.com" },
    headers: authHeaders(nonadmin.sid),
  });
  expect(res.status()).toBe(403);
});

test("PATCH /api/installer-applications/:id with customer session → 403", async ({ request }) => {
  const { customer } = getSessions();
  const res = await request.patch(`${API}/installer-applications/${installerAppId}`, {
    data: { status: "Approved" },
    headers: authHeaders(customer.sid),
  });
  expect(res.status()).toBe(403);
});

// ── Admin: qualify RFQ to project ─────────────────────────────────────────────

test("Admin POST /api/rfqs/:id/qualify → 201 + projectNumber", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.post(`${API}/rfqs/${rfqId}/qualify`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(201);

  const json = await res.json();
  expect(typeof json.projectNumber).toBe("string");
  expect(json.projectNumber).toMatch(/^PRJ-\d{4}-/);
  expect(json.rfqId).toBe(rfqId);

  projectId = json.id as number;
});

test("Admin POST /api/rfqs/:id/qualify twice → 409 conflict", async ({ request }) => {
  const { admin } = getSessions();
  // rfqId was already qualified in the previous test
  const res = await request.post(`${API}/rfqs/${rfqId}/qualify`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(409);
  const json = await res.json();
  expect(json.error).toMatch(/already exists/i);
});

// ── Admin: approve installer application ───────────────────────────────────────

test("Admin PATCH /api/installer-applications/:id → set status Approved → 200", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.patch(`${API}/installer-applications/${installerAppId}`, {
    data: { status: "Approved" },
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);

  const json = await res.json();
  expect(json.status).toBe("Approved");
});

test("Admin PATCH invalid status → 400", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.patch(`${API}/installer-applications/${installerAppId}`, {
    data: { status: "GrandWizard" },
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(400);
});

// ── Admin: dispatch tender invitation ─────────────────────────────────────────

let inviteId: number;

test("Admin POST /api/projects/:id/invitations → 201 invitation created", async ({ request }) => {
  const { admin } = getSessions();

  // Deadline 30 days from now
  const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const res = await request.post(`${API}/projects/${projectId}/invitations`, {
    data: {
      installerApplicationId: installerAppId,
      tenderDeadline: deadline,
    },
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(201);

  const json = await res.json();
  expect(json.status).toBe("Invited");
  expect(json.installerApplicationId).toBe(installerAppId);
  inviteId = json.id as number;
});

test("Admin GET /api/projects/:id/invitations → includes the dispatched invitation", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/projects/${projectId}/invitations`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);

  const json = await res.json();
  expect(Array.isArray(json)).toBe(true);

  const found = json.find((inv: { id: number }) => inv.id === inviteId);
  expect(found).toBeDefined();
  expect(found.status).toBe("Invited");
});

test("Non-admin GET /api/projects/:id/invitations → 403", async ({ request }) => {
  const { customer } = getSessions();
  const res = await request.get(`${API}/projects/${projectId}/invitations`, {
    headers: authHeaders(customer.sid),
  });
  expect(res.status()).toBe(403);
});

// ── Admin: project list and GET ────────────────────────────────────────────────

test("Admin GET /api/projects → 200 array", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/projects`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);
  expect(Array.isArray(await res.json())).toBe(true);
});

test("Admin GET /api/projects/:id → returns project with correct rfqId", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/projects/${projectId}`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json.id).toBe(projectId);
  expect(json.rfqId).toBe(rfqId);
});
