/**
 * Installer portal routes — all behind Clerk authentication (requireAuth).
 *
 * ⚠️  SEALED TENDER BOUNDARY ⚠️
 * Installers must NEVER see:
 *   - tender amounts from other installers
 *   - how many tenders were submitted
 *   - competing installer identities or bids
 *   - adminComparisonNotes
 *   - supplier costs or Procura margins
 *
 * Only the installer's OWN tender data is returned — and only as an
 * "already submitted / draft" confirmation, never for comparison purposes.
 *
 * Tender draft lifecycle:
 *   Save Draft  → POST /tender        (isDraft=true, invite stays "Accepted")
 *   Submit      → POST /tender/submit (isDraft=false, invite→"Submitted", submittedAt set)
 *   Update draft → PATCH /tender      (isDraft stays true)
 */
import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { logger } from "../lib/logger";
import {
  db,
  installerApplicationsTable,
  tenderInvitesTable,
  tendersTable,
  projectsTable,
} from "@workspace/db";
import { getAuth, clerkClient } from "@clerk/express";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(s, 10);
}

/**
 * Finds the installer application for a given Clerk user.
 * Fast path: direct clerkUserId match.
 * Slow path: email lookup (auto-links only Approved applications).
 */
async function getInstallerApp(clerkUserId: string) {
  const [byClerk] = await db
    .select()
    .from(installerApplicationsTable)
    .where(eq(installerApplicationsTable.clerkUserId, clerkUserId));
  if (byClerk) return byClerk;

  try {
    const clerkUser = await clerkClient.users.getUser(clerkUserId);
    const primaryEmail = clerkUser.emailAddresses.find(
      e => e.id === clerkUser.primaryEmailAddressId
    )?.emailAddress;
    if (!primaryEmail) return null;

    const [byEmail] = await db
      .select()
      .from(installerApplicationsTable)
      .where(eq(installerApplicationsTable.email, primaryEmail));
    if (!byEmail) return null;

    if (byEmail.status === "Approved" && !byEmail.clerkUserId) {
      await db
        .update(installerApplicationsTable)
        .set({ clerkUserId })
        .where(eq(installerApplicationsTable.id, byEmail.id));
      byEmail.clerkUserId = clerkUserId;
    }
    return byEmail;
  } catch {
    return null;
  }
}

// ── GET /installer-portal/me ─────────────────────────────────────────────────
router.get("/installer-portal/me", requireAuth, async (req, res): Promise<void> => {
  const clerkUserId = getAuth(req)?.userId;
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const app = await getInstallerApp(clerkUserId);
  if (!app) {
    res.status(404).json({ error: "No installer application linked to this account" });
    return;
  }

  res.json({
    id: app.id,
    applicationNumber: app.applicationNumber,
    status: app.status,
    companyName: app.companyName,
    contactName: app.contactName,
    email: app.email,
    municipality: app.municipality,
    adminInfoRequestMessage: app.status === "MoreInfoRequired" ? app.adminInfoRequestMessage : null,
    clerkUserId: app.clerkUserId,
  });
});

// ── GET /installer-portal/invitations ────────────────────────────────────────
router.get("/installer-portal/invitations", requireAuth, async (req, res): Promise<void> => {
  const clerkUserId = getAuth(req)?.userId;
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const app = await getInstallerApp(clerkUserId);
  if (!app) { res.status(404).json({ error: "No installer application linked" }); return; }
  if (app.status !== "Approved") { res.status(403).json({ error: "Account not approved" }); return; }

  const invites = await db
    .select()
    .from(tenderInvitesTable)
    .where(eq(tenderInvitesTable.installerApplicationId, app.id));

  const result = await Promise.all(invites.map(async inv => {
    const [project] = await db
      .select({
        projectNumber: projectsTable.projectNumber,
        municipality: projectsTable.municipality,
        projectType: projectsTable.projectType,
        customerType: projectsTable.customerType,
        requestedCapacityKwh: projectsTable.requestedCapacityKwh,
        targetInstallationDate: projectsTable.targetInstallationDate,
      })
      .from(projectsTable)
      .where(eq(projectsTable.id, inv.projectId));

    // Return own tender for all statuses where a tender may exist.
    // For "Accepted" status this includes draft tenders.
    let ownTender: {
      id: number;
      isDraft: boolean;
      totalAmountExclVat: number | null;
      submittedAt: Date | null;
    } | null = null;

    if (["Accepted", "Submitted", "Awarded", "Unsuccessful"].includes(inv.status)) {
      const [t] = await db
        .select({
          id: tendersTable.id,
          isDraft: tendersTable.isDraft,
          totalAmountExclVat: tendersTable.totalAmountExclVat,
          submittedAt: tendersTable.submittedAt,
        })
        .from(tendersTable)
        .where(eq(tendersTable.inviteId, inv.id));

      // Only expose draft for installer's own Accepted invite
      if (t && (!t.isDraft || inv.status === "Accepted")) {
        ownTender = t;
      }
    }

    return {
      id: inv.id,
      projectId: inv.projectId,
      status: inv.status,
      tenderDeadline: inv.tenderDeadline,
      declineReason: inv.declineReason,
      project: project ?? null,
      tender: ownTender,
    };
  }));

  res.json(result);
});

