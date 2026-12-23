/**
 * 08 — Credential sign-in
 *
 * API tests (no browser required):
 *   • A credential login returns the user, sets a `sid`, and that cookie
 *     authenticates the next request with no further work by the caller
 *   • Logout answers 204 and the session stops working
 *   • A wrong password is refused with the generic message and no cookie
 *
 * Browser tests (tagged @browser — run via a testing subagent, see README):
 *   • The admin demo persona can sign in from /login and reach /admin
 *   • /login shows the demo credentials, so a reviewer can get in unaided
 *   • An unauthenticated hit on /admin is sent to /login carrying returnTo
 *   • The public header offers a route to /login, so nobody has to type the URL
 *
 * The submit button is addressed as the one inside the page's `form`. The
 * public header carries a "Sign in" control of its own (it is the only link to
 * this page from the UI), so a page-wide role lookup matches two buttons.
 *
 * The API tests mint their own throwaway credential account directly in the
 * database, exactly as global-setup.ts does, so they do not depend on the demo
 * seed. The browser tests do: they sign in as the seeded admin persona, which
 * `scripts/seed-demo.ts` creates.
 */

import { test, expect } from "@playwright/test";
import pg from "pg";
import crypto from "node:crypto";
import { promisify } from "node:util";

import { FE, API } from "../fixtures";

const scrypt = promisify(crypto.scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: crypto.ScryptOptions,
) => Promise<Buffer>;

/**
 * Must match artifacts/api-server/src/lib/password.ts. Duplicated rather than
 * imported because the e2e suite talks to a built, running server and has no
 * build-time link to the API package.
 */
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;

async function hashPassword(plain: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(plain, salt, 64, SCRYPT_PARAMS);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

/**
 * The seeded demo personas. `scripts/seed-demo.ts` and the panel on the login
 * page must agree with these; if they drift, the browser tests below fail,
 * which is the point.
 */
const DEMO_ADMIN_EMAIL = "admin@procuraess.fi";
const DEMO_PASSWORD = "procura-demo-2027";

const TEST_EMAIL = `e2e-login-${Date.now().toString(36)}@test.local`;
const TEST_USER_ID = `e2e-login-${Date.now().toString(36)}`;
const TEST_PASSWORD = "e2e-credential-login";

let pool: pg.Pool;

test.beforeAll(async () => {
  pool = new pg.Pool({ connectionString: process.env["DATABASE_URL"] });
  const passwordHash = await hashPassword(TEST_PASSWORD);
  await pool.query(
    `INSERT INTO users (id, email, first_name, last_name, role, password_hash)
     VALUES ($1, $2, 'E2E', 'Login', 'user', $3)
     ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email,
                                    password_hash = EXCLUDED.password_hash`,
    [TEST_USER_ID, TEST_EMAIL, passwordHash],
  );
});

test.afterAll(async () => {
  await pool.query(`DELETE FROM sessions WHERE sess->'user'->>'id' = $1`, [TEST_USER_ID]);
  await pool.query(`DELETE FROM users WHERE id = $1`, [TEST_USER_ID]);
  await pool.end();
});

// ── API tests (no browser required) ───────────────────────────────────────────

test("POST /api/auth/login returns the user and a usable session cookie", async ({
  playwright,
}) => {
  // A fresh context so the cookie jar starts empty and nothing else leaks in.
  const ctx = await playwright.request.newContext({ baseURL: "http://localhost:80" });
  try {
    const res = await ctx.post(`${API}/auth/login`, {
      data: { email: TEST_EMAIL, password: TEST_PASSWORD },
    });
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.user.email).toBe(TEST_EMAIL);
    expect(body.user.id).toBe(TEST_USER_ID);

    // The whole point of the cookie: the *next* request is authenticated
    // without the caller doing anything. The exact attribute set is pinned in
    // artifacts/api-server/src/__tests__/auth-cookie-flags.test.ts — this one
    // checks the end-to-end effect over real HTTP.
    const me = await ctx.get(`${API}/auth/user`);
    expect(me.status()).toBe(200);
    expect((await me.json()).user?.id).toBe(TEST_USER_ID);
  } finally {
    await ctx.dispose();
  }
});

test("POST /api/auth/logout answers 204 and the session stops working", async ({
  playwright,
}) => {
  const ctx = await playwright.request.newContext({ baseURL: "http://localhost:80" });
  try {
    const login = await ctx.post(`${API}/auth/login`, {
      data: { email: TEST_EMAIL, password: TEST_PASSWORD },
    });
    expect(login.status()).toBe(200);

    const sid = (await ctx.storageState()).cookies.find((c) => c.name === "sid")?.value;
    expect(sid, "login should have stored a sid cookie").toBeTruthy();

    const out = await ctx.post(`${API}/auth/logout`);
    expect(out.status()).toBe(204);

    // The destroyed sid must not work even when presented explicitly.
    const after = await ctx.get(`${API}/auth/user`, { headers: { Cookie: `sid=${sid}` } });
    expect(after.status()).toBe(200);
    expect((await after.json()).user).toBeNull();
  } finally {
    await ctx.dispose();
  }
});

test("POST /api/auth/login with a wrong password is refused without a cookie", async ({
  request,
}) => {
  const res = await request.post(`${API}/auth/login`, {
    data: { email: TEST_EMAIL, password: "not-the-password" },
  });
  expect(res.status()).toBe(401);
  expect(await res.json()).toEqual({ error: "Invalid email or password" });
  expect(res.headers()["set-cookie"] ?? "").not.toContain("sid=");
});

// ── Browser tests (require Chromium — excluded from pnpm e2e) ─────────────────

test(
  "admin can sign in from the login page and reach the dashboard @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(`${FE}/login`);
    await page.getByLabel("Email").fill(DEMO_ADMIN_EMAIL);
    await page.getByLabel("Password").fill(DEMO_PASSWORD);
    await page.locator("form").getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin/);
  },
);

test(
  "login page displays the demo credentials @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(`${FE}/login`);
    await expect(page.getByText(DEMO_ADMIN_EMAIL)).toBeVisible();
    await expect(page.getByText("installer@procuraess.fi")).toBeVisible();
    await expect(page.getByText("buyer@procuraess.fi")).toBeVisible();
    await expect(page.getByText(DEMO_PASSWORD)).toBeVisible();
  },
);

test(
  "a wrong password shows the server's message and leaves you on /login @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(`${FE}/login`);
    await page.getByLabel("Email").fill(DEMO_ADMIN_EMAIL);
    await page.getByLabel("Password").fill("definitely-wrong");
    await page.locator("form").getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Invalid email or password")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  },
);

test(
  "an unauthenticated hit on /admin is sent to /login carrying returnTo @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    await page.goto(`${FE}/admin/rfqs`);
    await page.waitForURL(/\/login\?returnTo=/);
    const returnTo = new URL(page.url()).searchParams.get("returnTo");
    expect(returnTo).toContain("/admin/rfqs");
  },
);

test(
  "the public header offers a signed-out visitor a way to the login page @browser",
  { tag: ["@browser"] },
  async ({ page }) => {
    // Without this the demo credentials panel is unreachable: nothing else in
    // the UI links to /login, so a reviewer would have to guess the URL.
    await page.goto(`${FE}/`);
    await page.getByRole("banner").getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(/\/login\?returnTo=/);
    await expect(page.getByText(DEMO_ADMIN_EMAIL)).toBeVisible();
  },
);
