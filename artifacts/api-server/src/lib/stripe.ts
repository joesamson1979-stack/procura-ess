/**
 * stripe.ts — Stripe client factory for ProcuraESS.
 *
 * Selects test vs. live credentials based on NODE_ENV:
 *   - production → STRIPE_LIVE_SECRET_KEY + STRIPE_LIVE_WEBHOOK_SECRET
 *   - all other  → STRIPE_TEST_SECRET_KEY + STRIPE_TEST_WEBHOOK_SECRET
 *
 * Fails closed: if the required secret is absent in production, throws
 * immediately rather than falling back to test keys.
 *
 * NEVER expose secret keys to the frontend or log them.
 */

import Stripe from "stripe";
import { logger } from "./logger";

export type StripeMode = "test" | "live";

export function currentStripeMode(): StripeMode {
  return process.env.NODE_ENV === "production" ? "live" : "test";
}

/**
 * Returns a fresh Stripe client on every call.
 * Tokens can expire — callers must NOT cache the returned client across requests.
 */
export function getStripeClient(): Stripe {
  const mode = currentStripeMode();
  const key =
    mode === "live"
      ? process.env.STRIPE_LIVE_SECRET_KEY
      : process.env.STRIPE_TEST_SECRET_KEY;

  if (!key) {
    if (mode === "live") {
      // Fail closed in production — do not silently fall back to test keys.
      throw new Error(
        "STRIPE_LIVE_SECRET_KEY is required in production but is not set. " +
          "Set this secret before enabling live-mode payments.",
      );
    }
    // In dev/test — warn and throw so tests can detect misconfiguration.
    throw new Error(
      "STRIPE_TEST_SECRET_KEY is not set. " +
        "Add this secret to enable Stripe test-mode payments.",
    );
  }

  return new Stripe(key, {
    apiVersion: "2026-07-29.dahlia",
    typescript: true,
  });
}

/**
 * Returns the webhook signing secret for the current environment.
 * Callers must use this to verify webhook signatures.
 */
export function getWebhookSecret(): string {
  const mode = currentStripeMode();
  const secret =
    mode === "live"
      ? process.env.STRIPE_LIVE_WEBHOOK_SECRET
      : process.env.STRIPE_TEST_WEBHOOK_SECRET;

  if (!secret) {
    throw new Error(
      `${mode === "live" ? "STRIPE_LIVE_WEBHOOK_SECRET" : "STRIPE_TEST_WEBHOOK_SECRET"} ` +
        "is not set. Stripe webhook signature verification will fail.",
    );
  }

  return secret;
}

/**
 * Logs the current Stripe mode at startup (test vs. live).
 * Call once during server init — does NOT throw if keys are absent so
 * servers without Stripe configured still boot normally.
 */
export function logStripeMode(): void {
  const mode = currentStripeMode();
  const key =
    mode === "live"
      ? process.env.STRIPE_LIVE_SECRET_KEY
      : process.env.STRIPE_TEST_SECRET_KEY;
  const webhookSecret =
    mode === "live"
      ? process.env.STRIPE_LIVE_WEBHOOK_SECRET
      : process.env.STRIPE_TEST_WEBHOOK_SECRET;

  if (!key) {
    logger.warn(
      { mode },
      `[stripe] Running in ${mode} mode but secret key is not set — payment endpoints will return errors until configured.`,
    );
  } else {
    logger.info(
      { mode },
      `[stripe] Running in ${mode} mode — secret key present${webhookSecret ? ", webhook secret present" : ", ⚠ webhook secret MISSING"}.`,
    );
  }
}