// ── PATCH /installer-portal/invitations/:inviteId — accept or decline ────────
router.patch("/installer-portal/invitations/:inviteId", requireAuth, async (req, res): Promise<void> => {
  const clerkUserId = getAuth(req)?.userId;
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const app = await getInstallerApp(clerkUserId);
  if (!app) { res.status(404).json({ error: "No installer application linked" }); return; }
  if (app.status !== "Approved") { res.status(403).json({ error: "Account not approved" }); return; }

  const inviteId = parseId(req.params.inviteId);
  if (isNaN(inviteId)) { res.status(400).json({ error: "Invalid inviteId" }); return; }

  const [invite] = await db
    .select()
    .from(tenderInvitesTable)
    .where(and(
      eq(tenderInvitesTable.id, inviteId),
      eq(tenderInvitesTable.installerApplicationId, app.id),
    ));
  if (!invite) { res.status(404).json({ error: "Invitation not found" }); return; }

  const { status: newStatus, declineReason } = req.body;

  const ALLOWED_TRANSITIONS: Record<string, string[]> = {
    Invited: ["Accepted", "Declined"],
    Accepted: ["Declined"],
  };
  const allowed = ALLOWED_TRANSITIONS[invite.status] ?? [];
  if (!allowed.includes(newStatus)) {
    res.status(400).json({
      error: `Cannot transition from "${invite.status}" to "${newStatus}". Allowed: ${
        allowed.length ? allowed.join(", ") : "none"
      }`,
    });
    return;
  }

  const [updated] = await db
    .update(tenderInvitesTable)
    .set({ status: newStatus, declineReason: declineReason ?? null, respondedAt: new Date() })
    .where(eq(tenderInvitesTable.id, inviteId))
    .returning();

  res.json({ id: updated.id, status: updated.status });
});

