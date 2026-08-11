import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, installersTable } from "@workspace/db";
import {
  CreateInstallerBody,
  GetInstallerParams,
  UpdateInstallerParams,
  UpdateInstallerBody,
  DeleteInstallerParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

// Admin-only (no public installer directory in V1)
router.get("/installers", requireAuth, async (_req, res): Promise<void> => {
  const installers = await db
    .select()
    .from(installersTable)
    .orderBy(installersTable.name);
  res.json(installers);
});

router.post("/installers", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateInstallerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [installer] = await db
    .insert(installersTable)
    .values(parsed.data)
    .returning();
  res.status(201).json(installer);
});

router.get("/installers/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetInstallerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [installer] = await db
    .select()
    .from(installersTable)
    .where(eq(installersTable.id, params.data.id));
  if (!installer) {
    res.status(404).json({ error: "Installer not found" });
    return;
  }
  res.json(installer);
});

router.patch("/installers/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateInstallerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateInstallerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [updated] = await db
    .update(installersTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(installersTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Installer not found" });
    return;
  }
  res.json(updated);
});

router.delete("/installers/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteInstallerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(installersTable)
    .where(eq(installersTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Installer not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
