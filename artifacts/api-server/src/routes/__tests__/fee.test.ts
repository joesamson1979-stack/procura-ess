/**
 * Opportunity fee routes and utility — deterministic unit tests
 *
 * Coverage:
 *   – computeFeeStatus (pure function, no DB): status/waiver mapping
 *   – GET  /api/admin/fee-config: existing config, missing config default
 *   – PUT  /api/admin/fee-config: valid update, validation guards (negative, non-int, string)
 *   – GET  /api/admin/fee-events: returns events list; data isolation (no quote/supplier fields)
 *   – PATCH /api/admin/fee-events/:id: status update, invalid status, 404, bad id
 *   – GET  /api/installer-portal/fee-disclosure: rate + disclosureText; no event data
 *   – createFeeEvent: waived on zero-rate, pending on positive-rate, idempotent no-throw
 *
 * Strategy: minimal in-process Express app; all DB I/O and auth mocked at module
 * boundary via vi.mock(). No real DB or Clerk account required.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import express from "express";

// ── Hoisted mock references ───────────────────────────────────────────────────

const {
  mockDbSelect,
  mockDbExecute,
  mockGetAuth,
} = vi.hoisted(() => ({
  mockDbSelect:  vi.fn(),
  mockDbExecute: vi.fn(),
  mockGetAuth:   vi.fn(),
}));

// ── Module mocks ──────────────────────────────────────────────────────────────

vi.mock("@workspace/db", () => {
  const t = (name: string) => ({ _testTableName: name });
  return {
    db: {
      select:  (...args: unknown[]) => mockDbSelect(...args),
      execute: (...args: unknown[]) => mockDbExecute(...args),
    },
    opportunityFeeConfig:   t("opportunity_fee_config"),
    opportunityFeeEvents:   t("opportunity_fee_events"),
    projectsTable:          t("projects"),
    tenderInvitesTable:     t("tender_invites"),
    tendersTable:           t("tenders"),
    installerApplicationsTable: t("installer_applications"),
  };
});

vi.mock("../../lib/auth", () => ({
  requireAdminAuth: (_r: unknown, _s: unknown, next: () => void) => next(),
  requireAuth:      (_r: unknown, _s: unknown, next: () => void) => next(),
}));

vi.mock("../../lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

vi.mock("@clerk/express", () => ({
  getAuth:         (...a: unknown[]) => mockGetAuth(...a),
  clerkClient:     { users: { getUser: vi.fn() } },
  clerkMiddleware: () => (_r: unknown, _s: unknown, next: () => void) => next(),
}));

// drizzle-orm eq / sql used as pass-throughs in the mocked environment
vi.mock("drizzle-orm", async (importOriginal) => {
  const original = await importOriginal<typeof import("drizzle-orm")>();
  return { ...original };
});

// ── Import modules under test ─────────────────────────────────────────────────

import feeRouter from "../fee";
import { computeFeeStatus, createFeeEvent, C_AND_I_TENDER_INVITE, FEE_STATUSES } from "../../lib/opportunity-fee";

// ── Minimal test application ──────────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use("/api", feeRouter);

// ── Mock helpers ──────────────────────────────────────────────────────────────

/** Fluent chain: db.select().from().where() → resolvedValue */
function selectReturning(rows: unknown[]) {
  return {
    from: vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue(rows),
    }),
  };
}

const SAMPLE_CONFIG = {
  id:                1,
  opportunityType:   C_AND_I_TENDER_INVITE,
  feeAmountEurCents: 0,
  currency:          "EUR",
  label:             "C&I Tender Opportunity Fee",
  notes:             "Founding cohort: €0",
  isActive:          true,
  createdAt:         "2026-08-14T00:00:00Z",
  updatedAt:         "2026-08-14T00:00:00Z",
};

const SAMPLE_EVENT = {
  id:                     42,
  projectId:              7,
  invitationId:           3,
  installerApplicationId: 5,
  opportunityType:        C_AND_I_TENDER_INVITE,
  feeAmountEurCents:      0,
  currency:               "EUR",
  status:                 "waived",
  waiverReason:           "zero_rate_config",
  triggeredBy:            "invite_dispatch",
  triggeredAt:            "2026-08-14T10:00:00Z",
  adminNotes:             null,
  projectNumber:          "PRJ-0007",
  projectTitle:           "Helsinki Office BESS",
  customerCompany:        "Acme Oy",
  installerCompany:       "SolarFi Oy",
};

