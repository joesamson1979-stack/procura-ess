import { Router, type IRouter, type Request, type Response } from "express";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import {
  db,
  editorialAuditEventsTable,
  editorialContactsTable,
  editorialContributorsTable,
  editorialOrganisationsTable,
  editorialOutreachTable,
  editorialResourcesTable,
  editorialRevisionsTable,
} from "@workspace/db";
import { requireAdminAuth } from "../lib/auth";
import {
  canTransition,
  CONTRIBUTION_STATUSES,
  isEditorialStatus,
  isPublicEditorialRecord,
  LINK_CLASSIFICATIONS,
  LINK_STATUSES,
  normalizeEditorialLinks,
  OUTREACH_STATUSES,
  validateHttpsUrl,
  validateSlug,
  validateText,
} from "../lib/editorial-policy";
import { queueIndexNow, submitIndexNow } from "../lib/indexnow";

const router: IRouter = Router();
const PUBLIC_STATUSES = ["approved", "published"] as const;

function record(req: Request): string {
  return req.user!.id;
}

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function idParam(req: Request): number | null {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function sendValidationError(res: Response, error: unknown): void {
  res.status(400).json({ error: error instanceof Error ? error.message : "Invalid request" });
}

function publicResource(row: typeof editorialResourcesTable.$inferSelect) {
  return {
    id: row.id, slug: row.slug, title: row.title, excerpt: row.excerpt, body: row.body,
    category: row.category, resourceType: row.resourceType,
    links: normalizeEditorialLinks(row.outboundLinks),
    disclosure: row.disclosure,
    status: row.status,
    publishedAt: row.publishedAt,
  };
}

function publicOrganisation(row: typeof editorialOrganisationsTable.$inferSelect) {
  return {
    id: row.id, slug: row.slug, name: row.name, summary: row.summary, body: row.body,
    websiteUrl: row.websiteUrl, disclosure: row.disclosure, status: row.status, publishedAt: row.publishedAt,
  };
}

function publicContributor(row: typeof editorialContributorsTable.$inferSelect) {
  return {
    id: row.id, slug: row.slug, displayName: row.displayName, roleTitle: row.roleTitle,
    bio: row.bio, expertise: row.expertise, websiteUrl: row.websiteUrl,
    disclosure: row.disclosure, status: row.status, publishedAt: row.publishedAt,
  };
}

async function audit(entityType: string, entityId: number, action: string, actorId: string, fromStatus?: string | null, toStatus?: string | null, metadata?: unknown) {
  await db.insert(editorialAuditEventsTable).values({ entityType, entityId, action, actorId, fromStatus, toStatus, metadata });
}

async function revision(entityType: string, entityId: number, actorId: string, snapshot: unknown, changeReason?: string) {
  await db.insert(editorialRevisionsTable).values({ entityType, entityId, changedBy: actorId, snapshot, changeReason });
}

async function transitionStatus(
  req: Request,
  res: Response,
  table: typeof editorialResourcesTable | typeof editorialOrganisationsTable | typeof editorialContributorsTable,
  entityType: string,
  id: number,
  next: string,
  current: { status: string; substantive: boolean },
): Promise<boolean> {
  if (!isEditorialStatus(next) || !canTransition(current.status as Parameters<typeof canTransition>[0], next)) {
    res.status(409).json({ error: `Invalid lifecycle transition from ${current.status} to ${next}` });
    return false;
  }
  if ((next === "approved" || next === "published") && !current.substantive) {
    res.status(422).json({ error: "Only substantive records can be approved or published" });
    return false;
  }
  const now = new Date();
  await db.update(table).set({
    status: next,
    reviewerId: record(req),
    reviewedAt: now,
    publishedAt: next === "published" ? now : null,
    updatedAt: now,
  } as never).where(eq(table.id, id));
  await audit(entityType, id, "lifecycle_transition", record(req), current.status, next);
  if (isPublicEditorialRecord(next, current.substantive) || isPublicEditorialRecord(current.status, current.substantive)) {
    queueIndexNow(`${entityType} lifecycle transition`, `${entityType}:${id}:${next}:${now.toISOString()}`);
  }
  return true;
}

// ── Public, intentionally allow-listed projections ───────────────────────────
router.get("/public/editorial/resources", async (_req, res): Promise<void> => {
  const rows = await db.select().from(editorialResourcesTable)
    .where(and(inArray(editorialResourcesTable.status, [...PUBLIC_STATUSES]), eq(editorialResourcesTable.substantive, true)))
    .orderBy(asc(editorialResourcesTable.title));
  res.json(rows.map(publicResource));
});

router.get("/public/editorial/resources/:slug", async (req, res): Promise<void> => {
  const [row] = await db.select().from(editorialResourcesTable)
    .where(and(eq(editorialResourcesTable.slug, req.params.slug), inArray(editorialResourcesTable.status, [...PUBLIC_STATUSES]), eq(editorialResourcesTable.substantive, true)));
  if (!row) { res.status(404).json({ error: "Resource not found" }); return; }
  res.json(publicResource(row));
});

router.get("/public/editorial/organisations", async (_req, res): Promise<void> => {
  const rows = await db.select().from(editorialOrganisationsTable)
    .where(and(inArray(editorialOrganisationsTable.status, [...PUBLIC_STATUSES]), eq(editorialOrganisationsTable.substantive, true)))
    .orderBy(asc(editorialOrganisationsTable.name));
  res.json(rows.map(publicOrganisation));
});

router.get("/public/editorial/organisations/:slug", async (req, res): Promise<void> => {
  const [row] = await db.select().from(editorialOrganisationsTable)
    .where(and(eq(editorialOrganisationsTable.slug, req.params.slug), inArray(editorialOrganisationsTable.status, [...PUBLIC_STATUSES]), eq(editorialOrganisationsTable.substantive, true)));
  if (!row) { res.status(404).json({ error: "Organisation not found" }); return; }
  res.json(publicOrganisation(row));
});

router.get("/public/editorial/contributors", async (_req, res): Promise<void> => {
  const rows = await db.select().from(editorialContributorsTable)
    .where(and(inArray(editorialContributorsTable.status, [...PUBLIC_STATUSES]), eq(editorialContributorsTable.substantive, true)))
    .orderBy(asc(editorialContributorsTable.displayName));
  res.json(rows.map(publicContributor));
});

router.get("/public/editorial/contributors/:slug", async (req, res): Promise<void> => {
  const [row] = await db.select().from(editorialContributorsTable)
    .where(and(eq(editorialContributorsTable.slug, req.params.slug), inArray(editorialContributorsTable.status, [...PUBLIC_STATUSES]), eq(editorialContributorsTable.substantive, true)));
  if (!row) { res.status(404).json({ error: "Contributor not found" }); return; }
  res.json(publicContributor(row));
});

// ── Admin overview and editorial content ──────────────────────────────────────
router.get("/admin/editorial/overview", requireAdminAuth, async (_req, res): Promise<void> => {
  const [resources, organisations, contributors, outreach] = await Promise.all([
    db.select().from(editorialResourcesTable).orderBy(desc(editorialResourcesTable.updatedAt)),
    db.select().from(editorialOrganisationsTable).orderBy(desc(editorialOrganisationsTable.updatedAt)),
    db.select().from(editorialContributorsTable).orderBy(desc(editorialContributorsTable.updatedAt)),
    db.select().from(editorialOutreachTable).orderBy(desc(editorialOutreachTable.updatedAt)),
  ]);
  res.json({ resources, organisations, contributors, outreach });
});

router.post("/admin/editorial/resources", requireAdminAuth, async (req, res): Promise<void> => {
  try {
    const body = asObject(req.body);
    const values = {
      slug: validateSlug(body.slug), title: validateText(body.title, "title", 180),
      excerpt: validateText(body.excerpt, "excerpt", 500), body: validateText(body.body, "body", 50000),
      category: validateText(body.category ?? "Professional guidance", "category", 100),
      resourceType: validateText(body.resourceType ?? "guide", "resourceType", 60),
      substantive: body.substantive === true, verificationNote: body.verificationNote == null ? null : validateText(body.verificationNote, "verificationNote", 2000),
      disclosure: body.disclosure == null ? null : validateText(body.disclosure, "disclosure", 1000),
      outboundLinks: normalizeEditorialLinks(body.outboundLinks),
      createdBy: record(req),
    };
    const [row] = await db.insert(editorialResourcesTable).values(values).returning();
    await audit("resource", row.id, "created", record(req), null, row.status);
    res.status(201).json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.patch("/admin/editorial/resources/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = idParam(req); if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  const [existing] = await db.select().from(editorialResourcesTable).where(eq(editorialResourcesTable.id, id));
  if (!existing) { res.status(404).json({ error: "Resource not found" }); return; }
  try {
    const body = asObject(req.body);
    if (body.status !== undefined) {
      if (!await transitionStatus(req, res, editorialResourcesTable, "resource", id, String(body.status), existing)) return;
    }
    const updates: Record<string, unknown> = {};
    for (const field of ["title", "excerpt", "body", "category", "resourceType", "verificationNote", "disclosure"] as const) {
      if (body[field] !== undefined) updates[field] = body[field] == null ? null : validateText(body[field], field, field === "body" ? 50000 : 2000);
    }
    if (body.slug !== undefined) updates.slug = validateSlug(body.slug);
    if (body.substantive !== undefined) updates.substantive = body.substantive === true;
    if (body.outboundLinks !== undefined) updates.outboundLinks = normalizeEditorialLinks(body.outboundLinks);
    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date();
      const [row] = await db.update(editorialResourcesTable).set(updates).where(eq(editorialResourcesTable.id, id)).returning();
      await revision("resource", id, record(req), row, typeof body.changeReason === "string" ? body.changeReason : undefined);
      await audit("resource", id, "content_updated", record(req), existing.status, row.status);
      if (isPublicEditorialRecord(row.status, row.substantive) || isPublicEditorialRecord(existing.status, existing.substantive)) {
        queueIndexNow("resource content updated", `resource:${id}:${row.updatedAt.toISOString()}`);
      }
      res.json(row); return;
    }
    const [row] = await db.select().from(editorialResourcesTable).where(eq(editorialResourcesTable.id, id));
    res.json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.get("/admin/editorial/resources", requireAdminAuth, async (_req, res): Promise<void> => {
  res.json(await db.select().from(editorialResourcesTable).orderBy(desc(editorialResourcesTable.updatedAt)));
});

// ── Admin organisation and contributor profiles ───────────────────────────────
router.post("/admin/editorial/organisations", requireAdminAuth, async (req, res): Promise<void> => {
  try {
    const body = asObject(req.body);
    const [row] = await db.insert(editorialOrganisationsTable).values({
      slug: validateSlug(body.slug), name: validateText(body.name, "name", 180),
      summary: validateText(body.summary, "summary", 500), body: validateText(body.body, "body", 30000),
      websiteUrl: validateHttpsUrl(body.websiteUrl, "websiteUrl"),
      substantive: body.substantive === true,
      verificationNote: body.verificationNote == null ? null : validateText(body.verificationNote, "verificationNote", 2000),
      disclosure: body.disclosure == null ? null : validateText(body.disclosure, "disclosure", 1000),
      createdBy: record(req),
    }).returning();
    await audit("organisation", row.id, "created", record(req), null, row.status);
    res.status(201).json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.patch("/admin/editorial/organisations/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = idParam(req); if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  const [existing] = await db.select().from(editorialOrganisationsTable).where(eq(editorialOrganisationsTable.id, id));
  if (!existing) { res.status(404).json({ error: "Organisation not found" }); return; }
  try {
    const body = asObject(req.body);
    if (body.status !== undefined && !await transitionStatus(req, res, editorialOrganisationsTable, "organisation", id, String(body.status), existing)) return;
    const updates: Record<string, unknown> = {};
    for (const field of ["name", "summary", "body", "verificationNote", "disclosure"] as const) {
      if (body[field] !== undefined) updates[field] = body[field] == null ? null : validateText(body[field], field, field === "body" ? 30000 : 2000);
    }
    if (body.slug !== undefined) updates.slug = validateSlug(body.slug);
    if (body.websiteUrl !== undefined) updates.websiteUrl = validateHttpsUrl(body.websiteUrl, "websiteUrl");
    if (body.substantive !== undefined) updates.substantive = body.substantive === true;
    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date();
      const [row] = await db.update(editorialOrganisationsTable).set(updates).where(eq(editorialOrganisationsTable.id, id)).returning();
      await revision("organisation", id, record(req), row, typeof body.changeReason === "string" ? body.changeReason : undefined);
      await audit("organisation", id, "content_updated", record(req), existing.status, row.status);
      if (isPublicEditorialRecord(row.status, row.substantive) || isPublicEditorialRecord(existing.status, existing.substantive)) queueIndexNow("organisation updated", `organisation:${id}:${row.updatedAt.toISOString()}`);
      res.json(row); return;
    }
    const [row] = await db.select().from(editorialOrganisationsTable).where(eq(editorialOrganisationsTable.id, id)); res.json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.get("/admin/editorial/organisations", requireAdminAuth, async (_req, res): Promise<void> => {
  res.json(await db.select().from(editorialOrganisationsTable).orderBy(desc(editorialOrganisationsTable.updatedAt)));
});

router.post("/admin/editorial/contributors", requireAdminAuth, async (req, res): Promise<void> => {
  try {
    const body = asObject(req.body);
    const [row] = await db.insert(editorialContributorsTable).values({
      slug: validateSlug(body.slug), displayName: validateText(body.displayName, "displayName", 180),
      roleTitle: validateText(body.roleTitle, "roleTitle", 180), bio: validateText(body.bio, "bio", 30000),
      expertise: validateText(body.expertise, "expertise", 1000), websiteUrl: validateHttpsUrl(body.websiteUrl, "websiteUrl"),
      substantive: body.substantive === true,
      verificationNote: body.verificationNote == null ? null : validateText(body.verificationNote, "verificationNote", 2000),
      disclosure: body.disclosure == null ? null : validateText(body.disclosure, "disclosure", 1000),
      createdBy: record(req),
    }).returning();
    await audit("contributor", row.id, "created", record(req), null, row.status); res.status(201).json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.patch("/admin/editorial/contributors/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = idParam(req); if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  const [existing] = await db.select().from(editorialContributorsTable).where(eq(editorialContributorsTable.id, id));
  if (!existing) { res.status(404).json({ error: "Contributor not found" }); return; }
  try {
    const body = asObject(req.body);
    if (body.status !== undefined && !await transitionStatus(req, res, editorialContributorsTable, "contributor", id, String(body.status), existing)) return;
    const updates: Record<string, unknown> = {};
    for (const field of ["displayName", "roleTitle", "bio", "expertise", "verificationNote", "disclosure"] as const) {
      if (body[field] !== undefined) updates[field] = body[field] == null ? null : validateText(body[field], field, field === "bio" ? 30000 : 2000);
    }
    if (body.slug !== undefined) updates.slug = validateSlug(body.slug);
    if (body.websiteUrl !== undefined) updates.websiteUrl = validateHttpsUrl(body.websiteUrl, "websiteUrl");
    if (body.substantive !== undefined) updates.substantive = body.substantive === true;
    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date();
      const [row] = await db.update(editorialContributorsTable).set(updates).where(eq(editorialContributorsTable.id, id)).returning();
      await revision("contributor", id, record(req), row, typeof body.changeReason === "string" ? body.changeReason : undefined);
      await audit("contributor", id, "content_updated", record(req), existing.status, row.status);
      if (isPublicEditorialRecord(row.status, row.substantive) || isPublicEditorialRecord(existing.status, existing.substantive)) queueIndexNow("contributor updated", `contributor:${id}:${row.updatedAt.toISOString()}`);
      res.json(row); return;
    }
    const [row] = await db.select().from(editorialContributorsTable).where(eq(editorialContributorsTable.id, id)); res.json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.get("/admin/editorial/contributors", requireAdminAuth, async (_req, res): Promise<void> => {
  res.json(await db.select().from(editorialContributorsTable).orderBy(desc(editorialContributorsTable.updatedAt)));
});

// ── Private contacts and outreach ────────────────────────────────────────────
router.get("/admin/editorial/contacts", requireAdminAuth, async (_req, res): Promise<void> => {
  res.json(await db.select().from(editorialContactsTable).orderBy(desc(editorialContactsTable.updatedAt)));
});

router.post("/admin/editorial/contacts", requireAdminAuth, async (req, res): Promise<void> => {
  try {
    const body = asObject(req.body);
    const [row] = await db.insert(editorialContactsTable).values({
      organisationId: typeof body.organisationId === "number" ? body.organisationId : null,
      name: validateText(body.name, "name", 180), email: validateText(body.email, "email", 320),
      roleTitle: body.roleTitle == null ? null : validateText(body.roleTitle, "roleTitle", 180),
      lawfulBasis: validateText(body.lawfulBasis, "lawfulBasis", 200),
      consentAt: body.consentAt ? new Date(String(body.consentAt)) : null,
      notes: body.notes == null ? null : validateText(body.notes, "notes", 10000),
      createdBy: record(req),
    }).returning();
    await audit("contact", row.id, "created", record(req)); res.status(201).json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.get("/admin/editorial/outreach", requireAdminAuth, async (_req, res): Promise<void> => {
  res.json(await db.select().from(editorialOutreachTable).orderBy(desc(editorialOutreachTable.updatedAt)));
});

router.post("/admin/editorial/outreach", requireAdminAuth, async (req, res): Promise<void> => {
  try {
    const body = asObject(req.body);
    const outreachStatus = String(body.outreachStatus ?? "planned");
    const contributionStatus = String(body.contributionStatus ?? "not_discussed");
    const linkClassification = String(body.linkClassification ?? "editorial");
    if (!(OUTREACH_STATUSES as readonly string[]).includes(outreachStatus)) throw new Error("outreachStatus is invalid");
    if (!(CONTRIBUTION_STATUSES as readonly string[]).includes(contributionStatus)) throw new Error("contributionStatus is invalid");
    if (!(LINK_CLASSIFICATIONS as readonly string[]).includes(linkClassification) || linkClassification === "rejected" || linkClassification === "unsafe") throw new Error("linkClassification is invalid");
    const disclosure = body.disclosure == null ? null : validateText(body.disclosure, "disclosure", 1000);
    if ((linkClassification === "sponsored" || linkClassification === "affiliate") && !disclosure) throw new Error("Sponsored and affiliate outreach requires a disclosure");
    const [row] = await db.insert(editorialOutreachTable).values({
      contactId: typeof body.contactId === "number" ? body.contactId : null,
      targetType: validateText(body.targetType ?? "content", "targetType", 60),
      targetResourceId: typeof body.targetResourceId === "number" ? body.targetResourceId : null,
      targetTitle: validateText(body.targetTitle, "targetTitle", 240),
      targetUrl: validateHttpsUrl(body.targetUrl, "targetUrl"),
      assetType: validateText(body.assetType ?? "editorial_resource", "assetType", 80),
      outreachStatus, followUpDate: body.followUpDate == null ? null : String(body.followUpDate),
      contributionStatus, earnedCoverageUrl: validateHttpsUrl(body.earnedCoverageUrl, "earnedCoverageUrl"),
      linkStatus: (LINK_STATUSES as readonly string[]).includes(String(body.linkStatus ?? "unknown")) ? String(body.linkStatus ?? "unknown") : (() => { throw new Error("linkStatus is invalid"); })(),
      linkClassification, disclosure, notes: body.notes == null ? null : validateText(body.notes, "notes", 10000),
      reviewerId: body.reviewerId == null ? null : validateText(body.reviewerId, "reviewerId", 200),
      createdBy: record(req),
    }).returning();
    await audit("outreach", row.id, "created", record(req)); res.status(201).json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.patch("/admin/editorial/outreach/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = idParam(req); if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  const [existing] = await db.select().from(editorialOutreachTable).where(eq(editorialOutreachTable.id, id));
  if (!existing) { res.status(404).json({ error: "Outreach record not found" }); return; }
  try {
    const body = asObject(req.body); const updates: Record<string, unknown> = {};
    for (const field of ["outreachStatus", "contributionStatus", "linkStatus", "linkClassification"] as const) {
      if (body[field] !== undefined) updates[field] = String(body[field]);
    }
    if (updates.outreachStatus && !(OUTREACH_STATUSES as readonly string[]).includes(String(updates.outreachStatus))) throw new Error("outreachStatus is invalid");
    if (updates.contributionStatus && !(CONTRIBUTION_STATUSES as readonly string[]).includes(String(updates.contributionStatus))) throw new Error("contributionStatus is invalid");
    if (updates.linkStatus && !(LINK_STATUSES as readonly string[]).includes(String(updates.linkStatus))) throw new Error("linkStatus is invalid");
    if (updates.linkClassification && (!(LINK_CLASSIFICATIONS as readonly string[]).includes(String(updates.linkClassification)) || ["rejected", "unsafe"].includes(String(updates.linkClassification)))) throw new Error("linkClassification is invalid");
    for (const field of ["targetTitle", "targetType", "assetType", "notes", "disclosure"] as const) if (body[field] !== undefined) updates[field] = body[field] == null ? null : validateText(body[field], field, 10000);
    for (const field of ["targetUrl", "earnedCoverageUrl"] as const) if (body[field] !== undefined) updates[field] = validateHttpsUrl(body[field], field);
    if (body.followUpDate !== undefined) updates.followUpDate = body.followUpDate == null ? null : String(body.followUpDate);
    if (updates.linkClassification && ["sponsored", "affiliate"].includes(String(updates.linkClassification)) && !updates.disclosure && !existing.disclosure) throw new Error("Sponsored and affiliate outreach requires a disclosure");
    updates.updatedAt = new Date();
    const [row] = await db.update(editorialOutreachTable).set(updates).where(eq(editorialOutreachTable.id, id)).returning();
    await revision("outreach", id, record(req), row, typeof body.changeReason === "string" ? body.changeReason : undefined);
    await audit("outreach", id, "updated", record(req));
    res.json(row);
  } catch (error) { sendValidationError(res, error); }
});

router.get("/admin/editorial/audit", requireAdminAuth, async (_req, res): Promise<void> => {
  res.json(await db.select().from(editorialAuditEventsTable).orderBy(desc(editorialAuditEventsTable.createdAt)).limit(250));
});

router.get("/admin/editorial/revisions/:entityType/:entityId", requireAdminAuth, async (req, res): Promise<void> => {
  const entityId = Number(req.params.entityId);
  const entityType = Array.isArray(req.params.entityType) ? req.params.entityType[0] : req.params.entityType;
  if (!Number.isInteger(entityId) || entityId <= 0) { res.status(400).json({ error: "Invalid entity id" }); return; }
  res.json(await db.select().from(editorialRevisionsTable)
    .where(and(eq(editorialRevisionsTable.entityType, entityType), eq(editorialRevisionsTable.entityId, entityId)))
    .orderBy(desc(editorialRevisionsTable.createdAt)));
});

router.post("/admin/editorial/indexnow", requireAdminAuth, async (req, res): Promise<void> => {
  const idempotencyKey = req.get("Idempotency-Key") ?? (typeof req.body?.idempotencyKey === "string" ? req.body.idempotencyKey : "");
  if (!/^[A-Za-z0-9._:-]{8,160}$/.test(idempotencyKey)) { res.status(400).json({ error: "A stable Idempotency-Key header is required" }); return; }
  const reason = typeof req.body?.reason === "string" && req.body.reason.trim() ? req.body.reason.slice(0, 200) : "admin_manual_submission";
  res.status(200).json(await submitIndexNow(idempotencyKey, reason));
});

export default router;