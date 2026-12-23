import { Router, type IRouter } from "express";
import { rfqSubmitLimiter, rfqUploadUrlLimiter } from "../lib/rate-limit";
import { sendEmail, rfqConfirmationEmail } from "../lib/email";
import { eq, sql, desc } from "drizzle-orm";
import { db, rfqsTable, projectsTable, stripePaymentConfig } from "@workspace/db";
import {
  ListRfqsQueryParams,
  CreateRfqBody,
  GetRfqParams,
  UpdateRfqParams,
  UpdateRfqBody,
} from "@workspace/api-zod";
import { requireAdminAuth, requireResolvedAuth } from "../lib/auth";
import { ObjectStorageService } from "../lib/objectStorage";
import { normalizeCalculatorSnapshot } from "../lib/calculator-snapshot";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

// Ensure the RFQ sequence exists — idempotent, runs once per server start.
async function ensureRfqSequence(): Promise<void> {
  await db.execute(
    sql`CREATE SEQUENCE IF NOT EXISTS rfq_number_seq START 1 INCREMENT 1`
  );
}
ensureRfqSequence().catch((err) =>
  console.error("[rfq-sequence] failed to create sequence:", err)
);

// File-size limit: 20 MB
const MAX_BYTES = 20 * 1024 * 1024;

// POST /rfqs/upload-url — no auth (customer survey forms are public)
// Accepts PDF, images, and spreadsheet formats for site survey attachments.
const RFQ_UPLOAD_ALLOWED = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
];

router.post("/rfqs/upload-url", rfqUploadUrlLimiter, async (req, res): Promise<void> => {
  const { contentType, fileSize } = req.body ?? {};

  // File-size guard (client reports size; real guard is GCS upload limit)
  if (fileSize && fileSize > MAX_BYTES) {
    res.status(400).json({ error: "File exceeds the 20 MB limit" });
    return;
  }

  if (!contentType || !RFQ_UPLOAD_ALLOWED.includes(contentType)) {
    res.status(400).json({
      error: "Only PDF, JPEG, PNG, HEIC, XLS, XLSX, and CSV files are allowed",
    });
    return;
  }
  try {
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
    res.json({ uploadURL, objectPath });
  } catch (err) {
    console.error("[rfqs/upload-url]", err);
    res.status(500).json({ error: "Failed to create upload URL" });
  }
});

// POST /rfqs — public, anyone can submit
// Core fields are validated by CreateRfqBody Zod schema.
// surveyData and attachments are stored as JSON strings and bypass Zod validation.
// If the request carries a valid Replit Auth session, replitUserId is stored so the
// customer portal can retrieve this RFQ later.
// requireResolvedAuth runs ahead of the rate limiter so a failed auth lookup
// does not also spend one of the caller's hourly submissions.
router.post("/rfqs", requireResolvedAuth, rfqSubmitLimiter, async (req, res): Promise<void> => {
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

  const surveyData =
    req.body.surveyData != null
      ? JSON.stringify(req.body.surveyData)
      : undefined;
  const attachments =
    req.body.attachments != null
      ? JSON.stringify(req.body.attachments)
      : undefined;
  // calculatorSnapshot — optional JSONB field stored alongside surveyData.
  // Not part of the Zod body schema (same pattern as surveyData/attachments),
  // but normalized to a bounded shape so the admin UI can trust the types.
  const calculatorSnapshot = normalizeCalculatorSnapshot(
    req.body.calculatorSnapshot
  );

  // Link the authenticated customer if a Replit Auth session is present
  const replitUserId = req.isAuthenticated() ? req.user!.id : null;

  const [rfq] = await db
    .insert(rfqsTable)
    .values({ ...parsed.data, rfqNumber, status: "New", surveyData, attachments, replitUserId, ...(calculatorSnapshot !== undefined && { calculatorSnapshot }) })
    .returning();

  // Send RFQ confirmation email — fire-and-forget; never blocks the response
  if (rfq && parsed.data.email && parsed.data.contactName) {
    const portalUrl = `${process.env["FRONTEND_URL"] ?? "https://procuraess.fi"}/portal`;
    const emailPayload = rfqConfirmationEmail({
      customerName: parsed.data.contactName,
      rfqNumber,
      projectType: parsed.data.customerType ?? undefined,
      municipality: (parsed.data as any).municipality ?? undefined,
      portalUrl,
    });
    emailPayload.to = parsed.data.email;
    void sendEmail(emailPayload);
  }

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
  const body = UpdateRfqBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [updated] = await db
    .update(rfqsTable)
    .set(body.data)
    .where(eq(rfqsTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "RFQ not found" });
    return;
  }
  res.json(updated);
});

