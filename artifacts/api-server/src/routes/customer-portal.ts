/**
 * Customer portal routes — all behind Clerk authentication.
 *
 * Customers can view their own submitted RFQs, linked project statuses,
 * and save/restore in-progress RFQ form drafts.
 *
 * Pricing is NEVER exposed here — tender amounts, installer identities,
 * and quote financials are admin-only and installer-portal-only.
 */
import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import {
  db,
  rfqsTable,
  projectsTable,
  rfqDraftsTable,
} from "@workspace/db";
import { getAuth } from "@clerk/express";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

// ── GET /customer-portal/rfqs ─────────────────────────────────────────────
// Returns the authenticated customer's submitted RFQs with linked project status.
router.get("/customer-portal/rfqs", requireAuth, async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const rfqs = await db
    .select()
    .from(rfqsTable)
    .where(eq(rfqsTable.clerkUserId, userId))
    .orderBy(desc(rfqsTable.createdAt));

  const result = await Promise.all(rfqs.map(async rfq => {
    const [project] = await db
      .select({
        id: projectsTable.id,
        projectNumber: projectsTable.projectNumber,
        status: projectsTable.status,
        awardedAt: projectsTable.awardedAt,
      })
      .from(projectsTable)
      .where(eq(projectsTable.rfqId, rfq.id));

    return {
      id: rfq.id,
      rfqNumber: rfq.rfqNumber,
      status: rfq.status,
      projectType: rfq.projectType,
      customerType: rfq.customerType,
      municipality: rfq.municipality,
      createdAt: rfq.createdAt,
      surveyData: rfq.surveyData ? (() => { try { return JSON.parse(rfq.surveyData!); } catch { return null; } })() : null,
      project: project
        ? {
            id: project.id,
            projectNumber: project.projectNumber,
            status: project.status,
            awardedAt: project.awardedAt,
          }
        : null,
    };
  }));

  res.json(result);
});

// ── GET /customer-portal/draft/:type ─────────────────────────────────────
// Returns the saved draft for the given rfqType ('residential' | 'commercial').
router.get("/customer-portal/draft/:type", requireAuth, async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const rfqType = Array.isArray(req.params.type) ? req.params.type[0] : req.params.type;
  if (!["residential", "commercial"].includes(rfqType)) {
    res.status(400).json({ error: "type must be 'residential' or 'commercial'" });
    return;
  }

  const [draft] = await db
    .select()
    .from(rfqDraftsTable)
    .where(and(
      eq(rfqDraftsTable.clerkUserId, userId),
      eq(rfqDraftsTable.rfqType, rfqType),
    ));

  if (!draft) { res.status(404).json({ error: "No draft found" }); return; }

  let parsedData: unknown;
  try {
    parsedData = JSON.parse(draft.draftData);
  } catch {
    parsedData = null;
  }

  res.json({ draftData: parsedData, updatedAt: draft.updatedAt });
});

// ── PUT /customer-portal/draft/:type ─────────────────────────────────────
// Upserts the draft for the given rfqType. Body: { draftData: object }
router.put("/customer-portal/draft/:type", requireAuth, async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const rfqType = Array.isArray(req.params.type) ? req.params.type[0] : req.params.type;
  if (!["residential", "commercial"].includes(rfqType)) {
    res.status(400).json({ error: "type must be 'residential' or 'commercial'" });
    return;
  }

  const { draftData } = req.body;
  if (draftData === undefined) {
    res.status(400).json({ error: "draftData is required" });
    return;
  }

  const draftStr = typeof draftData === "string" ? draftData : JSON.stringify(draftData);

  // Upsert: update if exists, insert otherwise
  const [existing] = await db
    .select({ id: rfqDraftsTable.id })
    .from(rfqDraftsTable)
    .where(and(
      eq(rfqDraftsTable.clerkUserId, userId),
      eq(rfqDraftsTable.rfqType, rfqType),
    ));

  if (existing) {
    const [updated] = await db
      .update(rfqDraftsTable)
      .set({ draftData: draftStr })
      .where(eq(rfqDraftsTable.id, existing.id))
      .returning({ updatedAt: rfqDraftsTable.updatedAt });
    res.json({ ok: true, updatedAt: updated.updatedAt });
  } else {
    const [inserted] = await db
      .insert(rfqDraftsTable)
      .values({ clerkUserId: userId, rfqType, draftData: draftStr })
      .returning({ updatedAt: rfqDraftsTable.updatedAt });
    res.json({ ok: true, updatedAt: inserted.updatedAt });
  }
});

// ── DELETE /customer-portal/draft/:type ──────────────────────────────────
// Deletes the draft. Called automatically after successful RFQ submission.
router.delete("/customer-portal/draft/:type", requireAuth, async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const rfqType = Array.isArray(req.params.type) ? req.params.type[0] : req.params.type;
  if (!["residential", "commercial"].includes(rfqType)) {
    res.status(400).json({ error: "type must be 'residential' or 'commercial'" });
    return;
  }

  await db
    .delete(rfqDraftsTable)
    .where(and(
      eq(rfqDraftsTable.clerkUserId, userId),
      eq(rfqDraftsTable.rfqType, rfqType),
    ));

  res.json({ ok: true });
});

export default router;
