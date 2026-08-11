import { Router, type IRouter } from "express";
import { eq, sql, desc } from "drizzle-orm";
import { db, rfqsTable } from "@workspace/db";
import {
  ListRfqsQueryParams,
  CreateRfqBody,
  GetRfqParams,
  UpdateRfqParams,
  UpdateRfqBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { generateRfqNumber } from "../lib/rfqNumber";

const router: IRouter = Router();

// POST /rfqs — public, anyone can submit
router.post("/rfqs", async (req, res): Promise<void> => {
  const parsed = CreateRfqBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Generate unique RFQ number
  const year = new Date().getFullYear();
  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(rfqsTable)
    .where(sql`extract(year from created_at) = ${year}`);
  const sequence = Number(countResult[0]?.count ?? 0) + 1;
  const rfqNumber = generateRfqNumber(year, sequence);

  const [rfq] = await db
    .insert(rfqsTable)
    .values({
      ...parsed.data,
      rfqNumber,
      status: "New",
    })
    .returning();

  res.status(201).json(rfq);
});

// GET /rfqs — admin only
router.get("/rfqs", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListRfqsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status, limit = 50, offset = 0 } = parsed.data;

  let query = db.select().from(rfqsTable).orderBy(desc(rfqsTable.createdAt)).$dynamic();

  if (status) {
    query = query.where(eq(rfqsTable.status, status));
  }

  const rfqs = await query.limit(limit).offset(offset);
  res.json(rfqs);
});

// GET /rfqs/:id — admin only
router.get("/rfqs/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetRfqParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [rfq] = await db
    .select()
    .from(rfqsTable)
    .where(eq(rfqsTable.id, params.data.id));

  if (!rfq) {
    res.status(404).json({ error: "RFQ not found" });
    return;
  }

  res.json(rfq);
});

// PATCH /rfqs/:id — admin only
router.patch("/rfqs/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateRfqParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRfqBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.adminNotes !== undefined) updateData.adminNotes = parsed.data.adminNotes;

  const [updated] = await db
    .update(rfqsTable)
    .set(updateData)
    .where(eq(rfqsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "RFQ not found" });
    return;
  }

  res.json(updated);
});

export default router;
