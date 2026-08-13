import { Router, type IRouter } from "express";
import { installerAppSubmitLimiter, installerAppUploadUrlLimiter } from "../lib/rate-limit";
import { eq, sql, desc } from "drizzle-orm";
import { db, installerApplicationsTable, installerAppDraftsTable } from "@workspace/db";
import { requireAdminAuth, requireAuth } from "../lib/auth";
import { ObjectStorageService } from "../lib/objectStorage";
import { getAuth } from "@clerk/express";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

// File-size limit: 20 MB
const MAX_BYTES = 20 * 1024 * 1024;

// Ensure app_number_seq exists
async function ensureAppSequence(): Promise<void> {
  await db.execute(
    sql`CREATE SEQUENCE IF NOT EXISTS app_number_seq START 1 INCREMENT 1`
  );
}
ensureAppSequence().catch((err) =>
  console.error("[app-sequence] failed to create sequence:", err)
);

// ── GET /installer-applications/draft — authenticated, returns saved draft ──
router.get("/installer-applications/draft", requireAuth, async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const [draft] = await db
    .select()
    .from(installerAppDraftsTable)
    .where(eq(installerAppDraftsTable.clerkUserId, userId));

  if (!draft) { res.status(404).json({ error: "No draft found" }); return; }

  let parsedData: unknown;
  try { parsedData = JSON.parse(draft.draftData); } catch { parsedData = null; }
  res.json({ draftData: parsedData, updatedAt: draft.updatedAt });
});

// ── PUT /installer-applications/draft — authenticated, upserts draft ────────
router.put("/installer-applications/draft", requireAuth, async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorised" }); return; }

  const { draftData } = req.body;
  if (draftData === undefined) { res.status(400).json({ error: "draftData is required" }); return; }

  const draftStr = typeof draftData === "string" ? draftData : JSON.stringify(draftData);

  const [existing] = await db
    .select({ id: installerAppDraftsTable.id })
    .from(installerAppDraftsTable)
    .where(eq(installerAppDraftsTable.clerkUserId, userId));

  if (existing) {
    const [updated] = await db
      .update(installerAppDraftsTable)
      .set({ draftData: draftStr })
      .where(eq(installerAppDraftsTable.id, existing.id))
      .returning({ updatedAt: installerAppDraftsTable.updatedAt });
    res.json({ ok: true, updatedAt: updated.updatedAt });
  } else {
    const [inserted] = await db
      .insert(installerAppDraftsTable)
      .values({ clerkUserId: userId, draftData: draftStr })
      .returning({ updatedAt: installerAppDraftsTable.updatedAt });
    res.json({ ok: true, updatedAt: inserted.updatedAt });
  }
});

// ── DELETE /installer-applications/draft — authenticated, deletes draft ─────
router.delete("/installer-applications/draft", requireAuth, async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorised" }); return; }

  await db
    .delete(installerAppDraftsTable)
    .where(eq(installerAppDraftsTable.clerkUserId, userId));

  res.json({ ok: true });
});

