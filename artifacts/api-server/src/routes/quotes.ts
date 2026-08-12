import { Router, type IRouter } from "express";
import { eq, and, sql, desc } from "drizzle-orm";
import { db, quotesTable, quoteItemsTable, productsTable } from "@workspace/db";
import {
  ListQuotesQueryParams,
  CreateQuoteBody,
  GetQuoteParams,
  UpdateQuoteParams,
  UpdateQuoteBody,
  DeleteQuoteParams,
  ListQuoteItemsParams,
  CreateQuoteItemParams,
  CreateQuoteItemBody,
  UpdateQuoteItemParams,
  UpdateQuoteItemBody,
  DeleteQuoteItemParams,
} from "@workspace/api-zod";
import { requireAdminAuth } from "../lib/auth";
import { adminQuoteItemColumns } from "../lib/private-fields";

const router: IRouter = Router();

// ── Sequence for quote numbers ────────────────────────────────────────────────
// Using a Postgres sequence ensures concurrent inserts get unique numbers atomically.
async function ensureQuoteSequence(): Promise<void> {
  await db.execute(
    sql`CREATE SEQUENCE IF NOT EXISTS quote_number_seq START 1 INCREMENT 1`
  );
}
ensureQuoteSequence().catch((err) =>
  console.error("[quote-sequence] failed to create sequence:", err)
);

function parseId(raw: string | string[] | undefined): number | null {
  const str = Array.isArray(raw) ? raw[0] : raw;
  const n = parseInt(str ?? "", 10);
  return isNaN(n) ? null : n;
}

// ── GET /quotes ───────────────────────────────────────────────────────────────
router.get("/quotes", requireAdminAuth, async (req, res): Promise<void> => {
  const parsed = ListQuotesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { rfqId, status, limit = 50, offset = 0 } = parsed.data;

  let query = db.select().from(quotesTable).orderBy(desc(quotesTable.createdAt)).$dynamic();
  if (rfqId) query = query.where(eq(quotesTable.rfqId, rfqId));
  if (status) query = query.where(eq(quotesTable.status, status));

  const quotes = await query.limit(limit).offset(offset);
  res.json(quotes);
});

// ── POST /quotes ──────────────────────────────────────────────────────────────
router.post("/quotes", requireAdminAuth, async (req, res): Promise<void> => {
  const parsed = CreateQuoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const quoteSeqResult = await db.execute<{ seqVal: string }>(
    sql`SELECT nextval('quote_number_seq') AS "seqVal"`
  );
  const seq = String(quoteSeqResult.rows[0].seqVal).padStart(4, "0");
  const year = new Date().getFullYear();
  const quoteNumber = `QT-${year}-${seq}`;

  const [quote] = await db
    .insert(quotesTable)
    .values({ ...parsed.data, quoteNumber, status: "Draft" })
    .returning();

  res.status(201).json(quote);
});

// ── GET /quotes/:id — with items ──────────────────────────────────────────────
router.get("/quotes/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (id === null) { res.status(400).json({ error: "Invalid id" }); return; }

  const params = GetQuoteParams.safeParse({ id });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, id));
  if (!quote) { res.status(404).json({ error: "Quote not found" }); return; }

  // Admin-only: include internal cost fields via explicit projection
  const items = await db
    .select({ ...adminQuoteItemColumns, productName: productsTable.name })
    .from(quoteItemsTable)
    .leftJoin(productsTable, eq(quoteItemsTable.productId, productsTable.id))
    .where(eq(quoteItemsTable.quoteId, id))
    .orderBy(quoteItemsTable.id);

  res.json({ ...quote, items });
});

// ── PATCH /quotes/:id ─────────────────────────────────────────────────────────
router.patch("/quotes/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (id === null) { res.status(400).json({ error: "Invalid id" }); return; }

  const params = UpdateQuoteParams.safeParse({ id });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateQuoteBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const fields = Object.fromEntries(
    Object.entries(parsed.data).filter(([, v]) => v !== undefined)
  );
  if (Object.keys(fields).length === 0) {
    res.status(400).json({ error: "No valid fields to update" }); return;
  }

  // updatedAt handled by Drizzle $onUpdate()
  const [updated] = await db
    .update(quotesTable)
    .set(fields)
    .where(eq(quotesTable.id, params.data.id))
    .returning();

  if (!updated) { res.status(404).json({ error: "Quote not found" }); return; }
  res.json(updated);
});

