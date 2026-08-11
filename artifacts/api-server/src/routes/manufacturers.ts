import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, manufacturersTable } from "@workspace/db";
import {
  CreateManufacturerBody,
  GetManufacturerParams,
  UpdateManufacturerParams,
  UpdateManufacturerBody,
  DeleteManufacturerParams,
} from "@workspace/api-zod";
import { requireAdminAuth } from "../lib/auth";

const router: IRouter = Router();

// GET /manufacturers — public
router.get("/manufacturers", async (_req, res): Promise<void> => {
  const manufacturers = await db
    .select()
    .from(manufacturersTable)
    .orderBy(manufacturersTable.name);
  res.json(manufacturers);
});

// POST /manufacturers — admin only
router.post("/manufacturers", requireAdminAuth, async (req, res): Promise<void> => {
  const parsed = CreateManufacturerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [manufacturer] = await db
    .insert(manufacturersTable)
    .values(parsed.data)
    .returning();
  res.status(201).json(manufacturer);
});

// GET /manufacturers/:id — public
router.get("/manufacturers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetManufacturerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [manufacturer] = await db
    .select()
    .from(manufacturersTable)
    .where(eq(manufacturersTable.id, params.data.id));
  if (!manufacturer) {
    res.status(404).json({ error: "Manufacturer not found" });
    return;
  }
  res.json(manufacturer);
});

// PATCH /manufacturers/:id — admin only
router.patch("/manufacturers/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateManufacturerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateManufacturerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  // updatedAt handled by Drizzle $onUpdate()
  const [updated] = await db
    .update(manufacturersTable)
    .set(parsed.data)
    .where(eq(manufacturersTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Manufacturer not found" });
    return;
  }
  res.json(updated);
});

// DELETE /manufacturers/:id — admin only
router.delete("/manufacturers/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteManufacturerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(manufacturersTable)
    .where(eq(manufacturersTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Manufacturer not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
