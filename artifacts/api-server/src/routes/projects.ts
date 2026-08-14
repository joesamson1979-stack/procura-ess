import { Router, type IRouter } from "express";
import { eq, sql, desc, ne, inArray, and } from "drizzle-orm";
import {
  sendEmail,
  tenderInvitationEmail,
  awardWinnerEmail,
  awardUnsuccessfulEmail,
  awardCustomerEmail,
} from "../lib/email";
import { logger } from "../lib/logger";
import {
  db,
  projectsTable,
  tenderInvitesTable,
  tendersTable,
  installerApplicationsTable,
  rfqsTable,
} from "@workspace/db";
import { requireAdminAuth } from "../lib/auth";
import { createFeeEvent } from "../lib/opportunity-fee";
import { randomUUID } from "crypto";

const router: IRouter = Router();

// Ensure project sequence
async function ensureProjectSequence(): Promise<void> {
  await db.execute(
    sql`CREATE SEQUENCE IF NOT EXISTS project_number_seq START 1 INCREMENT 1`
  );
}
ensureProjectSequence().catch((err) =>
  console.error("[project-sequence] failed:", err)
);

function parseId(raw: string | string[]): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(s, 10);
}

// ─── Projects CRUD ──────────────────────────────────────────────────────────

// GET /projects — admin only
router.get("/projects", requireAdminAuth, async (req, res): Promise<void> => {
  const status = req.query.status as string | undefined;
  const rows = await db
    .select()
    .from(projectsTable)
    .orderBy(desc(projectsTable.createdAt));
  const filtered = status && status !== "All" ? rows.filter(r => r.status === status) : rows;

  // Attach rfq number for display
  const withRfq = await Promise.all(filtered.map(async p => {
    if (!p.rfqId) return { ...p, rfq: null };
    const [rfq] = await db
      .select({
        id: rfqsTable.id,
        rfqNumber: rfqsTable.rfqNumber,
        customerType: rfqsTable.customerType,
        requestedCapacityKwh: rfqsTable.requestedCapacityKwh,
      })
      .from(rfqsTable)
      .where(eq(rfqsTable.id, p.rfqId));
    return { ...p, rfq: rfq ?? null };
  }));

  res.json(withRfq);
});

// POST /projects — admin only
router.post("/projects", requireAdminAuth, async (req, res): Promise<void> => {
  const { company, contactName, email, ...rest } = req.body;
  if (!company || !contactName || !email) {
    res.status(400).json({ error: "company, contactName, and email are required" });
    return;
  }
  const result = await db.execute<{ seqVal: string }>(
    sql`SELECT nextval('project_number_seq') AS "seqVal"`
  );
  const seqVal = result.rows[0].seqVal;
  const seq = String(seqVal).padStart(4, "0");
  const year = new Date().getFullYear();
  const projectNumber = `PRJ-${year}-${seq}`;

  const [project] = await db
    .insert(projectsTable)
    .values({ projectNumber, company, contactName, email, ...rest, status: "Enquiry" })
    .returning();
  res.status(201).json(project);
});

// GET /projects/:id — admin only
router.get("/projects/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));
  if (!project) { res.status(404).json({ error: "Not found" }); return; }

  let rfq = null;
  if (project.rfqId) {
    const [r] = await db
      .select({
        id: rfqsTable.id,
        rfqNumber: rfqsTable.rfqNumber,
        customerType: rfqsTable.customerType,
        requestedCapacityKwh: rfqsTable.requestedCapacityKwh,
      })
      .from(rfqsTable)
      .where(eq(rfqsTable.id, project.rfqId));
    rfq = r ?? null;
  }

  res.json({ ...project, rfq });
});