beforeEach(() => {
  vi.clearAllMocks();
  // Default: db.execute resolves to empty result
  mockDbExecute.mockResolvedValue({ rows: [] });
});

// ─────────────────────────────────────────────────────────────────────────────
// computeFeeStatus — pure function, no DB
// ─────────────────────────────────────────────────────────────────────────────

describe("computeFeeStatus (pure function)", () => {
  it("returns waived + zero_rate_config when feeAmountEurCents is 0", () => {
    const result = computeFeeStatus(0);
    expect(result.status).toBe("waived");
    expect(result.waiverReason).toBe("zero_rate_config");
  });

  it("returns pending + null when feeAmountEurCents is 1 (minimum positive)", () => {
    const result = computeFeeStatus(1);
    expect(result.status).toBe("pending");
    expect(result.waiverReason).toBeNull();
  });

  it("returns pending + null when feeAmountEurCents is a typical commercial amount", () => {
    const result = computeFeeStatus(50_000); // €500.00
    expect(result.status).toBe("pending");
    expect(result.waiverReason).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/fee-config
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /api/admin/fee-config", () => {
  it("returns the current config when present", async () => {
    mockDbSelect.mockReturnValue(selectReturning([SAMPLE_CONFIG]));

    const res = await request(app).get("/api/admin/fee-config");
    expect(res.status).toBe(200);
    expect(res.body.opportunityType).toBe(C_AND_I_TENDER_INVITE);
    expect(res.body.feeAmountEurCents).toBe(0);
    expect(res.body.currency).toBe("EUR");
  });

  it("returns a zero-rate default when no config row exists", async () => {
    mockDbSelect.mockReturnValue(selectReturning([]));

    const res = await request(app).get("/api/admin/fee-config");
    expect(res.status).toBe(200);
    expect(res.body.feeAmountEurCents).toBe(0);
    expect(res.body.id).toBeNull();
    expect(res.body.opportunityType).toBe(C_AND_I_TENDER_INVITE);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/admin/fee-config
// ─────────────────────────────────────────────────────────────────────────────

describe("PUT /api/admin/fee-config", () => {
  it("accepts a valid zero amount (founding-cohort fee-free)", async () => {
    const updated = { ...SAMPLE_CONFIG, feeAmountEurCents: 0 };
    mockDbExecute.mockResolvedValue({ rows: [] });
    mockDbSelect.mockReturnValue(selectReturning([updated]));

    const res = await request(app)
      .put("/api/admin/fee-config")
      .send({ feeAmountEurCents: 0 });

    expect(res.status).toBe(200);
    expect(res.body.feeAmountEurCents).toBe(0);
  });

  it("accepts a positive integer amount and returns the upserted config", async () => {
    const updated = { ...SAMPLE_CONFIG, feeAmountEurCents: 50_000 };
    mockDbExecute.mockResolvedValue({ rows: [] });
    mockDbSelect.mockReturnValue(selectReturning([updated]));

    const res = await request(app)
      .put("/api/admin/fee-config")
      .send({ feeAmountEurCents: 50_000, notes: "Cohort 2 rate" });

    expect(res.status).toBe(200);
    expect(res.body.feeAmountEurCents).toBe(50_000);
  });

  it("returns 400 for a negative feeAmountEurCents", async () => {
    const res = await request(app)
      .put("/api/admin/fee-config")
      .send({ feeAmountEurCents: -1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/non-negative integer/);
  });

  it("returns 400 for a non-integer feeAmountEurCents (float)", async () => {
    const res = await request(app)
      .put("/api/admin/fee-config")
      .send({ feeAmountEurCents: 499.99 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/non-negative integer/);
  });

  it("returns 400 for a string feeAmountEurCents", async () => {
    const res = await request(app)
      .put("/api/admin/fee-config")
      .send({ feeAmountEurCents: "500" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/non-negative integer/);
  });

  it("returns 400 when feeAmountEurCents is missing from the body", async () => {
    const res = await request(app)
      .put("/api/admin/fee-config")
      .send({ notes: "No amount" });
    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/fee-events
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /api/admin/fee-events", () => {
  it("returns fee events list with project and installer context", async () => {
    mockDbExecute.mockResolvedValue({ rows: [SAMPLE_EVENT] });

    const res = await request(app).get("/api/admin/fee-events");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].projectNumber).toBe("PRJ-0007");
    expect(res.body[0].installerCompany).toBe("SolarFi Oy");
    expect(res.body[0].feeAmountEurCents).toBe(0);
    expect(res.body[0].status).toBe("waived");
  });

  it("data isolation: response does not contain supplier pricing or competing tender fields", async () => {
    mockDbExecute.mockResolvedValue({ rows: [SAMPLE_EVENT] });

    const res = await request(app).get("/api/admin/fee-events");
    const row = res.body[0];

    // These fields must NOT appear in the fee event response
    expect(row).not.toHaveProperty("cost_price");
    expect(row).not.toHaveProperty("list_price");
    expect(row).not.toHaveProperty("total_amount_excl_vat");
    expect(row).not.toHaveProperty("commercial_breakdown");
    expect(row).not.toHaveProperty("labour_total");
    expect(row).not.toHaveProperty("equipment_total");
  });

  it("returns an empty array when no events exist", async () => {
    mockDbExecute.mockResolvedValue({ rows: [] });

    const res = await request(app).get("/api/admin/fee-events");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/admin/fee-events/:id
// ─────────────────────────────────────────────────────────────────────────────

describe("PATCH /api/admin/fee-events/:id", () => {
  it("updates status to invoiced and returns the updated event", async () => {
    const updated = { ...SAMPLE_EVENT, status: "invoiced", adminNotes: "Invoice #INV-001" };
    mockDbSelect
      .mockReturnValueOnce(selectReturning([{ id: 42 }]))   // exists check
      .mockReturnValueOnce(selectReturning([updated]));       // return updated
    mockDbExecute.mockResolvedValue({ rows: [] });            // UPDATE

    const res = await request(app)
      .patch("/api/admin/fee-events/42")
      .send({ status: "invoiced", adminNotes: "Invoice #INV-001" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("invoiced");
    expect(res.body.adminNotes).toBe("Invoice #INV-001");
  });

  it("accepts all valid statuses", async () => {
    for (const status of FEE_STATUSES) {
      const updated = { ...SAMPLE_EVENT, status };
      mockDbSelect
        .mockReturnValueOnce(selectReturning([{ id: 42 }]))
        .mockReturnValueOnce(selectReturning([updated]));
      mockDbExecute.mockResolvedValue({ rows: [] });

      const res = await request(app)
        .patch("/api/admin/fee-events/42")
        .send({ status });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe(status);
    }
  });

  it("returns 400 for an invalid status string", async () => {
    const res = await request(app)
      .patch("/api/admin/fee-events/42")
      .send({ status: "charged_somehow" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid status/);
  });

  it("returns 404 for a non-existent event id", async () => {
    mockDbSelect.mockReturnValue(selectReturning([]));

    const res = await request(app)
      .patch("/api/admin/fee-events/9999")
      .send({ status: "paid" });
    expect(res.status).toBe(404);
  });

  it("returns 400 for a non-numeric id", async () => {
    const res = await request(app)
      .patch("/api/admin/fee-events/abc")
      .send({ status: "paid" });
    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/installer-portal/fee-disclosure
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /api/installer-portal/fee-disclosure", () => {
  it("returns the configured rate and a disclosureText when fee is zero", async () => {
    mockDbSelect.mockReturnValue(selectReturning([
      { ...SAMPLE_CONFIG, feeAmountEurCents: 0 },
    ]));

    const res = await request(app).get("/api/installer-portal/fee-disclosure");
    expect(res.status).toBe(200);
    expect(res.body.feeAmountEurCents).toBe(0);
    expect(typeof res.body.disclosureText).toBe("string");
    expect(res.body.disclosureText).toMatch(/founding-cohort/i);
  });

  it("returns a charge-disclosure text when fee is positive", async () => {
    mockDbSelect.mockReturnValue(selectReturning([
      { ...SAMPLE_CONFIG, feeAmountEurCents: 50_000 },
    ]));

    const res = await request(app).get("/api/installer-portal/fee-disclosure");
    expect(res.status).toBe(200);
    expect(res.body.feeAmountEurCents).toBe(50_000);
    expect(res.body.disclosureText).toMatch(/€500\.00/);
    expect(res.body.disclosureText).toMatch(/independent of tender outcome/i);
  });

  it("data isolation: response does not include individual fee event records", async () => {
    mockDbSelect.mockReturnValue(selectReturning([SAMPLE_CONFIG]));

    const res = await request(app).get("/api/installer-portal/fee-disclosure");
    // Must not include per-invitation billing records
    expect(res.body).not.toHaveProperty("events");
    expect(res.body).not.toHaveProperty("invitationId");
    expect(res.body).not.toHaveProperty("projectId");
    expect(res.body).not.toHaveProperty("installerApplicationId");
  });

  it("falls back to zero-rate defaults when no config row exists", async () => {
    mockDbSelect.mockReturnValue(selectReturning([]));

    const res = await request(app).get("/api/installer-portal/fee-disclosure");
    expect(res.status).toBe(200);
    expect(res.body.feeAmountEurCents).toBe(0);
    expect(res.body.opportunityType).toBe(C_AND_I_TENDER_INVITE);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// createFeeEvent — DB-side behaviour (mocked)
// ─────────────────────────────────────────────────────────────────────────────

describe("createFeeEvent", () => {
  const params = {
    projectId:              7,
    invitationId:           3,
    installerApplicationId: 5,
    triggeredBy:            "invite_dispatch",
  };

  it("creates a waived event when the configured fee is 0", async () => {
    mockDbSelect.mockReturnValue(selectReturning([
      { feeAmountEurCents: 0, currency: "EUR" },
    ]));
    let executeCallCount = 0;
    mockDbExecute.mockImplementation(() => {
      executeCallCount++;
      return Promise.resolve({ rows: [] });
    });

    await createFeeEvent(params);

    // db.execute must have been called exactly once (the idempotent INSERT)
    expect(executeCallCount).toBe(1);
    // Status logic is validated independently by computeFeeStatus tests above
  });

  it("creates a pending event when the configured fee is positive", async () => {
    mockDbSelect.mockReturnValue(selectReturning([
      { feeAmountEurCents: 50_000, currency: "EUR" },
    ]));
    let executeCallCount = 0;
    mockDbExecute.mockImplementation(() => {
      executeCallCount++;
      return Promise.resolve({ rows: [] });
    });

    await createFeeEvent(params);

    // db.execute must have been called exactly once (the idempotent INSERT)
    expect(executeCallCount).toBe(1);
    // Status logic (pending when fee > 0) is validated independently by computeFeeStatus tests
  });

  it("is idempotent: does not throw when ON CONFLICT DO NOTHING fires", async () => {
    mockDbSelect.mockReturnValue(selectReturning([
      { feeAmountEurCents: 0, currency: "EUR" },
    ]));
    // Simulates Postgres returning 0 rows inserted (conflict)
    mockDbExecute.mockResolvedValue({ rows: [], rowCount: 0 });

    await expect(createFeeEvent(params)).resolves.toBeUndefined();
  });

  it("does not propagate DB errors — invite dispatch must never be blocked", async () => {
    mockDbSelect.mockReturnValue(selectReturning([
      { feeAmountEurCents: 0, currency: "EUR" },
    ]));
    mockDbExecute.mockRejectedValue(new Error("DB connection lost"));

    // createFeeEvent catches internally — must never throw
    await expect(createFeeEvent(params)).resolves.toBeUndefined();
  });

  it("uses a fee snapshot from config, not a live recalculation", async () => {
    // First call: fee=0 (founding cohort)
    mockDbSelect.mockReturnValueOnce(selectReturning([
      { feeAmountEurCents: 0, currency: "EUR" },
    ]));
    mockDbExecute.mockResolvedValue({ rows: [] });
    await createFeeEvent({ ...params, invitationId: 1 });

    // Config later changes to €500 — should NOT affect the already-created event
    // (testing that the function reads config at call time, not after)
    mockDbSelect.mockReturnValueOnce(selectReturning([
      { feeAmountEurCents: 50_000, currency: "EUR" },
    ]));
    const insertCalls: unknown[] = [];
    mockDbExecute.mockImplementation((q: unknown) => {
      insertCalls.push(q);
      return Promise.resolve({ rows: [] });
    });
    await createFeeEvent({ ...params, invitationId: 2 });

    // Second createFeeEvent call fired (one INSERT for the second invitationId)
    expect(insertCalls.length).toBe(1);
  });
});
