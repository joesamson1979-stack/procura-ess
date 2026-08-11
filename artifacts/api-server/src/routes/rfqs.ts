import { Router, type IRouter } from "express";
import { eq, sql, desc, and } from "drizzle-orm";
import { db, rfqsTable, projectsTable } from "@workspace/db";
import {
  ListRfqsQueryParams,
  CreateRfqBody,
  GetRfqParams,
  UpdateRfqParams,
  UpdateRfqBody,
} from "@workspace/api-zod";
import { requireAdminAuth } from "../lib/auth";

const router: IRouter = Router();

// Ensure the RFQ sequence exists — idempotent, runs once per server start.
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

  const rfqSeqResult = await db.execute<{ seqVal: string }>(
    sql`SELECT nextval('rfq_number_seq') AS "seqVal"`
  );
  const seq = String(rfqSeqResult.rows[0].seqVal).padStart(4, "0");
  const year = new Date().getFullYear();
  const rfqNumber = `RFQ-${year}-${seq}`;

  const [rfq] = await db
    .insert(rfqsTable)
    .values({ ...parsed.data, rfqNumber, status: "New" })
    .returning();

  res.status(201).json(rfq);
});

// GET /rfqs — admin only
router.get("/rfqs", requireAdminAuth, async (req, res): Promise<void> => {
  const parsed = ListRfqsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const rfqs = await db
    .select()
    .from(rfqsTable)
    .orderBy(desc(rfqsTable.createdAt));
  const { status } = parsed.data;
  res.json(status ? rfqs.filter(r => r.status === status) : rfqs);
});

// GET /rfqs/:id — admin only
router.get("/rfqs/:id", requireAdminAuth, async (req, res): Promise<void> => {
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
router.patch("/rfqs/:id", requireAdminAuth, async (req, res): Promise<void> => {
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

// POST /rfqs/:id/qualify — admin only
// Creates a project from an inbound RFQ inside a transaction with row-level locking.
// The UNIQUE constraint on projects.rfq_id guarantees exactly one project per RFQ even
// under concurrent requests; a 409 is returned if a project already exists.
router.post("/rfqs/:id/qualify", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const rfqId = parseInt(raw, 10);
  if (isNaN(rfqId)) { res.status(400).json({ error: "Invalid RFQ id" }); return; }

  try {
    const project = await db.transaction(async (tx) => {
      // Lock the RFQ row so concurrent qualify calls queue behind this one
      const lockResult = await tx.execute<{ id: number; status: string; company: string; contact_name: string; email: string; phone: string; municipality: string; project_type: string; customer_type: string; requested_capacity_kwh: number | null; has_solar: boolean; existing_solar_capacity_kwp: number | null; existing_inverter: string | null; backup_required: boolean; vpp_interest: boolean; preferred_manufacturer: string | null; target_installation_date: string | null; notes: string | null }>(
        sql`SELECT * FROM rfqs WHERE id = ${rfqId} FOR UPDATE`
      );
      const rfq = lockResult.rows[0];
      if (!rfq) throw Object.assign(new Error("RFQ not found"), { statusCode: 404 });

      // Check for existing project — unique constraint will also catch races, but 409 is friendlier
      const existingResult = await tx.execute<{ id: number; project_number: string }>(
        sql`SELECT id, project_number FROM projects WHERE rfq_id = ${rfqId}`
      );
      const existing = existingResult.rows[0];
      if (existing) {
        throw Object.assign(
          new Error("A project already exists for this RFQ"),
          { statusCode: 409, projectId: existing.id, projectNumber: existing.project_number }
        );
      }

      const prjSeqResult = await tx.execute<{ seqVal: string }>(
        sql`SELECT nextval('project_number_seq') AS "seqVal"`
      );
      const seq = String(prjSeqResult.rows[0].seqVal).padStart(4, "0");
      const year = new Date().getFullYear();
      const projectNumber = `PRJ-${year}-${seq}`;

      const [inserted] = await tx
        .insert(projectsTable)
        .values({
          projectNumber,
          rfqId,
          status: "Enquiry",
          company: rfq.company,
          contactName: rfq.contact_name,
          email: rfq.email,
          phone: rfq.phone ?? undefined,
          municipality: rfq.municipality,
          projectType: rfq.project_type,
          customerType: rfq.customer_type,
          requestedCapacityKwh: rfq.requested_capacity_kwh ?? undefined,
          hasSolar: rfq.has_solar,
          existingSolarCapacityKwp: rfq.existing_solar_capacity_kwp ?? undefined,
          existingInverter: rfq.existing_inverter ?? undefined,
          backupRequired: rfq.backup_required,
          vppInterest: rfq.vpp_interest,
          preferredManufacturer: rfq.preferred_manufacturer ?? undefined,
          targetInstallationDate: rfq.target_installation_date ?? undefined,
          customerNotes: rfq.notes ?? undefined,
        })
        .returning();

      // Advance RFQ status to InReview if still New
      if (rfq.status === "New") {
        await tx
          .update(rfqsTable)
          .set({ status: "InReview" })
          .where(eq(rfqsTable.id, rfqId));
      }

      return inserted;
    });

    res.status(201).json(project);
  } catch (err: any) {
    // Unique constraint violation from concurrent request
    if (err?.cause?.code === "23505" || err?.code === "23505") {
      res.status(409).json({ error: "A project already exists for this RFQ (concurrent request)" });
      return;
    }
    const status = err?.statusCode ?? 500;
    const body: Record<string, unknown> = { error: err.message ?? "Qualify failed" };
    if (err?.projectId) { body.projectId = err.projectId; body.projectNumber = err.projectNumber; }
    res.status(status).json(body);
  }
});

export default router;