// PATCH /projects/:id — admin only
router.patch("/projects/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const {
    status, title, municipality, projectType, customerType, requestedCapacityKwh,
    targetInstallationDate, packageNotes, adminNotes, customerNotes,
  } = req.body;

  const patch: Record<string, unknown> = {};
  if (status !== undefined) patch.status = status;
  if (title !== undefined) patch.title = title;
  if (municipality !== undefined) patch.municipality = municipality;
  if (projectType !== undefined) patch.projectType = projectType;
  if (customerType !== undefined) patch.customerType = customerType;
  if (requestedCapacityKwh !== undefined) patch.requestedCapacityKwh = requestedCapacityKwh;
  if (targetInstallationDate !== undefined) patch.targetInstallationDate = targetInstallationDate;
  if (packageNotes !== undefined) patch.packageNotes = packageNotes;
  if (adminNotes !== undefined) patch.adminNotes = adminNotes;
  if (customerNotes !== undefined) patch.customerNotes = customerNotes;

  if (Object.keys(patch).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [updated] = await db
    .update(projectsTable)
    .set(patch)
    .where(eq(projectsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

// ─── Invitations ─────────────────────────────────────────────────────────────

// GET /projects/:id/invitations — admin only
router.get("/projects/:id/invitations", requireAdminAuth, async (req, res): Promise<void> => {
  const projectId = parseId(req.params.id);
  if (isNaN(projectId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const invites = await db
    .select()
    .from(tenderInvitesTable)
    .where(eq(tenderInvitesTable.projectId, projectId))
    .orderBy(tenderInvitesTable.createdAt);

  const withCompany = await Promise.all(invites.map(async inv => {
    const [app] = await db
      .select({ companyName: installerApplicationsTable.companyName })
      .from(installerApplicationsTable)
      .where(eq(installerApplicationsTable.id, inv.installerApplicationId));
    return { ...inv, companyName: app?.companyName ?? null };
  }));

  res.json(withCompany);
});

// POST /projects/:id/invitations — admin only
router.post("/projects/:id/invitations", requireAdminAuth, async (req, res): Promise<void> => {
  const projectId = parseId(req.params.id);
  if (isNaN(projectId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { installerApplicationId, tenderDeadline } = req.body;
  if (!installerApplicationId) {
    res.status(400).json({ error: "installerApplicationId is required" });
    return;
  }

  const [app] = await db
    .select()
    .from(installerApplicationsTable)
    .where(eq(installerApplicationsTable.id, parseInt(String(installerApplicationId), 10)));
  if (!app) { res.status(404).json({ error: "Installer application not found" }); return; }
  if (app.status !== "Approved") {
    res.status(400).json({ error: "Installer application is not Approved" });
    return;
  }

  const [project] = await db
    .select({ id: projectsTable.id })
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId));
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }

  const inviteToken = randomUUID();

  const [invite] = await db
    .insert(tenderInvitesTable)
    .values({
      projectId,
      installerApplicationId: app.id,
      inviteToken,
      tenderDeadline: tenderDeadline ? new Date(tenderDeadline) : undefined,
      sentAt: new Date(),
      status: "Invited",
    })
    .returning();

  // Record the opportunity fee event (idempotent; errors caught internally — never blocks)
  if (invite) {
    await createFeeEvent({
      projectId,
      invitationId:           invite.id,
      installerApplicationId: app.id,
      triggeredBy:            "invite_dispatch",
    });
  }

  // Send tender invitation email — fire-and-forget; never blocks the response
  if (invite && app.email) {
    const [proj] = await db
      .select({ projectNumber: projectsTable.projectNumber, projectType: projectsTable.projectType, municipality: projectsTable.municipality })
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    const portalUrl = `${process.env["FRONTEND_URL"] ?? "https://procuraess.fi"}/installer/portal`;
    void sendEmail(tenderInvitationEmail({
      installerCompanyName: app.companyName,
      installerEmail: app.email,
      projectNumber: proj?.projectNumber ?? `PRJ-${projectId}`,
      projectType: proj?.projectType ?? undefined,
      municipality: proj?.municipality ?? undefined,
      deadline: tenderDeadline ?? undefined,
      portalUrl,
    }));
  }

  res.status(201).json(invite);
});

// ─── Tenders (admin view — full data including sealed fields) ─────────────

// GET /projects/:id/tenders — admin only
router.get("/projects/:id/tenders", requireAdminAuth, async (req, res): Promise<void> => {
  const projectId = parseId(req.params.id);
  if (isNaN(projectId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const tenderRows = await db
    .select()
    .from(tendersTable)
    .where(eq(tendersTable.projectId, projectId))
    .orderBy(tendersTable.totalAmountExclVat);

  res.json(tenderRows);
});

// PATCH /projects/:id/tenders/:tenderId — admin only (update comparison notes)
router.patch("/projects/:id/tenders/:tenderId", requireAdminAuth, async (req, res): Promise<void> => {
  const tenderId = parseId(req.params.tenderId);
  if (isNaN(tenderId)) { res.status(400).json({ error: "Invalid tenderId" }); return; }

  const { adminComparisonNotes } = req.body;
  if (adminComparisonNotes === undefined) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [updated] = await db
    .update(tendersTable)
    .set({ adminComparisonNotes })
    .where(eq(tendersTable.id, tenderId))
    .returning();
  if (!updated) { res.status(404).json({ error: "Tender not found" }); return; }
  res.json(updated);
});

// ─── Award notifications (fire-and-forget, post-commit) ──────────────────────
//
// Called after the DB transaction commits and the HTTP response is sent.
// NEVER throws to the caller — all errors are caught and logged internally.
// NEVER exposes: competing prices, winner identity to unsuccessful installers,
// admin notes, comparison notes, supplier costs, margins, or any other
// sealed-tender data.
// ONLY emails installers who submitted a completed tender (isDraft = false).
// Customer email is sent only when a valid project email address is on record.

async function sendAwardNotifications(opts: {
  projectId: number;
  winningInviteId: number;
  winnerInstallerApplicationId: number;
}): Promise<void> {
  const PORTAL_BASE = process.env["FRONTEND_URL"] ?? "https://procuraess.fi";

  // ── 1. Fetch project data for display fields + customer email ─────────────
  const [project] = await db
    .select({
      projectNumber: projectsTable.projectNumber,
      projectType:   projectsTable.projectType,
      municipality:  projectsTable.municipality,
      contactName:   projectsTable.contactName,
      email:         projectsTable.email,
    })
    .from(projectsTable)
    .where(eq(projectsTable.id, opts.projectId));

  const projectDisplay = {
    projectNumber: project?.projectNumber ?? `PRJ-${opts.projectId}`,
    projectType:   project?.projectType   ?? undefined,
    municipality:  project?.municipality  ?? undefined,
  };

  // ── 2. Fetch winning installer application data ───────────────────────────
  const [winnerApp] = await db
    .select({
      companyName: installerApplicationsTable.companyName,
      email:       installerApplicationsTable.email,
    })
    .from(installerApplicationsTable)
    .where(eq(installerApplicationsTable.id, opts.winnerInstallerApplicationId));

  // ── 3. Fetch unsuccessful installers who submitted a completed tender ──────
  // Only contact those who actually submitted (isDraft=false) — those who were
  // merely invited, accepted, or declined receive no outcome notification.
  const unsuccessfulSubmitters = await db
    .select({
      companyName: installerApplicationsTable.companyName,
      email:       installerApplicationsTable.email,
    })
    .from(tenderInvitesTable)
    .innerJoin(
      tendersTable,
      and(
        eq(tendersTable.inviteId, tenderInvitesTable.id),
        eq(tendersTable.isDraft, false),
      )
    )
    .innerJoin(
      installerApplicationsTable,
      eq(installerApplicationsTable.id, tenderInvitesTable.installerApplicationId),
    )
    .where(
      and(
        eq(tenderInvitesTable.projectId, opts.projectId),
        eq(tenderInvitesTable.status, "Unsuccessful"),
        ne(tenderInvitesTable.id, opts.winningInviteId),
      )
    );

  // ── 4. Build send list ────────────────────────────────────────────────────
  const sends: Promise<boolean>[] = [];

  // Winner installer
  if (winnerApp?.email) {
    sends.push(sendEmail(awardWinnerEmail({
      installerCompanyName: winnerApp.companyName,
      installerEmail:       winnerApp.email,
      portalUrl:            `${PORTAL_BASE}/installer/portal`,
      ...projectDisplay,
    })));
  } else {
    logger.warn(
      { projectId: opts.projectId },
      "[award-notifications] winner installer has no email address — award email skipped"
    );
  }

  // Unsuccessful submitters
  for (const app of unsuccessfulSubmitters) {
    if (app.email) {
      sends.push(sendEmail(awardUnsuccessfulEmail({
        installerCompanyName: app.companyName,
        installerEmail:       app.email,
        portalUrl:            `${PORTAL_BASE}/installer/portal`,
        ...projectDisplay,
      })));
    }
  }

  // Customer — only when a project email is on record
  if (project?.email) {
    sends.push(sendEmail(awardCustomerEmail({
      customerName:  project.contactName ?? "there",
      customerEmail: project.email,
      portalUrl:     `${PORTAL_BASE}/portal`,
      ...projectDisplay,
    })));
  }

  if (sends.length === 0) {
    logger.warn(
      { projectId: opts.projectId },
      "[award-notifications] no recipients resolved — no award emails sent"
    );
    return;
  }

  // ── 5. Dispatch all sends concurrently; log outcome ───────────────────────
  const results = await Promise.allSettled(sends);
  const delivered = results.filter(r => r.status === "fulfilled" && r.value).length;
  const skipped   = results.filter(r => r.status === "fulfilled" && !r.value).length;
  const errored   = results.filter(r => r.status === "rejected").length;

  if (errored > 0 || skipped > 0) {
    logger.warn(
      { projectId: opts.projectId, delivered, skipped, errored, total: sends.length },
      "[award-notifications] one or more award emails were skipped or failed"
    );
  } else {
    logger.info(
      { projectId: opts.projectId, delivered, total: sends.length },
      "[award-notifications] all award emails dispatched successfully"
    );
  }
}

// ─── Award ────────────────────────────────────────────────────────────────────

// POST /projects/:id/award — admin only
// Wrapped in a transaction with row-level locking to prevent concurrent double-award.
router.post("/projects/:id/award", requireAdminAuth, async (req, res): Promise<void> => {
  const projectId = parseId(req.params.id);
  if (isNaN(projectId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { winningInviteId, adminAwardNote } = req.body;
  if (!winningInviteId) {
    res.status(400).json({ error: "winningInviteId is required" });
    return;
  }
  const winningInviteIdInt = parseInt(String(winningInviteId), 10);

  try {
    const result = await db.transaction(async (tx) => {
      // Lock the winning invite row so concurrent requests queue behind this one
      const lockResult = await tx.execute<{
        id: number; project_id: number; status: string; installer_application_id: number;
      }>(
        sql`SELECT id, project_id, status, installer_application_id
            FROM tender_invites
            WHERE id = ${winningInviteIdInt}
            FOR UPDATE`
      );
      const lockedInvite = lockResult.rows[0];
      if (!lockedInvite || lockedInvite.project_id !== projectId) {
        throw Object.assign(new Error("Invite not found on this project"), { statusCode: 400 });
      }
      if (lockedInvite.status !== "Submitted") {
        throw Object.assign(new Error(
          `Cannot award: invitation status is "${lockedInvite.status}". Only Submitted invitations can be awarded.`
        ), { statusCode: 400 });
      }

      // Mark winner Awarded
      await tx
        .update(tenderInvitesTable)
        .set({ status: "Awarded", respondedAt: new Date() })
        .where(eq(tenderInvitesTable.id, winningInviteIdInt));

      // Mark all other open invites for this project Unsuccessful in one query
      await tx
        .update(tenderInvitesTable)
        .set({ status: "Unsuccessful" })
        .where(
          sql`project_id = ${projectId}
              AND id <> ${winningInviteIdInt}
              AND status IN ('Submitted','Accepted','Invited')`
        );

      // Persist winner and advance project status
      await tx
        .update(projectsTable)
        .set({
          awardedInstallerApplicationId: lockedInvite.installer_application_id,
          awardedAt: new Date(),
          awardNotes: adminAwardNote ?? null,
          status: "AwaitingInstallation",
        })
        .where(eq(projectsTable.id, projectId));

      return {
        winningInviteId: winningInviteIdInt,
        winnerInstallerApplicationId: lockedInvite.installer_application_id,
      };
    });

    // Respond immediately — the award is committed; do not block on emails.
    res.json({ ok: true, winningInviteId: result.winningInviteId });

    // Fire-and-forget award notifications after the HTTP response is flushed.
    // A failure here NEVER affects the committed award transaction.
    setImmediate(() => {
      sendAwardNotifications({
        projectId,
        winningInviteId:              result.winningInviteId,
        winnerInstallerApplicationId: result.winnerInstallerApplicationId,
      }).catch((err: unknown) => {
        logger.warn(
          { projectId, msg: (err instanceof Error ? err.message : String(err)) },
          "[award-notifications] unexpected top-level error in notification dispatch"
        );
      });
    });

  } catch (err: any) {
    const status = err?.statusCode ?? 500;
    res.status(status).json({ error: err.message ?? "Award failed" });
  }
});

export default router;