// ── POST /installer-portal/invitations/:inviteId/tender ──────────────────────
// Saves or updates a DRAFT tender. Invite status stays "Accepted".
// Safe to call multiple times — upserts the draft.
router.post("/installer-portal/invitations/:inviteId/tender", requireAuth, async (req, res): Promise<void> => {
  const clerkUserId = getAuth(req)?.userId;
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const app = await getInstallerApp(clerkUserId);
  if (!app) { res.status(404).json({ error: "No installer application linked" }); return; }
  if (app.status !== "Approved") { res.status(403).json({ error: "Account not approved" }); return; }

  const inviteId = parseId(req.params.inviteId);
  if (isNaN(inviteId)) { res.status(400).json({ error: "Invalid inviteId" }); return; }

  const [invite] = await db
    .select()
    .from(tenderInvitesTable)
    .where(and(
      eq(tenderInvitesTable.id, inviteId),
      eq(tenderInvitesTable.installerApplicationId, app.id),
    ));
  if (!invite) { res.status(404).json({ error: "Invitation not found" }); return; }

  if (!["Accepted"].includes(invite.status)) {
    res.status(400).json({
      error: `Cannot save draft: invitation must be Accepted (current: ${invite.status}). ${
        invite.status === "Submitted" ? "Use PATCH to update a submitted tender." : ""
      }`,
    });
    return;
  }

  if (invite.tenderDeadline && new Date() > invite.tenderDeadline) {
    res.status(400).json({ error: "Tender deadline has passed" });
    return;
  }

  const fields = extractTenderFields(req.body);

  // Check for existing tender (draft or submitted)
  const [existing] = await db
    .select({ id: tendersTable.id, isDraft: tendersTable.isDraft })
    .from(tendersTable)
    .where(eq(tendersTable.inviteId, inviteId));

  if (existing) {
    if (!existing.isDraft) {
      res.status(409).json({ error: "Tender already submitted. Use PATCH to update before the deadline." });
      return;
    }
    // Update existing draft
    const [updated] = await db
      .update(tendersTable)
      .set({ ...fields, isDraft: true })
      .where(eq(tendersTable.id, existing.id))
      .returning();
    res.json({ id: updated.id, isDraft: true, saved: true });
    return;
  }

  // Create new draft
  const [tender] = await db
    .insert(tendersTable)
    .values({
      inviteId,
      projectId: invite.projectId,
      installerApplicationId: app.id,
      isDraft: true,
      ...fields,
    })
    .returning();

  res.status(201).json({ id: tender.id, isDraft: true, saved: true });
});

