import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";

const router: IRouter = Router();

/**
 * GET /api/healthz
 *
 * Returns 200 { status: "ok", db: "ok" } when the server and database are
 * reachable. Returns 503 { status: "error", db: "unreachable" } when the
 * database probe fails or times out (2 s ceiling).
 *
 * The probe is a single lightweight SELECT 1 — it never touches application
 * tables and is safe to call from load-balancer health checks.
 */
router.get("/healthz", async (_req, res): Promise<void> => {
  try {
    await Promise.race([
      pool.query("SELECT 1"),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("db probe timeout")), 2000),
      ),
    ]);
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "error", db: "unreachable" });
  }
});

export default router;
