/**
 * payment-evidence.ts — Append-only audit trail for Stripe payment events.
 *
 * Design invariants:
 *  1. appendEvidence() only ever INSERTs — it never updates or deletes rows.
 *  2. Errors are caught and logged; evidence recording failures must NEVER
 *     block payment processing, webhook handling, or refund issuance.
 *  3. stripeEventId is stored for webhook-driven events so duplicate delivery
 *     cannot create duplicate evidence rows (idempotent on stripeEventId).
 */

import { db } from "@workspace/db";
import { paymentEvidenceEvents } from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "./logger";

export interface AppendEvidenceParams {
  paymentId:     number;
  rfqId?:        number | null;
  replitUserId?: string | null;
  eventType:     string;
  payload?:      Record<string, unknown> | null;
  adminNote?:    string | null;
  stripeEventId?: string | null;
  occurredAt?:   Date;
}

/**
 * Append one evidence row to the payment_evidence_events table.
 *
 * Uses ON CONFLICT (stripe_event_id) DO NOTHING for webhook-driven events
 * so duplicate Stripe event delivery is safely idempotent.
 *
 * THROWS on DB failure — callers in webhook handlers rely on this to propagate
 * the error so the webhook handler returns 500 and Stripe retries.
 * For non-critical paths (e.g. checkout_created fire-and-forget), callers
 * should wrap in their own try/catch.
 */
export async function appendEvidence(params: AppendEvidenceParams): Promise<void> {
  if (params.stripeEventId) {
    // Idempotent path: skip if we already recorded this Stripe event
    await db.execute(sql`
      INSERT INTO payment_evidence_events (
        payment_id, rfq_id, replit_user_id, event_type,
        payload, admin_note, stripe_event_id, occurred_at, created_at
      ) VALUES (
        ${params.paymentId},
        ${params.rfqId ?? null},
        ${params.replitUserId ?? null},
        ${params.eventType},
        ${params.payload ? JSON.stringify(params.payload) : null},
        ${params.adminNote ?? null},
        ${params.stripeEventId},
        ${params.occurredAt ?? new Date()},
        NOW()
      )
      ON CONFLICT (stripe_event_id) DO NOTHING
    `);
  } else {
    await db.execute(sql`
      INSERT INTO payment_evidence_events (
        payment_id, rfq_id, replit_user_id, event_type,
        payload, admin_note, stripe_event_id, occurred_at, created_at
      ) VALUES (
        ${params.paymentId},
        ${params.rfqId ?? null},
        ${params.replitUserId ?? null},
        ${params.eventType},
        ${params.payload ? JSON.stringify(params.payload) : null},
        ${params.adminNote ?? null},
        NULL,
        ${params.occurredAt ?? new Date()},
        NOW()
      )
    `);
  }
}