// POST /installer-applications/upload-url — no auth (registration form is public)
router.post("/installer-applications/upload-url", installerAppUploadUrlLimiter, async (req, res): Promise<void> => {
  const { contentType, fileSize } = req.body;
  const allowed = ["application/pdf", "image/jpeg", "image/png"];

  if (fileSize && fileSize > MAX_BYTES) {
    res.status(400).json({ error: "File exceeds the 20 MB limit" });
    return;
  }

  if (!contentType || !allowed.includes(contentType)) {
    res.status(400).json({ error: "Only PDF, JPEG, and PNG files are allowed" });
    return;
  }
  try {
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
    res.json({ uploadURL, objectPath });
  } catch (err) {
    console.error("[upload-url]", err);
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
});

// POST /installer-applications — public (no auth required, but clerkUserId linked from session if present)
router.post("/installer-applications", installerAppSubmitLimiter, async (req, res): Promise<void> => {
  const {
    companyName, businessId, website, yearsInBusiness,
    contactName, email, phone,
    municipality, regionsServed, operatingAreaDescription,
    electricalContractorLicence, licenceHolderName, licenceRegistrationNumber,
    tukesRegistrationNumber, setiOrKiwaNumber,
    capabilities,
    brandsInstalled, essInstallationsLast12Months, largestProjectKwh,
    publicLiabilityInsurer, publicLiabilityPolicyNumber, publicLiabilityExpiry,
    hasProfessionalIndemnity, professionalIndemnityInsurer, professionalIndemnityExpiry,
    hasIso9001, otherCertifications,
    teamDescription, uploadedDocuments,
    pricingProfile,
  } = req.body;

  if (!companyName || !contactName || !email || !phone || !municipality) {
    res.status(400).json({ error: "companyName, contactName, email, phone, and municipality are required" });
    return;
  }

  // Link Clerk user exclusively from the authenticated session — any client-supplied
  // clerkUserId field in the request body is ignored to prevent account-linking attacks.
  const auth = getAuth(req);
  const clerkUserId = auth?.userId ?? null;

  const result = await db.execute<{ seqVal: string }>(
    sql`SELECT nextval('app_number_seq') AS "seqVal"`
  );
  const seqVal = result.rows[0].seqVal;
  const seq = String(seqVal).padStart(4, "0");
  const year = new Date().getFullYear();
  const applicationNumber = `APP-${year}-${seq}`;

  const [app] = await db
    .insert(installerApplicationsTable)
    .values({
      applicationNumber,
      companyName, businessId, website, yearsInBusiness,
      contactName, email, phone,
      municipality, regionsServed, operatingAreaDescription,
      electricalContractorLicence, licenceHolderName, licenceRegistrationNumber,
      tukesRegistrationNumber, setiOrKiwaNumber,
      capabilities: typeof capabilities === "string" ? capabilities : JSON.stringify(capabilities ?? []),
      brandsInstalled, essInstallationsLast12Months, largestProjectKwh,
      publicLiabilityInsurer, publicLiabilityPolicyNumber, publicLiabilityExpiry,
      hasProfessionalIndemnity, professionalIndemnityInsurer, professionalIndemnityExpiry,
      hasIso9001, otherCertifications,
      teamDescription,
      uploadedDocuments: typeof uploadedDocuments === "string" ? uploadedDocuments : JSON.stringify(uploadedDocuments ?? []),
      pricingProfile: typeof pricingProfile === "string" ? pricingProfile : (pricingProfile ? JSON.stringify(pricingProfile) : null),
      clerkUserId,
      status: "Pending",
    })
    .returning();

  // Delete the installer's draft after successful submission
  if (clerkUserId) {
    await db
      .delete(installerAppDraftsTable)
      .where(eq(installerAppDraftsTable.clerkUserId, clerkUserId))
      .catch(() => { /* non-fatal */ });
  }

  res.status(201).json({ id: app.id, applicationNumber: app.applicationNumber, status: app.status });
});

// GET /installer-applications — admin only
router.get("/installer-applications", requireAdminAuth, async (req, res): Promise<void> => {
  const status = req.query.status as string | undefined;
  const rows = await db
    .select()
    .from(installerApplicationsTable)
    .orderBy(desc(installerApplicationsTable.createdAt));
  const filtered = status && status !== "All"
    ? rows.filter(r => r.status === status)
    : rows;
  res.json(filtered);
});

// GET /installer-applications/:id — admin only
router.get("/installer-applications/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [app] = await db
    .select()
    .from(installerApplicationsTable)
    .where(eq(installerApplicationsTable.id, id));
  if (!app) { res.status(404).json({ error: "Not found" }); return; }
  res.json(app);
});

// PATCH /installer-applications/:id — admin only
router.patch("/installer-applications/:id", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const {
    status, adminNotes, adminInfoRequestMessage,
    clerkUserId,
    companyName, businessId, website, yearsInBusiness,
    contactName, email, phone, municipality, regionsServed,
    publicLiabilityExpiry, professionalIndemnityInsurer, professionalIndemnityExpiry,
  } = req.body;

  const allowedStatuses = ["Pending", "MoreInfoRequired", "Approved", "Rejected", "Suspended"];
  if (status && !allowedStatuses.includes(status)) {
    res.status(400).json({ error: `Invalid status. Must be one of: ${allowedStatuses.join(", ")}` });
    return;
  }

  const patch: Record<string, unknown> = {};
  if (status !== undefined) patch.status = status;
  if (adminNotes !== undefined) patch.adminReviewNotes = adminNotes;
  if (adminInfoRequestMessage !== undefined) patch.adminInfoRequestMessage = adminInfoRequestMessage;
  if (clerkUserId !== undefined) patch.clerkUserId = clerkUserId;
  if (companyName !== undefined) patch.companyName = companyName;
  if (businessId !== undefined) patch.businessId = businessId;
  if (website !== undefined) patch.website = website;
  if (yearsInBusiness !== undefined) patch.yearsInBusiness = yearsInBusiness;
  if (contactName !== undefined) patch.contactName = contactName;
  if (email !== undefined) patch.email = email;
  if (phone !== undefined) patch.phone = phone;
  if (municipality !== undefined) patch.municipality = municipality;
  if (regionsServed !== undefined) patch.regionsServed = regionsServed;
  if (publicLiabilityExpiry !== undefined) patch.publicLiabilityExpiry = publicLiabilityExpiry;
  if (professionalIndemnityInsurer !== undefined) patch.professionalIndemnityInsurer = professionalIndemnityInsurer;
  if (professionalIndemnityExpiry !== undefined) patch.professionalIndemnityExpiry = professionalIndemnityExpiry;

  if (Object.keys(patch).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [updated] = await db
    .update(installerApplicationsTable)
    .set(patch)
    .where(eq(installerApplicationsTable.id, id))
    .returning();

  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

export default router;
