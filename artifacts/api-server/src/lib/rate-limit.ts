/**
 * Procura ESS — Public API Rate Limiters
 *
 * Protects unauthenticated write endpoints against abusive repeated requests.
 * All authenticated routes (requireAuth, requireAdminAuth) are excluded.
 *
 * Storage: in-memory (default express-rate-limit store). Correct for a
 * single-process Replit deployment. For multi-instance deployments a shared
 * store (e.g. rate-limit-redis) would be needed. Counters reset on server
 * restart — acceptable for V1 / invite-only beta.
 *
 * IP detection: requires `app.set("trust proxy", 1)` in app.ts so that Express
 * reads the real client IP from X-Forwarded-For set by Replit's reverse proxy.
 * Without this all traffic would share one rate-limit bucket.
 */

import { rateLimit, type RateLimitExceededEventHandler } from "express-rate-limit";
import type { RequestHandler } from "express";

const ONE_HOUR_MS = 60 * 60 * 1000;

function make429Handler(windowMs: number): RateLimitExceededEventHandler {
  const retryAfterSec = Math.ceil(windowMs / 1000);
  return (_req, res) => {
    res.status(429).json({
      error: "Too many requests — please wait a moment before trying again.",
      retryAfter: retryAfterSec,
    });
  };
}

function makeLimiter(windowMs: number, limit: number): RequestHandler {
  return rateLimit({
    windowMs,
    limit,
    // RFC-standard RateLimit-* response headers; no legacy X-RateLimit-* headers
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: make429Handler(windowMs),
  });
}

/**
 * POST /rfqs — public quote-request submission.
 *
 * A legitimate user submits one RFQ per session. 10/hour gives generous room
 * for retries and edge cases such as multiple household members sharing an IP.
 */
export const rfqSubmitLimiter: RequestHandler = makeLimiter(ONE_HOUR_MS, 10);

/**
 * POST /rfqs/upload-url — public GCS signed-URL generation for RFQ attachments.
 *
 * The RFQ form allows attaching multiple files. 30/hour covers ~10 files per
 * submission with retries, while blocking bulk URL-generation abuse.
 */
export const rfqUploadUrlLimiter: RequestHandler = makeLimiter(ONE_HOUR_MS, 30);

/**
 * POST /installer-applications — public installer registration submission.
 *
 * A genuine installer submits one application. 5/hour covers retries and
 * corrected re-submissions without enabling bulk registration spam.
 */
export const installerAppSubmitLimiter: RequestHandler = makeLimiter(ONE_HOUR_MS, 5);

/**
 * POST /installer-applications/upload-url — public GCS signed-URL generation
 * for installer credential documents (certificates, insurance, photos).
 *
 * 30/hour supports uploading multiple documents with retries.
 */
export const installerAppUploadUrlLimiter: RequestHandler = makeLimiter(ONE_HOUR_MS, 30);
