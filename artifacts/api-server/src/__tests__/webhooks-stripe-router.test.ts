/**
 * Stripe webhook router-level integration tests.
 *
 * These tests mount the actual Express router via supertest and generate
 * real Stripe webhook signatures, so they exercise the full HTTP path:
 *   request body → signature verification → handler → DB calls → 200/400/500.
 *
 * DB and Stripe API client are mocked at module level; only the signature
 * verification (stripe.webhooks.constructEvent) uses the real Stripe library
 * so signatures are genuinely verified.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import express, { type Express } from "express";
import request from "supertest";
import Stripe from "stripe";

// ── Stable mock webhook secret ────────────────────────────────────────────────
const TEST_WEBHOOK_SECRET = "whsec_test_integration_secret_1234567890123456789012";

// ── Stripe mock: real constructEvent (needs real signature), mocked API calls ──
const realStripeForSigning = new Stripe("sk_test_placeholder_for_signing_only", {
  apiVersion: "2026-07-29.dahlia" as any,
});

vi.mock("../lib/stripe", () => ({
  getStripeClient: () => realStripeForSigning,
  getWebhookSecret: () => TEST_WEBHOOK_SECRET,
  currentStripeMode: () => "test",
  logStripeMode: vi.fn(),
}));

// ── DB mock ───────────────────────────────────────────────────────────────────
const mockExecute = vi.fn();
const mockSelect   = vi.fn();
const mockUpdate   = vi.fn();
const mockInsert   = vi.fn();

vi.mock("@workspace/db", async () => {
  const chain: any = {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([]),
    // Make chain thenable (await db.select()…)
    then: vi.fn().mockImplementation((resolve: any) => resolve([])),
  };

  // A minimal transaction mock: runs the callback with a tx object whose
  // execute() returns rfq.payment_status='unpaid' for the FOR UPDATE query
  // so reconcileAndMarkPaid credits the payment (not a duplicate).
  const makeTxForPayment = () => ({
    execute: vi.fn().mockImplementation((sqlQuery: any) => {
      const text = typeof sqlQuery === "string" ? sqlQuery : JSON.stringify(sqlQuery);
      // FOR UPDATE on rfqs → return an unlocked, unpaid RFQ row
      if (text.includes("FOR UPDATE") || text.includes("for update")) {
        return Promise.resolve({ rows: [{ id: 42, payment_status: "unpaid" }] });
      }
      // UPDATE stripe_payments / rfqs → acknowledge
      return Promise.resolve({ rows: [] });
    }),
  });

  const db: any = {
    execute: vi.fn().mockResolvedValue({ rows: [] }),
    select: () => chain,
    update: () => chain,
    insert: () => chain,
    transaction: vi.fn().mockImplementation((cb: (tx: any) => Promise<any>) =>
      cb(makeTxForPayment())
    ),
  };

  return {
    db,
    rfqsTable: {},
    stripePayments: {},
    stripeDisputes: {},
    paymentEvidenceEvents: {},
  };
});

// ── appendEvidence mock ───────────────────────────────────────────────────────
const mockAppendEvidence = vi.fn().mockResolvedValue(undefined);
vi.mock("../lib/payment-evidence", () => ({
  appendEvidence: (...args: any[]) => mockAppendEvidence(...args),
}));

// ── Build a minimal test Express app with raw-body middleware ─────────────────
async function buildTestApp(): Promise<Express> {
  const app = express();
  const { default: webhooksRouter } = await import("../routes/webhooks");
  // Mount with raw body — same as production app.ts
  app.use(
    "/api/webhooks/stripe",
    express.raw({ type: "application/json" }),
    webhooksRouter,
  );
  return app;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeSignedPayload(event: object): { body: string; header: string } {
  const body = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000);
  const header = realStripeForSigning.webhooks.generateTestHeaderString({
    payload: body,
    secret: TEST_WEBHOOK_SECRET,
    timestamp,
  });
  return { body, header };
}

function checkoutCompletedEvent(overrides: Partial<Stripe.Checkout.Session> = {}): object {
  return {
    id: "evt_test_checkout_completed_001",
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_session_001",
        object: "checkout.session",
        payment_intent: "pi_test_001",
        payment_status: "paid",
        customer: "cus_test_001",
        amount_total: 29900,
        currency: "eur",
        metadata: {
          rfq_id: "42",
          rfq_number: "RFQ-2026-001",
          replit_user_id: "user_abc",
          product_key: "professional_feasibility_report",
          terms_version: "v1",
        },
        ...overrides,
      },
    },
  };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("Stripe webhook router (integration)", () => {
  let app: Express;
  let dbModule: typeof import("@workspace/db");

  beforeEach(async () => {
    vi.clearAllMocks();
    app = await buildTestApp();
    dbModule = await import("@workspace/db");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── Signature verification ─────────────────────────────────────────────────

  describe("signature verification", () => {
    it("returns 400 when Stripe-Signature header is missing", async () => {
      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .send(JSON.stringify(checkoutCompletedEvent()));

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: expect.stringContaining("signature") });
    });

    it("returns 400 when Stripe-Signature header is forged", async () => {
      const body = JSON.stringify(checkoutCompletedEvent());
      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("Stripe-Signature", "t=1,v1=badfakesignature0000000000000000")
        .send(body);

      expect(res.status).toBe(400);
    });

    it("returns 200 when signature is valid (idempotent duplicate)", async () => {
      // isEventProcessed → already processed → early return
      (dbModule.db.execute as any).mockResolvedValue({ rows: [{ "1": 1 }] });

      const { body, header } = makeSignedPayload(checkoutCompletedEvent());
      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("Stripe-Signature", header)
        .send(body);

      expect(res.status).toBe(200);
    });
  });

  // ── checkout.session.completed ─────────────────────────────────────────────

  describe("checkout.session.completed", () => {
    it("returns 200 and updates payment to paid when payment record exists", async () => {
      // isEventProcessed → not yet processed
      (dbModule.db.execute as any)
        .mockResolvedValueOnce({ rows: [] }) // isEventProcessed check
        .mockResolvedValue({ rows: [] });    // appendEvidence execute

      // db.select() → payment record found
      const mockPayment = {
        id: 1,
        rfqId: 42,
        replitUserId: "user_abc",
        stripeCheckoutSessionId: "cs_test_session_001",
        stripePaymentIntentId: null,
        stripeCustomerId: null,
        rfqNumber: "RFQ-2026-001",
        productKey: "professional_feasibility_report",
        termsVersion: "v1",
        priceEurCents: 24900,
        currency: "EUR",
        vatRatePct: 20,
        updatedAt: new Date(),
      };

      vi.spyOn(dbModule.db, "select").mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([mockPayment]),
      } as any);

      vi.spyOn(dbModule.db, "update").mockReturnValue({
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]),
      } as any);

      const { body, header } = makeSignedPayload(checkoutCompletedEvent());
      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("Stripe-Signature", header)
        .send(body);

      expect(res.status).toBe(200);
      expect(mockAppendEvidence).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: "payment_confirmed" }),
      );
    });

    it("returns 500 when payment record is not found (triggers Stripe retry)", async () => {
      // isEventProcessed → not yet processed
      (dbModule.db.execute as any).mockResolvedValueOnce({ rows: [] });

      // db.select() → payment record NOT found
      vi.spyOn(dbModule.db, "select").mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]), // empty = not found
      } as any);

      const { body, header } = makeSignedPayload(checkoutCompletedEvent());
      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("Stripe-Signature", header)
        .send(body);

      // Must return 500 so Stripe retries until the payment record is inserted
      expect(res.status).toBe(500);
    });
  });

  // ── checkout.session.expired ───────────────────────────────────────────────

  describe("checkout.session.expired", () => {
    it("returns 500 when payment record not found (triggers Stripe retry)", async () => {
      (dbModule.db.execute as any).mockResolvedValueOnce({ rows: [] });

      vi.spyOn(dbModule.db, "select").mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]),
      } as any);

      const event = {
        id: "evt_test_session_expired_001",
        type: "checkout.session.expired",
        data: {
          object: {
            id: "cs_test_expired_001",
            object: "checkout.session",
            payment_intent: "pi_test_expired_001",
            metadata: {},
          },
        },
      };

      const { body, header } = makeSignedPayload(event);
      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("Stripe-Signature", header)
        .send(body);

      expect(res.status).toBe(500);
    });
  });

  // ── Unrecognised event type ────────────────────────────────────────────────

  describe("unrecognised event type", () => {
    it("returns 200 and ignores the event gracefully", async () => {
      const event = {
        id: "evt_test_unknown_001",
        type: "payment_intent.created",
        data: { object: {} },
      };

      const { body, header } = makeSignedPayload(event);
      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("Stripe-Signature", header)
        .send(body);

      expect(res.status).toBe(200);
    });
  });

  // ── Evidence propagation ───────────────────────────────────────────────────

  describe("evidence propagation", () => {
    it("returns 500 when appendEvidence throws in payment_confirmed path", async () => {
      (dbModule.db.execute as any).mockResolvedValueOnce({ rows: [] });

      const mockPayment = {
        id: 1, rfqId: 42, replitUserId: "user_abc",
        stripeCheckoutSessionId: "cs_test_001",
        stripePaymentIntentId: null, stripeCustomerId: null,
        rfqNumber: "RFQ-2026-001", productKey: "professional_feasibility_report",
        termsVersion: "v1",
        updatedAt: new Date(),
      };

      vi.spyOn(dbModule.db, "select").mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([mockPayment]),
      } as any);

      vi.spyOn(dbModule.db, "update").mockReturnValue({
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue([]),
      } as any);

      // Evidence write failure — webhook should propagate this as 500
      mockAppendEvidence.mockRejectedValueOnce(new Error("DB connection lost"));

      const { body, header } = makeSignedPayload(checkoutCompletedEvent());
      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("Stripe-Signature", header)
        .send(body);

      // Must return 500 so Stripe retries and the audit row eventually gets written
      expect(res.status).toBe(500);
    });
  });
});
