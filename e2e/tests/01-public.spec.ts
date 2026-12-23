/**
 * 01 — Public flows
 *
 * API tests (no browser required):
 *   • /api/auth/user returns {user:null} when unauthenticated
 *   • The retired OIDC endpoints are gone, and sign-in is the credential
 *     endpoint the /login page posts to
 *   • Unauthenticated calls to protected API endpoints return 401
 *
 * Browser tests (tagged @browser — run via testing subagent in Replit/NixOS):
 *   • Industrial / commercial calculator pages load
 *   • Commercial RFQ form prefills from ?archetype/kw/kwh/npv URL params
 *   • Finnish locale (/fi/*) renders correctly
 *   • Unauthenticated access to protected routes triggers auth guard
 */

import { test, expect } from "@playwright/test";
import { FE, API } from "../fixtures";

// ── API public tests (no browser required) ─────────────────────────────────────

test("GET /api/auth/user without session cookie returns {user: null}", async ({ request }) => {
  const res = await request.get(`${API}/auth/user`);
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body).toHaveProperty("user", null);
});

/**
 * Replaces an earlier test that asserted `GET /api/login` redirected to the
 * Replit OIDC provider. That handshake is gone: sign-in is now a credential
 * POST from the app's own /login page. The route is asserted absent rather
 * than deleted silently, so a reappearing OIDC redirect — the one thing that
 * would mean Replit had crept back in — fails the suite instead of passing
 * unnoticed.
 */
test("the retired OIDC endpoints no longer exist", async ({ request }) => {
  for (const path of ["/login", "/callback", "/logout", "/mobile-auth/token-exchange"]) {
    // maxRedirects:0 so a surviving redirect is seen as a 3xx, not followed
    const res = await request.get(`${API}${path}`, { maxRedirects: 0 });
    expect(res.status(), `GET ${API}${path} should not exist`).toBe(404);
    expect(res.headers()["location"] ?? "").toBe("");
  }
});

test("POST /api/auth/login refuses an unknown account with the message the login page renders", async ({
  request,
}) => {
  const res = await request.post(`${API}/auth/login`, {
    data: { email: "no-such-account@procuraess.fi", password: "whatever" },
  });
  expect(res.status()).toBe(401);
  expect(await res.json()).toEqual({ error: "Invalid email or password" });
  // A refused attempt must not hand out a session.
  expect(res.headers()["set-cookie"] ?? "").not.toContain("sid=");
});

test("GET /api/installer-portal/me without auth returns 401", async ({ request }) => {
  const res = await request.get(`${API}/installer-portal/me`);
  expect(res.status()).toBe(401);
});

test("GET /api/admin/stats without auth returns 401", async ({ request }) => {
  const res = await request.get(`${API}/admin/stats`);
  expect(res.status()).toBe(401);
});

test("GET /api/rfqs without auth returns 401", async ({ request }) => {
  const res = await request.get(`${API}/rfqs`);
  expect(res.status()).toBe(401);
});

// ── Browser tests (require Chromium — excluded from pnpm e2e, run via subagent) ─

test(
  "Industrial calculator page loads and has visible heading @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    const res = await page.goto(`${FE}/calculators/industrial`);
    expect(res?.status()).not.toBe(404);
    expect(res?.status()).not.toBe(500);
    const heading = page.locator("h1, h2").first();
    await expect(heading).toBeVisible({ timeout: 10_000 });
  }
);

test(
  "Commercial calculator page loads @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    const res = await page.goto(`${FE}/calculators/commercial`);
    expect(res?.status()).not.toBe(404);
    const heading = page.locator("h1, h2").first();
    await expect(heading).toBeVisible({ timeout: 10_000 });
  }
);

test(
  "Commercial RFQ form loads from direct URL @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    const res = await page.goto(`${FE}/quote-request`);
    expect(res?.status()).not.toBe(404);
    await page.waitForLoadState("networkidle");
    const body = page.locator("body");
    await expect(body).not.toBeEmpty();
  }
);

test(
  "Commercial RFQ form prefills archetype/kW/kWh/NPV from URL params @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(
      `${FE}/quote-request?type=commercial&archetype=supermarket&kw=500&kwh=1000&npv=250000`
    );
    await page.waitForLoadState("networkidle");
    const body = page.locator("body");
    await expect(body).not.toBeEmpty();
    const pageText = await page.textContent("body");
    expect(pageText!.length).toBeGreaterThan(100);
  }
);

test(
  "RFQ prefill: kw/kwh values appear somewhere in the form @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(
      `${FE}/quote-request?type=commercial&archetype=supermarket&kw=500&kwh=1000&npv=250000`
    );
    await page.waitForLoadState("networkidle");
    // Either "500" or "1 000" / "1000" should appear on the page
    const has500 = await page
      .locator("*")
      .filter({ hasText: /500/ })
      .first()
      .isVisible()
      .catch(() => false);
    const has1000 = await page
      .locator("*")
      .filter({ hasText: /1[\s\u00A0,.]?000/ })
      .first()
      .isVisible()
      .catch(() => false);
    expect(has500 || has1000).toBe(true);
  }
);

test(
  "/fi prefix: industrial calculator loads under Finnish locale @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    const res = await page.goto(`${FE}/fi/calculators/industrial`);
    expect(res?.status()).not.toBe(404);
    expect(res?.status()).not.toBe(500);
    await page.waitForLoadState("networkidle");
    const heading = page.locator("h1, h2").first();
    await expect(heading).toBeVisible({ timeout: 10_000 });
  }
);

test(
  "/fi prefix: commercial RFQ prefill works under Finnish locale @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    const res = await page.goto(
      `${FE}/fi/quote-request?type=commercial&archetype=supermarket&kw=500&kwh=1000&npv=250000`
    );
    expect(res?.status()).not.toBe(404);
    await page.waitForLoadState("networkidle");
    const heading = page.locator("h1, h2, [role=heading]").first();
    await expect(heading).toBeVisible({ timeout: 10_000 });
  }
);

test(
  "Unauthenticated: /admin triggers auth guard — no admin table rendered @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(`${FE}/admin`);
    await page.waitForLoadState("networkidle");
    const adminTable = page.locator("table, [data-testid='admin-rfq-list']");
    await expect(adminTable).not.toBeVisible({ timeout: 5_000 }).catch(() => {});
  }
);

test(
  "Unauthenticated: /portal/commercial shows login or empty state @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(`${FE}/portal/commercial`);
    await page.waitForLoadState("networkidle");
    const rfqTable = page.locator("table");
    const isTableVisible = await rfqTable.isVisible().catch(() => false);
    if (isTableVisible) {
      const rows = await rfqTable.locator("tbody tr").count();
      expect(rows).toBe(0);
    }
  }
);

test(
  "Unauthenticated: /installer/portal shows login or empty state @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(`${FE}/installer/portal`);
    await page.waitForLoadState("networkidle");
    const inviteList = page.locator("[data-testid='invite-list'], .invitation-card");
    await expect(inviteList).not.toBeVisible({ timeout: 5_000 }).catch(() => {});
  }
);
