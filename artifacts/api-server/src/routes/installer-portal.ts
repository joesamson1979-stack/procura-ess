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
 * Only the installer's OWN submitted tender data is returned — and only as
 * an "already submitted" confirmation, never for comparison purposes.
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
import { or } from "drizzle-orm";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(s, 10);
}

/**
 * Finds the approved installer application for a given Clerk user.
 *
 * First tries a direct clerkUserId match. If not found, fetches the user's
 * primary email from Clerk and tries to match an approved application by email.
 * On a successful email match, writes the clerkUserId back to the application
 * so future lookups are instant (auto-linking on first portal sign-in).
 */
async function getInstallerApp(clerkUserId: string) {
  // 1. Fast path: direct clerkUserId match
  const [byClerk] = await db
    .select()
    .from(installerApplicationsTable)
    .where(eq(installerApplicationsTable.clerkUserId, clerkUserId));
  if (byClerk) return byClerk;

  // 2. Slow path: look up Clerk user's primary email, find any matching application.
  //    All statuses are returned so the portal can show the correct status banner
  //    (Pending → "Under Review", MoreInfoRequired → "Additional Info Needed", etc.).
  //    Auto-linking (writing clerkUserId) is deferred until the application is Approved
  //    so the unique clerk_user_id constraint is not prematurely consumed.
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

    // Auto-link only for Approved applications; all others can read their status
    // but the clerkUserId is written only once approval is confirmed.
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

// GET /installer-portal/me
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

// GET /installer-portal/invitations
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

    // Only return own tender, only safe fields
    let ownTender: { id: number; totalAmountExclVat: number; submittedAt: Date } | null = null;
    if (["Submitted", "Awarded", "Unsuccessful"].includes(inv.status)) {
      const [t] = await db
        .select({
          id: tendersTable.id,
          totalAmountExclVat: tendersTable.totalAmountExclVat,
          submittedAt: tendersTable.submittedAt,
        })
        .from(tendersTable)
        .where(eq(tendersTable.inviteId, inv.id));
      ownTender = t ?? null;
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

// PATCH /installer-portal/invitations/:inviteId — accept or decline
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

  // Enforce valid state transitions — installers cannot revert finalized states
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

// POST /installer-portal/invitations/:inviteId/tender — submit tender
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

  // Tender submission is only allowed from Accepted state.
  // Invited → must accept first; Declined/Awarded/Unsuccessful are terminal.
  if (invite.status !== "Accepted" && invite.status !== "Submitted") {
    res.status(400).json({
      error: `Cannot submit tender: invitation must be Accepted first (current status: ${invite.status})`,
    });
    return;
  }

  if (invite.tenderDeadline && new Date() > invite.tenderDeadline) {
    res.status(400).json({ error: "Tender deadline has passed" });
    return;
  }

  const { totalAmountExclVat } = req.body;
  if (totalAmountExclVat === undefined || isNaN(parseFloat(String(totalAmountExclVat)))) {
    res.status(400).json({ error: "totalAmountExclVat is required" });
    return;
  }

  const [existing] = await db
    .select({ id: tendersTable.id })
    .from(tendersTable)
    .where(eq(tendersTable.inviteId, inviteId));
  if (existing) {
    res.status(409).json({ error: "A tender already exists. Use PATCH to update." });
    return;
  }

  const {
    vatTreatment, vatExplanation,
    labourTotal, equipmentTotal,
    proposedStartDate, installationDurationDays, leadTimeWeeks,
    scopeInclusions, scopeExclusions, assumptions,
    workmanshipWarrantyYears, additionalWarrantyDetails,
    installerNotes, tenderValidUntil,
  } = req.body;

  const [tender] = await db
    .insert(tendersTable)
    .values({
      inviteId,
      projectId: invite.projectId,
      installerApplicationId: app.id,
      totalAmountExclVat: parseFloat(String(totalAmountExclVat)),
      vatTreatment: vatTreatment ?? "standard",
      vatExplanation: vatExplanation ?? null,
      labourTotal: labourTotal !== undefined ? parseFloat(String(labourTotal)) : null,
      equipmentTotal: equipmentTotal !== undefined ? parseFloat(String(equipmentTotal)) : null,
      proposedStartDate: proposedStartDate ?? null,
      installationDurationDays: installationDurationDays !== undefined ? parseInt(String(installationDurationDays), 10) : null,
      leadTimeWeeks: leadTimeWeeks !== undefined ? parseInt(String(leadTimeWeeks), 10) : null,
      scopeInclusions: scopeInclusions ?? null,
      scopeExclusions: scopeExclusions ?? null,
      assumptions: assumptions ?? null,
      workmanshipWarrantyYears: workmanshipWarrantyYears !== undefined ? parseInt(String(workmanshipWarrantyYears), 10) : null,
      additionalWarrantyDetails: additionalWarrantyDetails ?? null,
      installerNotes: installerNotes ?? null,
      tenderValidUntil: tenderValidUntil ?? null,
      submittedAt: new Date(),
    })
    .returning();

  await db
    .update(tenderInvitesTable)
    .set({ status: "Submitted", respondedAt: new Date() })
    .where(eq(tenderInvitesTable.id, inviteId));

  // Only return safe fields — never adminComparisonNotes
  res.status(201).json({
    id: tender.id,
    inviteId: tender.inviteId,
    totalAmountExclVat: tender.totalAmountExclVat,
    submittedAt: tender.submittedAt,
  });
});

