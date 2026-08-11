import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, productsTable, manufacturersTable } from "@workspace/db";
import {
  ListProductsQueryParams,
  CreateProductBody,
  GetProductParams,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

// GET /products — public
router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { manufacturerId, category } = parsed.data;

  // Join with manufacturers to get manufacturer name
  const rows = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      category: productsTable.category,
      manufacturerId: productsTable.manufacturerId,
      manufacturerName: manufacturersTable.name,
      description: productsTable.description,
      capacityKwh: productsTable.capacityKwh,
      powerKw: productsTable.powerKw,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(manufacturersTable, eq(productsTable.manufacturerId, manufacturersTable.id))
    .where(
      manufacturerId
        ? eq(productsTable.manufacturerId, manufacturerId)
        : undefined
    )
    .orderBy(productsTable.name);

  const filtered = category
    ? rows.filter((r) => r.category === category)
    : rows;

  res.json(filtered);
});

// POST /products — admin only
router.post("/products", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [product] = await db
    .insert(productsTable)
    .values(parsed.data)
    .returning();
  res.status(201).json({ ...product, manufacturerName: null });
});

// GET /products/:id — public
router.get("/products/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetProductParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select({
      id: productsTable.id,
      name: productsTable.name,
      category: productsTable.category,
      manufacturerId: productsTable.manufacturerId,
      manufacturerName: manufacturersTable.name,
      description: productsTable.description,
      capacityKwh: productsTable.capacityKwh,
      powerKw: productsTable.powerKw,
      createdAt: productsTable.createdAt,
      updatedAt: productsTable.updatedAt,
    })
    .from(productsTable)
    .leftJoin(manufacturersTable, eq(productsTable.manufacturerId, manufacturersTable.id))
    .where(eq(productsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(row);
});

// PATCH /products/:id — admin only
router.patch("/products/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateProductParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [updated] = await db
    .update(productsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(productsTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json({ ...updated, manufacturerName: null });
});

// DELETE /products/:id — admin only
router.delete("/products/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteProductParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
