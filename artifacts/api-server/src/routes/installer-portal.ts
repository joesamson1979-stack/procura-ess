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
import { eq, and } from "drizzle-orm";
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
router.post("/installer-portal/invitations/:inviteId/tender/submit", requireAuth, async (req, res): Promise<void> => {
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
      error: `Cannot submit: invitation must be Accepted (current: ${invite.status})`,
    });
    return;
  }

  if (invite.tenderDeadline && new Date() > invite.tenderDeadline) {
    res.status(400).json({ error: "Tender deadline has passed" });
    return;
  }

  // totalAmountExclVat required for final submission
  const { totalAmountExclVat } = req.body;
  if (totalAmountExclVat === undefined || isNaN(parseFloat(String(totalAmountExclVat)))) {
    res.status(400).json({ error: "totalAmountExclVat is required to submit a tender" });
    return;
  }

  const fields = extractTenderFields(req.body);
  const now = new Date();

  const [existing] = await db
    .select({ id: tendersTable.id })
    .from(tendersTable)
    .where(eq(tendersTable.inviteId, inviteId));

  let tender;
  if (existing) {
    // Convert draft to submitted
    [tender] = await db
      .update(tendersTable)
      .set({ ...fields, isDraft: false, submittedAt: now })
      .where(eq(tendersTable.id, existing.id))
      .returning();
  } else {
    // Create and submit in one step
    [tender] = await db
      .insert(tendersTable)
      .values({
        inviteId,
        projectId: invite.projectId,
        installerApplicationId: app.id,
        isDraft: false,
        submittedAt: now,
        ...fields,
      })
      .returning();
  }

  // Advance invite status to Submitted
  await db
    .update(tenderInvitesTable)
    .set({ status: "Submitted", respondedAt: now })
    .where(eq(tenderInvitesTable.id, inviteId));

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