// PATCH /installer-portal/invitations/:inviteId/tender — update own tender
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
    .select({ id: tendersTable.id })
    .from(tendersTable)
    .where(eq(tendersTable.inviteId, inviteId));
  if (!existing) { res.status(404).json({ error: "No tender found — submit first with POST" }); return; }

  const {
    totalAmountExclVat, vatTreatment, vatExplanation,
    labourTotal, equipmentTotal,
    proposedStartDate, installationDurationDays, leadTimeWeeks,
    scopeInclusions, scopeExclusions, assumptions,
    workmanshipWarrantyYears, additionalWarrantyDetails,
    installerNotes, tenderValidUntil,
  } = req.body;

  const patch: Record<string, unknown> = {};
  if (totalAmountExclVat !== undefined) patch.totalAmountExclVat = parseFloat(String(totalAmountExclVat));
  if (vatTreatment !== undefined) patch.vatTreatment = vatTreatment;
  if (vatExplanation !== undefined) patch.vatExplanation = vatExplanation;
  if (labourTotal !== undefined) patch.labourTotal = parseFloat(String(labourTotal));
  if (equipmentTotal !== undefined) patch.equipmentTotal = parseFloat(String(equipmentTotal));
  if (proposedStartDate !== undefined) patch.proposedStartDate = proposedStartDate;
  if (installationDurationDays !== undefined) patch.installationDurationDays = parseInt(String(installationDurationDays), 10);
  if (leadTimeWeeks !== undefined) patch.leadTimeWeeks = parseInt(String(leadTimeWeeks), 10);
  if (scopeInclusions !== undefined) patch.scopeInclusions = scopeInclusions;
  if (scopeExclusions !== undefined) patch.scopeExclusions = scopeExclusions;
  if (assumptions !== undefined) patch.assumptions = assumptions;
  if (workmanshipWarrantyYears !== undefined) patch.workmanshipWarrantyYears = parseInt(String(workmanshipWarrantyYears), 10);
  if (additionalWarrantyDetails !== undefined) patch.additionalWarrantyDetails = additionalWarrantyDetails;
  if (installerNotes !== undefined) patch.installerNotes = installerNotes;
  if (tenderValidUntil !== undefined) patch.tenderValidUntil = tenderValidUntil;
  patch.submittedAt = new Date();

  const [updated] = await db
    .update(tendersTable)
    .set(patch)
    .where(eq(tendersTable.id, existing.id))
    .returning();

  res.json({
    id: updated.id,
    inviteId: updated.inviteId,
    totalAmountExclVat: updated.totalAmountExclVat,
    submittedAt: updated.submittedAt,
  });
});

export default router;
