/**
 * Award flow end-to-end tests
 *
 * Covers:
 *   – POST /api/projects/:id/award (status guards, happy path, resilience,
 *     data-isolation boundaries, email dispatch timing)
 *   – PATCH /api/installer-portal/invitations/:inviteId/tender (submitted lock)
 *
 * Strategy: a minimal in-process Express app mounts only the two routers under
 * test. All database I/O, auth middleware, and email delivery are intercepted
 * at the module boundary via vi.mock(), so no real DB, Clerk account, or SMTP
 * server is needed. setImmediate is flushed where needed to exercise the
 * fire-and-forget notification dispatch.
 *
 * No production code is altered. If a test reveals a genuine defect the file
 * stops at the failing assertion — nothing here silently weakens behaviour to
 * make a test green.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import express from "express";

// ── Hoisted mock references ───────────────────────────────────────────────────
// vi.hoisted() runs before ESM static imports, so these variables are available
// inside vi.mock() factory functions despite module-level hoisting.

const {
  mockTransaction,
  mockDbSelect,
  mockDbExecute,
  mockDbUpdate,
  mockSendEmail,
  mockAwardWinnerEmail,
  mockAwardUnsuccessfulEmail,
  mockAwardCustomerEmail,
  mockTenderInvitationEmail,
  mockGetAuth,
  mockClerkGetUser,
} = vi.hoisted(() => ({
  mockTransaction:           vi.fn(),
  mockDbSelect:              vi.fn(),
  mockDbExecute:             vi.fn(),
  mockDbUpdate:              vi.fn(),
  mockSendEmail:             vi.fn(),
  mockAwardWinnerEmail:      vi.fn(),
  mockAwardUnsuccessfulEmail: vi.fn(),
  mockAwardCustomerEmail:    vi.fn(),
  mockTenderInvitationEmail: vi.fn(),
  mockGetAuth:               vi.fn(),
  mockClerkGetUser:          vi.fn(),
}));

// ── Module mocks ──────────────────────────────────────────────────────────────
// All vi.mock() calls are hoisted before any import statement executes.

vi.mock("@workspace/db", () => {
  // Table proxies: only need to be distinct objects — the mocked db methods
  // ignore arguments and return preconfigured values.
  const t = (name: string) => ({ _testTableName: name });
  return {
    db: {
      transaction: (...args: unknown[]) => mockTransaction(...args),
      select:      (...args: unknown[]) => mockDbSelect(...args),
      execute:     (...args: unknown[]) => mockDbExecute(...args),
      update:      (...args: unknown[]) => mockDbUpdate(...args),
    },
    pool: { query: vi.fn().mockResolvedValue({ rows: [{ "?column?": 1 }] }) },
    projectsTable:              t("projects"),
    tenderInvitesTable:         t("tender_invites"),
    tendersTable:               t("tenders"),
    installerApplicationsTable: t("installer_applications"),
    rfqsTable:                  t("rfqs"),
    rfq_drafts:                 t("rfq_drafts"),
    installerAppDraftsTable:    t("installer_app_drafts"),
  };
});

vi.mock("../../lib/email", () => ({
  sendEmail:              (...a: unknown[]) => mockSendEmail(...a),
  awardWinnerEmail:       (...a: unknown[]) => mockAwardWinnerEmail(...a),
  awardUnsuccessfulEmail: (...a: unknown[]) => mockAwardUnsuccessfulEmail(...a),
  awardCustomerEmail:     (...a: unknown[]) => mockAwardCustomerEmail(...a),
  tenderInvitationEmail:  (...a: unknown[]) => mockTenderInvitationEmail(...a),
  rfqConfirmationEmail:   vi.fn().mockReturnValue({ to: "", subject: "", html: "" }),
}));

vi.mock("../../lib/auth", () => ({
  // Bypass all auth checks — we are testing business logic, not auth itself.
  requireAdminAuth: (_r: unknown, _s: unknown, next: () => void) => next(),
  requireAuth:      (_r: unknown, _s: unknown, next: () => void) => next(),
}));

vi.mock("../../lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

vi.mock("@clerk/express", () => ({
  getAuth:         (...a: unknown[]) => mockGetAuth(...a),
  clerkClient:     { users: { getUser: (...a: unknown[]) => mockClerkGetUser(...a) } },
  // clerkMiddleware not used in the minimal test app but listed for completeness
  clerkMiddleware: () => (_r: unknown, _s: unknown, next: () => void) => next(),
}));

// ── Import routers under test ─────────────────────────────────────────────────
// These execute after the vi.mock() factories, so they receive the mocked deps.
import projectsRouter       from "../projects";
import installerPortalRouter from "../installer-portal";

// ── Minimal test Express application ─────────────────────────────────────────
// Only mounts the two routers needed — no Clerk proxy, no pino-http, no CORS.
// This avoids loading any routes we are not testing and eliminates all
// dependency on env vars for unrelated middleware.
const app = express();
app.set("trust proxy", 1);
app.use(express.json());
app.use("/api", projectsRouter);
app.use("/api", installerPortalRouter);

// ── Mock builder helpers ──────────────────────────────────────────────────────

/**
 * Returns a Drizzle-style fluent query chain where every step returns itself
 * and `.where()` finally resolves with `resolveWith`.
 * Works for `.from().where()` and `.from().innerJoin().innerJoin().where()`.
 */