// POST /rfqs/:id/qualify — convert RFQ to project — admin only
router.post("/rfqs/:id/qualify", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const rfqId = parseInt(raw, 10);
  if (isNaN(rfqId)) {
    res.status(400).json({ error: "Invalid RFQ ID" });
    return;
  }

  const [rfq] = await db
    .select()
    .from(rfqsTable)
    .where(eq(rfqsTable.id, rfqId));
  if (!rfq) {
    res.status(404).json({ error: "RFQ not found" });
    return;
  }

  // ── Payment gate ──────────────────────────────────────────────────────────
  // If payment is configured and active, the RFQ must have paymentStatus=paid.
  // When isActive=false (or no config row exists) the gate is bypassed so that
  // existing admin workflows continue unaffected during pre-activation setup.
  const [paymentConfig] = await db
    .select({ isActive: stripePaymentConfig.isActive })
    .from(stripePaymentConfig)
    .where(eq(stripePaymentConfig.productKey, "professional_feasibility_report"));

  if (paymentConfig?.isActive) {
    const paymentStatus = (rfq as any).paymentStatus ?? "unpaid";
    if (paymentStatus !== "paid") {
      res.status(402).json({
        error: "Payment required. The Professional Feasibility Report fee must be collected before this RFQ can be qualified.",
        paymentStatus,
      });
      return;
    }
  }

  // Check for existing project
  const [existing] = await db
    .select({ id: projectsTable.id, projectNumber: projectsTable.projectNumber })
    .from(projectsTable)
    .where(eq(projectsTable.rfqId, rfqId));
  if (existing) {
    res.status(409).json({
      error: "A project already exists for this RFQ",
      projectId: existing.id,
      projectNumber: existing.projectNumber,
    });
    return;
  }

  try {
    const project = await db.transaction(async tx => {
      const projectSeqResult = await tx.execute<{ seqVal: string }>(
        sql`SELECT nextval('project_number_seq') AS "seqVal"`
      );
      const seq = String(projectSeqResult.rows[0].seqVal).padStart(4, "0");
      const year = new Date().getFullYear();
      const projectNumber = `PRJ-${year}-${seq}`;

      const [inserted] = await tx
        .insert(projectsTable)
        .values({
          rfqId: rfq.id,
          projectNumber,
          status: "Active",
          company: rfq.company,
          contactName: rfq.contactName,
          email: rfq.email,
          phone: rfq.phone ?? undefined,
          municipality: rfq.municipality,
          projectType: rfq.projectType,
          customerType: rfq.customerType,
          requestedCapacityKwh: rfq.requestedCapacityKwh ?? undefined,
          hasSolar: rfq.hasSolar,
          existingSolarCapacityKwp: rfq.existingSolarCapacityKwp ?? undefined,
          existingInverter: rfq.existingInverter ?? undefined,
          backupRequired: rfq.backupRequired,
          vppInterest: rfq.vppInterest,
          preferredManufacturer: rfq.preferredManufacturer ?? undefined,
          targetInstallationDate: rfq.targetInstallationDate ?? undefined,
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
