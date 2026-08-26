import { and, eq } from "drizzle-orm";
import { db, editorialIndexnowRunsTable } from "@workspace/db";
import { logger } from "./logger";
import { getCanonicalIndexableUrls, SITE_URL } from "../routes/sitemap";

// IndexNow keys are public verification material, never a credential.
export const INDEXNOW_KEY = "procuraess-editorial-2026-08";
export const INDEXNOW_KEY_LOCATION = `${SITE_URL}/indexnow-key.txt`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_RETRIES = 3;

export interface IndexNowResult {
  idempotencyKey: string;
  status: "submitted" | "skipped" | "failed" | "already_processed";
  urlCount: number;
  responseCode?: number;
}

async function postWithRetry(urls: string[]): Promise<number> {
  let lastCode = 0;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host: new URL(SITE_URL).host,
          key: INDEXNOW_KEY,
          keyLocation: INDEXNOW_KEY_LOCATION,
          urlList: urls,
        }),
        signal: controller.signal,
      });
      lastCode = response.status;
      if (response.ok) return response.status;
    } catch {
      lastCode = 0;
    } finally {
      clearTimeout(timeout);
    }
    if (attempt < MAX_RETRIES - 1) await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
  }
  return lastCode;
}

export async function submitIndexNow(idempotencyKey: string, reason: string): Promise<IndexNowResult> {
  const [existing] = await db.select().from(editorialIndexnowRunsTable)
    .where(eq(editorialIndexnowRunsTable.idempotencyKey, idempotencyKey));
  if (existing) {
    return { idempotencyKey, status: "already_processed", urlCount: existing.urlCount, responseCode: existing.responseCode ?? undefined };
  }

  const urls = await getCanonicalIndexableUrls();
  const [run] = await db.insert(editorialIndexnowRunsTable).values({
    idempotencyKey,
    reason,
    status: process.env.INDEXNOW_ENABLED === "true" ? "pending" : "skipped",
    urlCount: urls.length,
  }).onConflictDoNothing({ target: editorialIndexnowRunsTable.idempotencyKey }).returning();
  if (!run) {
    const [raced] = await db.select().from(editorialIndexnowRunsTable)
      .where(eq(editorialIndexnowRunsTable.idempotencyKey, idempotencyKey));
    return { idempotencyKey, status: "already_processed", urlCount: raced?.urlCount ?? urls.length, responseCode: raced?.responseCode ?? undefined };
  }
  if (process.env.INDEXNOW_ENABLED !== "true") {
    return { idempotencyKey, status: "skipped", urlCount: urls.length };
  }

  const responseCode = await postWithRetry(urls);
  const status = responseCode >= 200 && responseCode < 300 ? "submitted" : "failed";
  await db.update(editorialIndexnowRunsTable).set({
    status,
    responseCode: responseCode || null,
    errorCode: status === "failed" ? "indexnow_submission_failed" : null,
    submittedAt: status === "submitted" ? new Date() : null,
  }).where(and(eq(editorialIndexnowRunsTable.id, run.id), eq(editorialIndexnowRunsTable.idempotencyKey, idempotencyKey)));
  if (status === "failed") logger.warn({ responseCode, urlCount: urls.length }, "IndexNow submission failed");
  return { idempotencyKey, status, urlCount: urls.length, responseCode };
}

export function queueIndexNow(reason: string, idempotencyKey: string): void {
  void submitIndexNow(idempotencyKey, reason).catch((error) => {
    logger.warn({ err: error, reason }, "IndexNow event could not be processed");
  });
}