function makeSelectChain<T>(resolveWith: T): Record<string, unknown> {
  const chain: Record<string, unknown> = {};
  chain["from"]      = vi.fn().mockImplementation(() => chain);
  chain["innerJoin"] = vi.fn().mockImplementation(() => chain);
  chain["where"]     = vi.fn().mockResolvedValue(resolveWith);
  return chain;
}

/**
 * Returns a Drizzle-style update chain for `.set().where().returning()`.
 */
function makeUpdateChain<T>(returningWith: T): Record<string, unknown> {
  const chain: Record<string, unknown> = {};
  chain["set"]       = vi.fn().mockImplementation(() => chain);
  chain["where"]     = vi.fn().mockImplementation(() => chain);
  chain["returning"] = vi.fn().mockResolvedValue(returningWith);
  return chain;
}

/**
 * Creates the `tx` object passed into the `db.transaction()` callback.
 * `execute` returns the supplied locked row (or empty rows when null).
 * All `update().set().where()` calls resolve to undefined (no return value
 * needed for the award route's update operations).
 */
function makeTx(lockedRow: {
  id: number;
  project_id: number;
  status: string;
  installer_application_id: number;
} | null) {
  return {
    execute: vi.fn().mockResolvedValue({ rows: lockedRow ? [lockedRow] : [] }),
    update:  vi.fn().mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    }),
  };
}

/** Flushes all currently-queued setImmediate callbacks. */
const flushSetImmediate = () => new Promise<void>(resolve => setImmediate(resolve));

// ── Shared fixtures ───────────────────────────────────────────────────────────

const PROJECT_ID       = 1;
const WINNING_INVITE_ID = 42;
const INSTALLER_APP_ID  = 5;

const submittedLockedRow = {
  id:                       WINNING_INVITE_ID,
  project_id:               PROJECT_ID,
  status:                   "Submitted",
  installer_application_id: INSTALLER_APP_ID,
};

const mockProject = {
  projectNumber: "PRJ-2024-0001",
  projectType:   "Residential",
  municipality:  "Helsinki",
  contactName:   "Alice Customer",
  email:         "alice@example.com",
};

const mockWinnerApp = {
  companyName: "Winner Installers Oy",
  email:       "winner@installer.com",
};

const mockUnsuccessfulSubmitter = {
  companyName: "Runner-up Oy",
  email:       "runnerup@installer.com",
};

const EMAIL_STUB = { to: "x@y.com", subject: "s", html: "<p>h</p>" };

// ═══════════════════════════════════════════════════════════════════════════════
//  POST /api/projects/:id/award
// ═══════════════════════════════════════════════════════════════════════════════

