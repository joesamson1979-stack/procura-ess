/**
 * opportunity-fee.ts
 *
 * Monetisation accounting foundation for ProcuraESS — V1 qualified-opportunity
 * fee model.  No Stripe integration, no card collection, no automated invoicing.
 *
 * Design principles:
 *  1. Fee creation must NEVER block or fail an invite dispatch.
 *  2. fee_amount_eur_cents is frozen at trigger time — later config changes
 *     never retroactively alter existing fee events.
 *  3. Idempotent: ON CONFLICT (invitation_id) DO NOTHING — safe to call twice.
 *  4. computeFeeStatus is a pure function exported for unit testing.
 */

import { db, opportunityFeeConfig } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { logger } from "./logger";

// ─── Constants ────────────────────────────────────────────────────────────────

/** The single V1 opportunity type: C&I tender invitation dispatch. */
export const C_AND_I_TENDER_INVITE = "c_and_i_tender_invite" as const;

/** All valid fee event statuses. */
export const FEE_STATUSES = [
  "waived",
  "pending",
  "invoiced",
  "paid",
  "credited_cancelled",
] as const;
export type FeeStatus = (typeof FEE_STATUSES)[number];

// ─── Pure helpers ─────────────────────────────────────────────────────────────

/**
 * Pure function — no DB, no side-effects.
 *
 * Maps a fee amount (in euro-cents) to the correct initial status and waiver
 * reason string.  Exported so unit tests can verify status/waiver logic without
 * mocking any DB infrastructure.
 */
export function computeFeeStatus(feeAmountEurCents: number): {
  status: FeeStatus;
  waiverReason: string | null;
} {
  if (feeAmountEurCents === 0) {
    return { status: "waived", waiverReason: "zero_rate_config" };
  }
  return { status: "pending", waiverReason: null };
}

// ─── Fee event creation ───────────────────────────────────────────────────────

export interface CreateFeeEventParams {
  projectId:              number;
  invitationId:           number;
  installerApplicationId: number;
  triggeredBy:            string;
}

/**
 * Idempotently records an opportunity fee event when a tender invitation is
 * dispatched.
 *
 * Never throws — all errors are caught and logged so a DB hiccup cannot break
 * invite dispatch.  Call with `await` to ensure the record is durable before
 * the HTTP response is sent, but the caller is unaffected if it fails.
 */
export async function createFeeEvent(params: CreateFeeEventParams): Promise<void> {
  try {
    // Snapshot the current configured fee amount — frozen at trigger time.
    const [config] = await db
      .select({
        feeAmountEurCents: opportunityFeeConfig.feeAmountEurCents,
        currency:          opportunityFeeConfig.currency,
      })
      .from(opportunityFeeConfig)
      .where(eq(opportunityFeeConfig.opportunityType, C_AND_I_TENDER_INVITE));

    const feeAmountEurCents = config?.feeAmountEurCents ?? 0;
    const currency          = config?.currency ?? "EUR";
    const { status, waiverReason } = computeFeeStatus(feeAmountEurCents);

    // Idempotent insert — second call for the same invitation is a no-op.
    await db.execute(sql`
      INSERT INTO opportunity_fee_events (
        project_id, invitation_id, installer_application_id,
        opportunity_type, fee_amount_eur_cents, currency,
        status, waiver_reason, triggered_by, triggered_at,
        created_at, updated_at
      ) VALUES (
        ${params.projectId},
        ${params.invitationId},
        ${params.installerApplicationId},
        ${C_AND_I_TENDER_INVITE},
        ${feeAmountEurCents},
        ${currency},
        ${status},
        ${waiverReason},
        ${params.triggeredBy},
        NOW(), NOW(), NOW()
      )
      ON CONFLICT (invitation_id) DO NOTHING
    `);
  } catch (err) {
    // Non-fatal — log and swallow so invite dispatch is never blocked.
    logger.error(
      { err, invitationId: params.invitationId },
      "opportunity-fee: failed to create fee event — invite dispatch unaffected",
    );
  }
}
