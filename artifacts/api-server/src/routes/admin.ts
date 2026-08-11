import { Router, type IRouter } from "express";
import { sql, desc } from "drizzle-orm";
import { db, rfqsTable, manufacturersTable, productsTable, suppliersTable, installersTable } from "@workspace/db";
import { GetRfqActivityQueryParams } from "@workspace/api-zod";
import { requireAdminAuth } from "../lib/auth";

const router: IRouter = Router();

// GET /admin/stats — admin dashboard statistics
router.get("/admin/stats", requireAdminAuth, async (_req, res): Promise<void> => {
  const [rfqStats] = await db
    .select({
      totalRfqs: sql<number>`count(*)`,
      newRfqs: sql<number>`count(*) filter (where status = 'New')`,
      inReviewRfqs: sql<number>`count(*) filter (where status = 'InReview')`,
      quotedRfqs: sql<number>`count(*) filter (where status = 'Quoted')`,
      wonRfqs: sql<number>`count(*) filter (where status = 'Won')`,
    })
    .from(rfqsTable);

  const [{ totalInstallers }] = await db
    .select({ totalInstallers: sql<number>`count(*)` })
    .from(installersTable);

  const [{ totalProducts }] = await db
    .select({ totalProducts: sql<number>`count(*)` })
    .from(productsTable);

  const [{ totalManufacturers }] = await db
    .select({ totalManufacturers: sql<number>`count(*)` })
    .from(manufacturersTable);

  const [{ totalSuppliers }] = await db
    .select({ totalSuppliers: sql<number>`count(*)` })
    .from(suppliersTable);

  res.json({
    totalRfqs: Number(rfqStats?.totalRfqs ?? 0),
    newRfqs: Number(rfqStats?.newRfqs ?? 0),
    inReviewRfqs: Number(rfqStats?.inReviewRfqs ?? 0),
    quotedRfqs: Number(rfqStats?.quotedRfqs ?? 0),
    wonRfqs: Number(rfqStats?.wonRfqs ?? 0),
    totalInstallers: Number(totalInstallers ?? 0),
    totalProducts: Number(totalProducts ?? 0),
    totalManufacturers: Number(totalManufacturers ?? 0),
    totalSuppliers: Number(totalSuppliers ?? 0),
  });
});

// GET /admin/rfq-activity — recent RFQs feed
router.get("/admin/rfq-activity", requireAdminAuth, async (req, res): Promise<void> => {
  const parsed = GetRfqActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const limit = parsed.data.limit ?? 10;
  const rfqs = await db
    .select()
    .from(rfqsTable)
    .orderBy(desc(rfqsTable.createdAt))
    .limit(limit);
  res.json(rfqs);
});

export default router;