// ── POST /installer-portal/invitations/:inviteId/tender/submit ──────────────
// Explicitly finalises the sealed tender. Converts draft → submitted or creates
// submitted directly. Invite advances to "Submitted".
//
// Concurrency safety: everything from the invite re-read through both DB writes
// runs inside a single transaction with SELECT … FOR UPDATE on the invite row.
// This serializes concurrent submit requests for the same invitation — the second
// request waits for the first to commit, then sees status="Submitted" and returns
// 409. A conditional WHERE isDraft=true on the tender update provides a
// belt-and-suspenders guard at the row level.
router.post("/installer-portal/invitations/:inviteId/tender/submit", requireAuth, async (req, res): Promise<void> => {
  const clerkUserId = getAuth(req)?.userId;
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const app = await getInstallerApp(clerkUserId);
  if (!app) { res.status(404).json({ error: "No installer application linked" }); return; }
  if (app.status !== "Approved") { res.status(403).json({ error: "Account not approved" }); return; }

  const inviteId = parseId(req.params.inviteId);
  if (isNaN(inviteId)) { res.status(400).json({ error: "Invalid inviteId" }); return; }

  // Validate totalAmountExclVat before entering the transaction
  const { totalAmountExclVat } = req.body;
  if (totalAmountExclVat === undefined || isNaN(parseFloat(String(totalAmountExclVat)))) {
    res.status(400).json({ error: "totalAmountExclVat is required to submit a tender" });
    return;
  }

  const fields = extractTenderFields(req.body);
  const now = new Date();

  // Row type returned by the FOR UPDATE query (snake_case from raw SQL)
  type InviteLockRow = {
    id: number;
    status: string;
    tender_deadline: Date | string | null;
    project_id: number;
    installer_application_id: number;
  };

  let tender: { id: number; inviteId: number; isDraft: boolean; totalAmountExclVat: number | null; submittedAt: Date | null };

  try {
    tender = await db.transaction(async (tx) => {
      // 1. Lock the invite row — serializes all concurrent submit requests for this invite.
      //    The second concurrent request will block here until the first commits, then
      //    re-read status = "Submitted" and throw 409 below.
      const lockResult = await tx.execute<InviteLockRow>(
        sql`SELECT id, status, tender_deadline, project_id, installer_application_id
            FROM tender_invites
            WHERE id = ${inviteId} AND installer_application_id = ${app.id}
            FOR UPDATE`
      );
      const lockedInvite = lockResult.rows[0];

      if (!lockedInvite) {
        throw Object.assign(new Error("Invitation not found"), { statusCode: 404 });
      }

      // 2. Re-check status inside the transaction. A concurrent request that already
      //    committed will have advanced the invite to "Submitted".
      if (lockedInvite.status === "Submitted") {
        throw Object.assign(new Error("Tender already submitted"), { statusCode: 409, alreadySubmitted: true });
      }
      if (lockedInvite.status !== "Accepted") {
        throw Object.assign(new Error(
          `Cannot submit: invitation must be Accepted (current: ${lockedInvite.status})`
        ), { statusCode: 400 });
      }

      // Re-check deadline inside the transaction
      if (lockedInvite.tender_deadline && new Date() > new Date(lockedInvite.tender_deadline as string)) {
        throw Object.assign(new Error("Tender deadline has passed"), { statusCode: 400 });
      }

      // 3. Read existing tender inside the transaction (consistent with the lock)
      const [existingTender] = await tx
        .select({ id: tendersTable.id, isDraft: tendersTable.isDraft })
        .from(tendersTable)
        .where(eq(tendersTable.inviteId, inviteId));

      let result;
      if (existingTender) {
        // Conditional update: WHERE isDraft=true is the belt-and-suspenders guard.
        // If another request already committed isDraft=false, this returns 0 rows.
        const [updated] = await tx
          .update(tendersTable)
          .set({ ...fields, isDraft: false, submittedAt: now })
          .where(and(eq(tendersTable.id, existingTender.id), eq(tendersTable.isDraft, true)))
          .returning();

        if (!updated) {
          // Defensive — should not be reached given the FOR UPDATE lock above,
          // but guards against any gap in the lock boundary.
          throw Object.assign(new Error("Tender already submitted"), { statusCode: 409, alreadySubmitted: true });
        }
        result = updated;
      } else {
        // No existing tender — create and submit atomically.
        // The unique constraint on tender_invites.id (inviteId FK) prevents
        // duplicate inserts if two concurrent requests both reach this branch.
        const [inserted] = await tx
          .insert(tendersTable)
          .values({
            inviteId,
            projectId: lockedInvite.project_id,
            installerApplicationId: app.id,
            isDraft: false,
            submittedAt: now,
            ...fields,
          })
          .returning();
        result = inserted;
      }

      // 4. Advance invite status inside the same transaction — atomic with the tender write
      await tx
        .update(tenderInvitesTable)
        .set({ status: "Submitted", respondedAt: now })
        .where(eq(tenderInvitesTable.id, inviteId));

      return result;
    });
  } catch (err: unknown) {
    const e = err as { statusCode?: number; message?: string; alreadySubmitted?: boolean };
    if (e.statusCode === 409) {
      res.status(409).json({ error: e.message ?? "Tender already submitted", alreadySubmitted: true });
      return;
    }
    if (e.statusCode === 404) {
      res.status(404).json({ error: e.message ?? "Not found" });
      return;
    }
    if (e.statusCode === 400) {
      res.status(400).json({ error: e.message ?? "Bad request" });
      return;
    }
    logger.error({ err }, "Unexpected error in tender submit");
    res.status(500).json({ error: "Internal server error" });
    return;
  }

  // Return only safe fields — never adminComparisonNotes
  res.status(200).json({
    id: tender.id,
    inviteId: tender.inviteId,
    isDraft: false,
    totalAmountExclVat: tender.totalAmountExclVat,
    submittedAt: tender.submittedAt,
  });
});