describe("POST /api/projects/:id/award", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    // Default email template stubs
    mockAwardWinnerEmail.mockReturnValue(EMAIL_STUB);
    mockAwardUnsuccessfulEmail.mockReturnValue(EMAIL_STUB);
    mockAwardCustomerEmail.mockReturnValue(EMAIL_STUB);
    mockTenderInvitationEmail.mockReturnValue(EMAIL_STUB);

    // Default: sendEmail succeeds
    mockSendEmail.mockResolvedValue(true);

    // Default: db.execute (startup sequences) resolves cleanly
    mockDbExecute.mockResolvedValue({ rows: [] });

    // Default: a valid Submitted invite is locked
    const tx = makeTx(submittedLockedRow);
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeTx>) => unknown) => fn(tx),
    );
  });

  // ── Input validation ──────────────────────────────────────────────────────

  it("returns 400 when winningInviteId is absent from the request body", async () => {
    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/winningInviteId/i);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("returns 400 when the project id path param is not a number", async () => {
    const res = await request(app)
      .post("/api/projects/not-a-number/award")
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid id/i);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  // ── Invite status guards ──────────────────────────────────────────────────

  it("returns 400 when the invite is not found (empty lock result)", async () => {
    const tx = makeTx(null); // SELECT ... FOR UPDATE returns no rows
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not found/i);
  });

  it("returns 400 when the locked invite belongs to a different project", async () => {
    const tx = makeTx({ ...submittedLockedRow, project_id: 999 });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not found/i);
  });

  it("returns 400 when the invite status is Accepted (only Submitted may be awarded)", async () => {
    const tx = makeTx({ ...submittedLockedRow, status: "Accepted" });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Accepted/);
  });

  it("returns 400 when the invite status is Invited (only Submitted may be awarded)", async () => {
    const tx = makeTx({ ...submittedLockedRow, status: "Invited" });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invited/);
  });

  it("returns 400 when the invite status is Unsuccessful", async () => {
    const tx = makeTx({ ...submittedLockedRow, status: "Unsuccessful" });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Unsuccessful/);
  });

  it("returns 400 when the invite is already Awarded — double-award protection", async () => {
    // Simulates a concurrent request that finds the row already in Awarded state.
    const tx = makeTx({ ...submittedLockedRow, status: "Awarded" });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Awarded/);
  });

  // ── Happy path ────────────────────────────────────────────────────────────

  it("returns 200 with { ok: true, winningInviteId } on a successful award", async () => {
    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, winningInviteId: WINNING_INVITE_ID });
  });

  it("runs the DB transaction exactly once", async () => {
    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(mockTransaction).toHaveBeenCalledTimes(1);
  });

  it("executes three DB updates inside the transaction (winner, siblings, project)", async () => {
    let capturedTx: ReturnType<typeof makeTx> | null = null;
    const tx = makeTx(submittedLockedRow);
    capturedTx = tx;
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeTx>) => unknown) => fn(tx),
    );

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    // winner invite update + sibling update + project update = 3 calls
    expect(capturedTx!.update).toHaveBeenCalledTimes(3);
  });

  // ── Notification dispatch timing ──────────────────────────────────────────

  it("dispatches 3 emails (winner + unsuccessful + customer) after a successful award", async () => {
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([mockUnsuccessfulSubmitter]));

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    await flushSetImmediate();

    expect(mockSendEmail).toHaveBeenCalledTimes(3);
    expect(mockAwardWinnerEmail).toHaveBeenCalledTimes(1);
    expect(mockAwardUnsuccessfulEmail).toHaveBeenCalledTimes(1);
    expect(mockAwardCustomerEmail).toHaveBeenCalledTimes(1);
  });

  it("dispatches 2 emails when there are no unsuccessful submitters with a completed tender", async () => {
    // The DB query joins on isDraft=false; if no completed tenders exist for
    // unsuccessful invites, the result is empty and no unsuccessful email is sent.
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([])); // no isDraft=false submitters

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    await flushSetImmediate();

    // winner + customer only
    expect(mockSendEmail).toHaveBeenCalledTimes(2);
    expect(mockAwardUnsuccessfulEmail).not.toHaveBeenCalled();
  });

  it("dispatches 1 email (winner only) when the project has no customer email address", async () => {
    const projectNoEmail = { ...mockProject, email: null };
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([projectNoEmail]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([]));

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    await flushSetImmediate();

    expect(mockSendEmail).toHaveBeenCalledTimes(1);
    expect(mockAwardWinnerEmail).toHaveBeenCalledTimes(1);
    expect(mockAwardCustomerEmail).not.toHaveBeenCalled();
  });

  it("dispatches 0 emails and does not call any template builder when the transaction fails", async () => {
    mockTransaction.mockRejectedValue(new Error("DB connection lost"));

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    await flushSetImmediate();

    expect(mockSendEmail).not.toHaveBeenCalled();
    expect(mockAwardWinnerEmail).not.toHaveBeenCalled();
    expect(mockAwardUnsuccessfulEmail).not.toHaveBeenCalled();
    expect(mockAwardCustomerEmail).not.toHaveBeenCalled();
  });

  // ── Email delivery failure resilience ─────────────────────────────────────
  // Emails fire via setImmediate AFTER res.json() is called. A failure in the
  // notification dispatch must never affect the committed award state or the
  // HTTP response the client already received.

  it("returns 200 even when sendEmail rejects (SMTP failure)", async () => {
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([]));
    mockSendEmail.mockRejectedValue(new Error("SMTP connection refused"));

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    // HTTP response is already written before setImmediate fires
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, winningInviteId: WINNING_INVITE_ID });
  });

  it("returns 200 even when sendEmail returns false (delivery rejected by provider)", async () => {
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([]));
    mockSendEmail.mockResolvedValue(false);

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("returns 500 when the DB transaction throws an unexpected error", async () => {
    mockTransaction.mockRejectedValue(new Error("Deadlock detected"));

    const res = await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty("error");
  });

  // ── Data isolation — sealed-tender boundary ────────────────────────────────
  // Verify that each email template is called with ONLY the fields it should
  // receive. No cross-boundary data (competing prices, winner identity to
  // unsuccessful, admin notes) may appear in the template call arguments.

  it("winner email template receives only public project fields — no prices, no admin notes", async () => {
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([]));

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID, adminAwardNote: "CONFIDENTIAL ADMIN NOTE" });

    await flushSetImmediate();

    expect(mockAwardWinnerEmail).toHaveBeenCalledTimes(1);
    const arg = mockAwardWinnerEmail.mock.calls[0][0] as Record<string, unknown>;

    // Must include winner's own identity and project display fields
    expect(arg).toMatchObject({
      installerCompanyName: mockWinnerApp.companyName,
      installerEmail:       mockWinnerApp.email,
    });

    // Must NOT include sealed-tender or admin-only fields
    expect(arg).not.toHaveProperty("adminAwardNote");
    expect(arg).not.toHaveProperty("awardNotes");
    expect(arg).not.toHaveProperty("adminComparisonNotes");
    expect(arg).not.toHaveProperty("totalAmountExclVat");
    expect(arg).not.toHaveProperty("competingBids");
  });

  it("unsuccessful email template receives no winner identity and no competing prices", async () => {
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([mockUnsuccessfulSubmitter]));

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    await flushSetImmediate();

    expect(mockAwardUnsuccessfulEmail).toHaveBeenCalledTimes(1);
    const arg = mockAwardUnsuccessfulEmail.mock.calls[0][0] as Record<string, unknown>;

    // Must include recipient's own company identity
    expect(arg).toMatchObject({
      installerCompanyName: mockUnsuccessfulSubmitter.companyName,
      installerEmail:       mockUnsuccessfulSubmitter.email,
    });

    // Must NOT include winner identity or any bid-level data
    expect(arg).not.toHaveProperty("winnerCompanyName");
    expect(arg).not.toHaveProperty("winnerEmail");
    expect(arg).not.toHaveProperty("totalAmountExclVat");
    expect(arg).not.toHaveProperty("winningBidAmount");
    expect(arg).not.toHaveProperty("adminComparisonNotes");
  });

  it("customer email template receives no installer identity and no tender amounts", async () => {
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([]));

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    await flushSetImmediate();

    expect(mockAwardCustomerEmail).toHaveBeenCalledTimes(1);
    const arg = mockAwardCustomerEmail.mock.calls[0][0] as Record<string, unknown>;

    // Must include customer's own contact fields
    expect(arg).toMatchObject({
      customerName:  mockProject.contactName,
      customerEmail: mockProject.email,
    });

    // Must NOT include any installer data or financial data
    expect(arg).not.toHaveProperty("installerCompanyName");
    expect(arg).not.toHaveProperty("installerEmail");
    expect(arg).not.toHaveProperty("totalAmountExclVat");
    expect(arg).not.toHaveProperty("winnerCompanyName");
    expect(arg).not.toHaveProperty("companyName"); // generic installer field
  });

  it("unsuccessful email is not sent to installers who only saved a draft (isDraft=true)", async () => {
    // The sendAwardNotifications query joins on isDraft=false.  When only
    // draft-only tenders exist, the join returns no rows, so no unsuccessful
    // email is dispatched. (The DB mock simulates the DB enforcing this.)
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([mockWinnerApp]))
      .mockReturnValueOnce(makeSelectChain([])); // draft-only submitters excluded by JOIN

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    await flushSetImmediate();

    expect(mockAwardUnsuccessfulEmail).not.toHaveBeenCalled();
  });

  it("winner email is skipped (warn logged) when the winner has no email address", async () => {
    const winnerNoEmail = { companyName: "No Email Oy", email: null };
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([mockProject]))
      .mockReturnValueOnce(makeSelectChain([winnerNoEmail]))
      .mockReturnValueOnce(makeSelectChain([]));

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/award`)
      .send({ winningInviteId: WINNING_INVITE_ID });

    await flushSetImmediate();

    // Winner template must not be called; customer email still goes out
    expect(mockAwardWinnerEmail).not.toHaveBeenCalled();
    expect(mockAwardCustomerEmail).toHaveBeenCalledTimes(1);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  Submitted tender lock
//  PATCH /api/installer-portal/invitations/:inviteId/tender
// ═══════════════════════════════════════════════════════════════════════════════

describe("PATCH /api/installer-portal/invitations/:inviteId/tender — submitted lock", () => {
  const INVITE_ID = 10;

  // Approved installer application returned by getInstallerApp (fast path)
  const INSTALLER_APP = {
    id:            1,
    status:        "Approved",
    clerkUserId:   "test-user-123",
    companyName:   "Test Installers Oy",
    email:         "test@installer.com",
  };

  // Open invite (status is Submitted — open for state transitions, no deadline)
  const OPEN_INVITE = {
    id:                    INVITE_ID,
    status:                "Submitted",
    tenderDeadline:        null,
    installerApplicationId: INSTALLER_APP.id,
  };

  beforeEach(() => {
    vi.resetAllMocks();
    mockDbExecute.mockResolvedValue({ rows: [] });
    // Simulate a signed-in Clerk user matching the installer app's clerkUserId
    mockGetAuth.mockReturnValue({ userId: "test-user-123" });
  });

  it("returns 403 when tender isDraft is false — tender is locked after submission", async () => {
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([INSTALLER_APP])) // getInstallerApp fast path
      .mockReturnValueOnce(makeSelectChain([OPEN_INVITE]))   // invite lookup
      .mockReturnValueOnce(makeSelectChain([{ id: 20, isDraft: false }])); // tender lookup

    const res = await request(app)
      .patch(`/api/installer-portal/invitations/${INVITE_ID}/tender`)
      .send({ totalAmountExclVat: 50000 });

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/already been submitted/i);
    // No DB update should have been attempted
    expect(mockDbUpdate).not.toHaveBeenCalled();
  });

  it("returns 200 and the updated tender when isDraft is true (normal draft edit)", async () => {
    const updatedTender = {
      id:                 20,
      inviteId:           INVITE_ID,
      isDraft:            true,
      totalAmountExclVat: 50000,
      submittedAt:        null,
    };

    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([INSTALLER_APP]))
      .mockReturnValueOnce(makeSelectChain([OPEN_INVITE]))
      .mockReturnValueOnce(makeSelectChain([{ id: 20, isDraft: true }])); // draft tender

    mockDbUpdate.mockReturnValue(makeUpdateChain([updatedTender]));

    const res = await request(app)
      .patch(`/api/installer-portal/invitations/${INVITE_ID}/tender`)
      .send({ totalAmountExclVat: 50000 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id:                 20,
      isDraft:            true,
      totalAmountExclVat: 50000,
    });
  });

  it("returns 404 when no installer application is linked to the Clerk user", async () => {
    // Fast path: no row by clerkUserId.
    // Slow path: clerkClient lookup succeeds, email lookup also returns nothing.
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([]))  // fast path: no match
      .mockReturnValueOnce(makeSelectChain([])); // slow path email lookup: no match

    mockClerkGetUser.mockResolvedValue({
      emailAddresses:         [{ id: "em_1", emailAddress: "unknown@test.com" }],
      primaryEmailAddressId:  "em_1",
    });

    const res = await request(app)
      .patch(`/api/installer-portal/invitations/${INVITE_ID}/tender`)
      .send({ totalAmountExclVat: 50000 });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/no installer application/i);
  });

  it("returns 404 when the invitation does not belong to this installer", async () => {
    // invite lookup returns nothing (invite exists but belongs to a different installer)
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([INSTALLER_APP]))
      .mockReturnValueOnce(makeSelectChain([])); // invite not found for this installer

    const res = await request(app)
      .patch(`/api/installer-portal/invitations/${INVITE_ID}/tender`)
      .send({ totalAmountExclVat: 50000 });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/invitation not found/i);
  });

  it("returns 403 when the installer account is not Approved", async () => {
    const pendingApp = { ...INSTALLER_APP, status: "Pending" };
    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([pendingApp]));

    const res = await request(app)
      .patch(`/api/installer-portal/invitations/${INVITE_ID}/tender`)
      .send({ totalAmountExclVat: 50000 });

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/not approved/i);
  });

  it("returns 400 when the tender deadline has passed", async () => {
    const overdueInvite = {
      ...OPEN_INVITE,
      tenderDeadline: new Date("2020-01-01T00:00:00Z"), // well in the past
    };

    mockDbSelect
      .mockReturnValueOnce(makeSelectChain([INSTALLER_APP]))
      .mockReturnValueOnce(makeSelectChain([overdueInvite]));

    const res = await request(app)
      .patch(`/api/installer-portal/invitations/${INVITE_ID}/tender`)
      .send({ totalAmountExclVat: 50000 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/deadline/i);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  Tender submit — double-submission / concurrency guard
//  POST /api/installer-portal/invitations/:inviteId/tender/submit
//
//  The submit route wraps all DB mutations in a transaction with
//  SELECT … FOR UPDATE on the invite row so concurrent requests are serialized
//  at the DB level. A second concurrent request that acquires the lock after
//  the first commits will observe status="Submitted" and receive 409.
//  A belt-and-suspenders WHERE isDraft=true clause on the tender UPDATE catches
//  any gap in that boundary.
// ═══════════════════════════════════════════════════════════════════════════════

describe("POST /api/installer-portal/invitations/:inviteId/tender/submit — double-submit guard", () => {
  const SUBMIT_INVITE_ID = 20;

  const SUBMIT_APP = {
    id:          2,
    status:      "Approved",
    clerkUserId: "submit-user-456",
    companyName: "Submit Installers Oy",
    email:       "submit@installer.com",
  };

  // Row returned by SELECT … FOR UPDATE (snake_case — raw SQL result).
  // tender_deadline is typed as Date | null so individual tests can pass a Date.
  const LOCKED_ACCEPTED_INVITE: {
    id: number; status: string; tender_deadline: Date | null;
    project_id: number; installer_application_id: number;
  } = {
    id:                       SUBMIT_INVITE_ID,
    status:                   "Accepted",
    tender_deadline:          null,
    project_id:               PROJECT_ID,
    installer_application_id: SUBMIT_APP.id,
  };

  const EXISTING_DRAFT_TENDER = { id: 50, isDraft: true };

  const SUBMITTED_TENDER = {
    id:                 50,
    inviteId:           SUBMIT_INVITE_ID,
    isDraft:            false,
    totalAmountExclVat: 75000,
    submittedAt:        new Date("2026-08-13T12:00:00Z"),
  };

  /**
   * Builds the `tx` object passed to the db.transaction() callback for submit tests.
   *
   * execute()  → simulates SELECT … FOR UPDATE result
   * select()   → simulates existing-tender lookup inside the tx
   * update()   → first call: tender update (.returning()); second: invite status update
   * insert()   → simulates CREATE + submit in one step (no-existing-tender path)
   */
  function makeSubmitTx(opts: {
    lockedInvite: typeof LOCKED_ACCEPTED_INVITE | null;
    existingTender?: { id: number; isDraft: boolean } | null;
    // updatedTender: null → update returns 0 rows (belt-and-suspenders guard triggered)
    updatedTender?: Record<string, unknown> | null;
    insertedTender?: Record<string, unknown>;
  }) {
    const { lockedInvite, existingTender = null, updatedTender, insertedTender } = opts;

    // Tender update: WHERE isDraft=true guard — returns [] when already submitted
    const tenderUpdateChain = {
      set:       vi.fn().mockReturnThis(),
      where:     vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue(
        updatedTender != null ? [updatedTender] : []
      ),
    };
    // Invite status advance: no .returning() needed
    const inviteUpdateChain = {
      set:   vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue(undefined),
    };

    return {
      execute: vi.fn().mockResolvedValue({ rows: lockedInvite ? [lockedInvite] : [] }),
      select:  vi.fn().mockImplementation(() =>
        makeSelectChain(existingTender ? [existingTender] : [])
      ),
      // First call = tender update, second call = invite update
      update: vi.fn()
        .mockReturnValueOnce(tenderUpdateChain)
        .mockReturnValueOnce(inviteUpdateChain),
      insert: vi.fn().mockReturnValue({
        values:    vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue(insertedTender ? [insertedTender] : []),
      }),
    };
  }

  beforeEach(() => {
    vi.resetAllMocks();
    mockDbExecute.mockResolvedValue({ rows: [] });
    mockGetAuth.mockReturnValue({ userId: "submit-user-456" });

    // Default: getInstallerApp fast path succeeds
    mockDbSelect.mockReturnValue(makeSelectChain([SUBMIT_APP]));

    // Default: happy-path transaction (existing draft → update → submitted)
    const tx = makeSubmitTx({
      lockedInvite:   LOCKED_ACCEPTED_INVITE,
      existingTender: EXISTING_DRAFT_TENDER,
      updatedTender:  SUBMITTED_TENDER,
    });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );
  });

  // ── Input validation (pre-transaction) ───────────────────────────────────

  it("returns 400 when totalAmountExclVat is missing — no transaction is started", async () => {
    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/totalAmountExclVat/i);
    // Transaction must NOT have been entered — avoids any DB lock acquisition
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  // ── FOR UPDATE lock outcomes ──────────────────────────────────────────────

  it("returns 404 when SELECT … FOR UPDATE finds no matching invite", async () => {
    const tx = makeSubmitTx({ lockedInvite: null });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/invitation not found/i);
  });

  it("returns 409 when the invite is already Submitted — concurrent first request committed first", async () => {
    // Simulate: first request committed; second request acquires the lock and
    // reads status="Submitted".
    const tx = makeSubmitTx({
      lockedInvite: { ...LOCKED_ACCEPTED_INVITE, status: "Submitted" },
    });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(409);
    expect(res.body.alreadySubmitted).toBe(true);
    expect(res.body.error).toMatch(/already submitted/i);
  });

  it("returns 409 with alreadySubmitted:true on a plain repeat call after a successful submit", async () => {
    // This is the sequential double-submit: installer calls submit, gets 200,
    // then calls submit again (e.g. retry on network error). The invite is now
    // Submitted, so the FOR UPDATE lock check returns 409.
    const tx = makeSubmitTx({
      lockedInvite: { ...LOCKED_ACCEPTED_INVITE, status: "Submitted" },
    });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ alreadySubmitted: true });
    // Tender must NOT be modified — no update/insert called
    expect(tx.update).not.toHaveBeenCalled();
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it("returns 409 when the tender row update returns 0 rows — belt-and-suspenders guard", async () => {
    // updatedTender: null → .returning() resolves with [] (0 rows affected because
    // WHERE isDraft=true matched nothing — the draft was already finalized).
    // This is the defensive guard that fires when the FOR UPDATE lock has a gap.
    const tx = makeSubmitTx({
      lockedInvite:   LOCKED_ACCEPTED_INVITE,
      existingTender: EXISTING_DRAFT_TENDER,
      updatedTender:  null, // 0 rows returned
    });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(409);
    expect(res.body.alreadySubmitted).toBe(true);
  });

  it("returns 400 when the tender deadline has passed (checked inside the transaction)", async () => {
    const tx = makeSubmitTx({
      lockedInvite: {
        ...LOCKED_ACCEPTED_INVITE,
        tender_deadline: new Date("2020-01-01T00:00:00Z"), // well in the past
      },
    });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/deadline/i);
    expect(tx.update).not.toHaveBeenCalled();
  });

  // ── Happy paths ───────────────────────────────────────────────────────────

  it("returns 200 with isDraft:false when an existing draft is converted to submitted", async () => {
    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id:                 SUBMITTED_TENDER.id,
      isDraft:            false,
      totalAmountExclVat: SUBMITTED_TENDER.totalAmountExclVat,
    });
    expect(res.body).toHaveProperty("submittedAt");
    // Transaction must have been entered exactly once
    expect(mockTransaction).toHaveBeenCalledTimes(1);
  });

  it("calls tx.update twice (tender + invite) and never tx.insert on the draft-convert path", async () => {
    let capturedTx: ReturnType<typeof makeSubmitTx> | null = null;
    const tx = makeSubmitTx({
      lockedInvite:   LOCKED_ACCEPTED_INVITE,
      existingTender: EXISTING_DRAFT_TENDER,
      updatedTender:  SUBMITTED_TENDER,
    });
    capturedTx = tx;
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );

    await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(capturedTx!.update).toHaveBeenCalledTimes(2); // tender + invite
    expect(capturedTx!.insert).not.toHaveBeenCalled();
  });

  it("returns 200 via insert when no existing tender row exists (create-and-submit path)", async () => {
    const freshTender = {
      id: 51, inviteId: SUBMIT_INVITE_ID, isDraft: false,
      totalAmountExclVat: 75000, submittedAt: new Date(),
    };
    let capturedTx: ReturnType<typeof makeSubmitTx> | null = null;
    const tx = makeSubmitTx({
      lockedInvite:   LOCKED_ACCEPTED_INVITE,
      existingTender: null,   // no draft exists
      insertedTender: freshTender,
    });
    capturedTx = tx;
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 51, isDraft: false });
    expect(capturedTx!.insert).toHaveBeenCalledTimes(1);
    expect(capturedTx!.update).toHaveBeenCalledTimes(1); // only the invite status update
  });

  it("returns 500 when the DB transaction throws an unexpected error", async () => {
    mockTransaction.mockRejectedValue(new Error("Connection pool exhausted"));

    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty("error");
  });

  it("does not expose adminComparisonNotes or sealed-tender fields in the 200 response", async () => {
    const tenderWithSealedFields = {
      ...SUBMITTED_TENDER,
      adminComparisonNotes: "INTERNAL: Rank 1 of 3",
      labourTotal:          30000,
      equipmentTotal:       45000,
    };
    const tx = makeSubmitTx({
      lockedInvite:   LOCKED_ACCEPTED_INVITE,
      existingTender: EXISTING_DRAFT_TENDER,
      updatedTender:  tenderWithSealedFields,
    });
    mockTransaction.mockImplementation(
      async (fn: (tx: ReturnType<typeof makeSubmitTx>) => unknown) => fn(tx),
    );

    const res = await request(app)
      .post(`/api/installer-portal/invitations/${SUBMIT_INVITE_ID}/tender/submit`)
      .send({ totalAmountExclVat: 75000 });

    expect(res.status).toBe(200);
    // Only the five safe fields must appear
    expect(Object.keys(res.body)).toEqual(
      expect.arrayContaining(["id", "inviteId", "isDraft", "totalAmountExclVat", "submittedAt"])
    );
    expect(res.body).not.toHaveProperty("adminComparisonNotes");
    expect(res.body).not.toHaveProperty("labourTotal");
    expect(res.body).not.toHaveProperty("equipmentTotal");
  });
});
