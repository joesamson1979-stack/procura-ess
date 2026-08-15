/**
 * 02 — Replit Auth session-cookie flow (API level)
 *
 * Tests that do NOT require a real OIDC round-trip:
 *   • Injected customer session → /api/auth/user returns correct user
 *   • Injected admin session → /api/auth/user returns role: 'admin'
 *   • Invalid/missing session → /api/auth/user returns {user: null}
 *   • Role enforcement: customer → 403 on admin endpoints
 *   • Role enforcement: admin → 200 on admin endpoints
 *   • Authenticated browser: portal page content visible with session cookie
 *
 * All authentication is via session injection (cookie set directly).
 * The actual OIDC redirect → callback → cookie-set flow is exercised
 * by the Playwright testing-subagent run (requires OIDC override).
 */

import { test, expect } from "@playwright/test";
import { getSessions, authHeaders, sidCookie, API, FE } from "../fixtures";

// ── /api/auth/user — session resolution ───────────────────────────────────────

test("/api/auth/user with customer session returns correct user object", async ({ request }) => {
  const { customer } = getSessions();
  const res = await request.get(`${API}/auth/user`, {
    headers: authHeaders(customer.sid),
  });
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body).toHaveProperty("user");
  expect(body.user).not.toBeNull();
  expect(body.user.id).toBe(customer.userId);
  expect(body.user.email).toBe(customer.email);
  expect(body.user.role).toBe("user");
});

test("/api/auth/user with admin session returns role: admin", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/auth/user`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body.user).not.toBeNull();
  expect(body.user.id).toBe(admin.userId);
  expect(body.user.role).toBe("admin");
});

test("/api/auth/user with a garbage session cookie returns {user: null}", async ({ request }) => {
  const res = await request.get(`${API}/auth/user`, {
    headers: { Cookie: "sid=thisisnotavalidsessionid00000000" },
  });
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body).toHaveProperty("user", null);
});

test("/api/auth/user with no cookie returns {user: null}", async ({ request }) => {
  const res = await request.get(`${API}/auth/user`);
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body).toHaveProperty("user", null);
});

// ── Role enforcement — admin-only endpoints ────────────────────────────────────

test("Non-admin (customer role) → /api/admin/stats returns 403", async ({ request }) => {
  const { customer } = getSessions();
  const res = await request.get(`${API}/admin/stats`, {
    headers: authHeaders(customer.sid),
  });
  expect(res.status()).toBe(403);
});

test("Non-admin (nonadmin role) → /api/admin/stats returns 403", async ({ request }) => {
  const { nonadmin } = getSessions();
  const res = await request.get(`${API}/admin/stats`, {
    headers: authHeaders(nonadmin.sid),
  });
  expect(res.status()).toBe(403);
});

test("Admin session → /api/admin/stats returns 200", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/admin/stats`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  // Should return a stats object with some numeric fields
  expect(typeof body).toBe("object");
});

test("Non-admin → /api/rfqs (admin-only list) returns 403", async ({ request }) => {
  const { customer } = getSessions();
  const res = await request.get(`${API}/rfqs`, {
    headers: authHeaders(customer.sid),
  });
  expect(res.status()).toBe(403);
});

test("Admin → /api/rfqs returns 200 with array", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/rfqs`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(Array.isArray(body)).toBe(true);
});

test("Non-admin → /api/installer-applications (admin-only list) returns 403", async ({ request }) => {
  const { customer } = getSessions();
  const res = await request.get(`${API}/installer-applications`, {
    headers: authHeaders(customer.sid),
  });
  expect(res.status()).toBe(403);
});

test("Admin → /api/installer-applications returns 200", async ({ request }) => {
  const { admin } = getSessions();
  const res = await request.get(`${API}/installer-applications`, {
    headers: authHeaders(admin.sid),
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(Array.isArray(body)).toBe(true);
});

// ── Authenticated browser: portal page renders with session cookie ─────────────

test(
  "Customer session cookie: /portal/commercial renders portal content @browser",
  { tag: ["@browser"] },
  async ({ browser }) => {
  const { customer } = getSessions();
  const context = await browser.newContext();
  await context.addCookies(sidCookie(customer.sid));
  const page = await context.newPage();

  await page.goto(`${FE}/portal/commercial`);
  await page.waitForLoadState("networkidle");

  // After loading with a valid session, the page should NOT immediately redirect
  // to the OIDC provider.  At minimum, a page heading is visible.
  const heading = page.locator("h1, h2, h3, [role='heading']").first();
  await expect(heading).toBeVisible({ timeout: 10_000 });

  await context.close();
});

test(
  "Admin session cookie: /admin renders admin page content @browser",
  { tag: ["@browser"] },
  async ({ browser }) => {
  const { admin } = getSessions();
  const context = await browser.newContext();
  await context.addCookies(sidCookie(admin.sid));
  const page = await context.newPage();

  await page.goto(`${FE}/admin`);
  await page.waitForLoadState("networkidle");

  // Admin route should render dashboard content, not redirect
  const heading = page.locator("h1, h2, [role='heading']").first();
  await expect(heading).toBeVisible({ timeout: 10_000 });

  await context.close();
});