// ── PATCH /installer-portal/invitations/:inviteId/tender ─────────────────────
// Updates an existing draft tender. Does not change submission state.
// To submit, use POST /tender/submit instead.
router.patch("/installer-portal/invitations/:inviteId/tender", requireAuth, async (req, res): Promise<void> => {
  const clerkUserId = getAuth(req)?.userId;
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const app = await getInstallerApp(clerkUserId);
  if (!app) { res.status(404).json({ error: "No installer application linked" }); return; }
  if (app.status !== "Approved") { res.status(403).json({ error: "Account not approved" }); return; }

  const inviteId = parseId(req.params.inviteId);
  if (isNaN(inviteId)) { res.status(400).json({ error: "Invalid inviteId" }); return; }

  const [invite] = await db
    .select()
    .from(tenderInvitesTable)
    .where(and(
      eq(tenderInvitesTable.id, inviteId),
      eq(tenderInvitesTable.installerApplicationId, app.id),
    ));
  if (!invite) { res.status(404).json({ error: "Invitation not found" }); return; }

  if (invite.tenderDeadline && new Date() > invite.tenderDeadline) {
    res.status(400).json({ error: "Tender deadline has passed — cannot update" });
    return;
  }
  if (["Awarded", "Unsuccessful", "Declined"].includes(invite.status)) {
    res.status(400).json({ error: `Cannot update tender: invitation is ${invite.status}` });
    return;
  }

  const [existing] = await db
    .select({ id: tendersTable.id, isDraft: tendersTable.isDraft })
    .from(tendersTable)
    .where(eq(tendersTable.inviteId, inviteId));
  if (!existing) { res.status(404).json({ error: "No tender found — use POST to create first" }); return; }

  if (!existing.isDraft) {
    res.status(403).json({
      error: "Tender has already been submitted and cannot be edited. Contact Procura to request an amendment.",
    });
    return;
  }

  const fields = extractTenderFields(req.body);

  const [updated] = await db
    .update(tendersTable)
    .set(fields)
    .where(eq(tendersTable.id, existing.id))
    .returning();

  res.json({
    id: updated.id,
    inviteId: updated.inviteId,
    isDraft: updated.isDraft,
    totalAmountExclVat: updated.totalAmountExclVat,
    submittedAt: updated.submittedAt,
  });
});

// ── Shared field extractor (keeps routes DRY) ─────────────────────────────────
function extractTenderFields(body: Record<string, unknown>) {
  const {
    totalAmountExclVat, vatTreatment, vatExplanation,
    labourTotal, equipmentTotal, commercialBreakdown,
    proposedStartDate, proposedCommissioningDate,
    installationDurationDays, leadTimeWeeks,
    scopeInclusions, scopeExclusions, assumptions,
    paymentTerms,
    workmanshipWarrantyYears, additionalWarrantyDetails,
    installerNotes, tenderValidUntil,
  } = body;

  const patch: Record<string, unknown> = {};
  if (totalAmountExclVat !== undefined) patch.totalAmountExclVat = parseFloat(String(totalAmountExclVat));
  if (vatTreatment !== undefined) patch.vatTreatment = vatTreatment;
  if (vatExplanation !== undefined) patch.vatExplanation = vatExplanation;
  if (labourTotal !== undefined) patch.labourTotal = labourTotal !== null && labourTotal !== "" ? parseFloat(String(labourTotal)) : null;
  if (equipmentTotal !== undefined) patch.equipmentTotal = equipmentTotal !== null && equipmentTotal !== "" ? parseFloat(String(equipmentTotal)) : null;
  if (commercialBreakdown !== undefined) patch.commercialBreakdown = typeof commercialBreakdown === "string" ? commercialBreakdown : JSON.stringify(commercialBreakdown);
  if (proposedStartDate !== undefined) patch.proposedStartDate = proposedStartDate;
  if (proposedCommissioningDate !== undefined) patch.proposedCommissioningDate = proposedCommissioningDate;
  if (installationDurationDays !== undefined) patch.installationDurationDays = installationDurationDays !== null && installationDurationDays !== "" ? parseInt(String(installationDurationDays), 10) : null;
  if (leadTimeWeeks !== undefined) patch.leadTimeWeeks = leadTimeWeeks !== null && leadTimeWeeks !== "" ? parseInt(String(leadTimeWeeks), 10) : null;
  if (scopeInclusions !== undefined) patch.scopeInclusions = scopeInclusions;
  if (scopeExclusions !== undefined) patch.scopeExclusions = scopeExclusions;
  if (assumptions !== undefined) patch.assumptions = assumptions;
  if (paymentTerms !== undefined) patch.paymentTerms = paymentTerms;
  if (workmanshipWarrantyYears !== undefined) patch.workmanshipWarrantyYears = workmanshipWarrantyYears !== null && workmanshipWarrantyYears !== "" ? parseInt(String(workmanshipWarrantyYears), 10) : null;
  if (additionalWarrantyDetails !== undefined) patch.additionalWarrantyDetails = additionalWarrantyDetails;
  if (installerNotes !== undefined) patch.installerNotes = installerNotes;
  if (tenderValidUntil !== undefined) patch.tenderValidUntil = tenderValidUntil;
  return patch;
}

export default router;
