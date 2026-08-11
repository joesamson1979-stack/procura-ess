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

const router: IRouter = Router();

// Ensure the RFQ sequence exists — idempotent, runs once per server start.
// Using a sequence guarantees each concurrent INSERT gets a unique number atomically.
async function ensureRfqSequence(): Promise<void> {
  await db.execute(
    sql`CREATE SEQUENCE IF NOT EXISTS rfq_number_seq START 1 INCREMENT 1`
  );
}
ensureRfqSequence().catch((err) =>
  console.error("[rfq-sequence] failed to create sequence:", err)
);

// POST /rfqs — public, anyone can submit
router.post("/rfqs", async (req, res): Promise<void> => {
  const parsed = CreateRfqBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Atomically claim the next sequence value — concurrent requests get different values
  const [{ seqVal }] = await db.execute<{ seqVal: string }>(
    sql`SELECT nextval('rfq_number_seq') AS "seqVal"`
  );
  const seq = String(seqVal).padStart(4, "0");
  const year = new Date().getFullYear();
  const rfqNumber = `RFQ-${year}-${seq}`;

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

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.adminNotes !== undefined) updateData.adminNotes = parsed.data.adminNotes;

  if (Object.keys(updateData).length === 0) {
    res.status(400).json({ error: "No valid fields to update" });
    return;
  }

  // updatedAt is handled by Drizzle's $onUpdate() — do NOT set it manually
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