// ── DELETE /quotes/:id ────────────────────────────────────────────────────────
router.delete("/quotes/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (id === null) { res.status(400).json({ error: "Invalid id" }); return; }

  const params = DeleteQuoteParams.safeParse({ id });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [deleted] = await db.delete(quotesTable).where(eq(quotesTable.id, params.data.id)).returning();
  if (!deleted) { res.status(404).json({ error: "Quote not found" }); return; }
  res.sendStatus(204);
});

// ── GET /quotes/:id/items ─────────────────────────────────────────────────────
router.get("/quotes/:id/items", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (id === null) { res.status(400).json({ error: "Invalid id" }); return; }

  const params = ListQuoteItemsParams.safeParse({ id });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [quote] = await db.select({ id: quotesTable.id }).from(quotesTable).where(eq(quotesTable.id, id));
  if (!quote) { res.status(404).json({ error: "Quote not found" }); return; }

  const items = await db
    .select({ ...adminQuoteItemColumns, productName: productsTable.name })
    .from(quoteItemsTable)
    .leftJoin(productsTable, eq(quoteItemsTable.productId, productsTable.id))
    .where(eq(quoteItemsTable.quoteId, id))
    .orderBy(quoteItemsTable.id);

  res.json(items);
});

// ── POST /quotes/:id/items ────────────────────────────────────────────────────
router.post("/quotes/:id/items", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (id === null) { res.status(400).json({ error: "Invalid id" }); return; }

  const params = CreateQuoteItemParams.safeParse({ id });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [quote] = await db.select({ id: quotesTable.id }).from(quotesTable).where(eq(quotesTable.id, id));
  if (!quote) { res.status(404).json({ error: "Quote not found" }); return; }

  const parsed = CreateQuoteItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [item] = await db
    .insert(quoteItemsTable)
    .values({ ...parsed.data, quoteId: params.data.id })
    .returning();

  // Return item with productName for immediate UI update
  const [withProduct] = await db
    .select({ ...adminQuoteItemColumns, productName: productsTable.name })
    .from(quoteItemsTable)
    .leftJoin(productsTable, eq(quoteItemsTable.productId, productsTable.id))
    .where(eq(quoteItemsTable.id, item.id));

  res.status(201).json(withProduct);
});

// ── PATCH /quotes/:id/items/:itemId ──────────────────────────────────────────
router.patch("/quotes/:id/items/:itemId", requireAdminAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const itemId = parseId(req.params.itemId);
  if (id === null || itemId === null) { res.status(400).json({ error: "Invalid id" }); return; }

  const params = UpdateQuoteItemParams.safeParse({ id, itemId });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateQuoteItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const fields = Object.fromEntries(
    Object.entries(parsed.data).filter(([, v]) => v !== undefined)
  );
  if (Object.keys(fields).length === 0) {
    res.status(400).json({ error: "No valid fields to update" }); return;
  }

  const [updated] = await db
    .update(quoteItemsTable)
    .set(fields)
    .where(and(eq(quoteItemsTable.id, params.data.itemId), eq(quoteItemsTable.quoteId, id)))
    .returning();

  if (!updated) { res.status(404).json({ error: "Item not found" }); return; }

  const [withProduct] = await db
    .select({ ...adminQuoteItemColumns, productName: productsTable.name })
    .from(quoteItemsTable)
    .leftJoin(productsTable, eq(quoteItemsTable.productId, productsTable.id))
    .where(and(eq(quoteItemsTable.id, params.data.itemId), eq(quoteItemsTable.quoteId, id)));

  res.json(withProduct);
});

// ── DELETE /quotes/:id/items/:itemId ─────────────────────────────────────────
router.delete("/quotes/:id/items/:itemId", requireAdminAuth, async (req, res): Promise<void> => {
  const itemId = parseId(req.params.itemId);
  if (itemId === null) { res.status(400).json({ error: "Invalid id" }); return; }

  const params = DeleteQuoteItemParams.safeParse({ id: parseId(req.params.id) ?? 0, itemId });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [deleted] = await db
    .delete(quoteItemsTable)
    .where(and(eq(quoteItemsTable.id, params.data.itemId), eq(quoteItemsTable.quoteId, params.data.id)))
    .returning();

  if (!deleted) { res.status(404).json({ error: "Item not found" }); return; }
  res.sendStatus(204);
});

export default router;
