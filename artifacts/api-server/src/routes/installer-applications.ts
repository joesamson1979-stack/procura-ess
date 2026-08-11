import { Router, type IRouter } from "express";
import { eq, sql, desc } from "drizzle-orm";
import { db, installerApplicationsTable } from "@workspace/db";
import { requireAdminAuth } from "../lib/auth";
import { ObjectStorageService } from "../lib/objectStorage";

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

// Ensure app_number_seq exists
async function ensureAppSequence(): Promise<void> {
  await db.execute(
    sql`CREATE SEQUENCE IF NOT EXISTS app_number_seq START 1 INCREMENT 1`
  );
}
ensureAppSequence().catch((err) =>
  console.error("[app-sequence] failed to create sequence:", err)
);

// POST /installer-applications/upload-url — no auth (registration form is public)
// Returns a presigned GCS upload URL for a single document file.
// Only PDF, JPEG, and PNG are accepted. The resulting objectPath must be
// included in the uploadedDocuments array on final form submission.
router.post("/installer-applications/upload-url", async (req, res): Promise<void> => {
  const { contentType } = req.body;
  const allowed = ["application/pdf", "image/jpeg", "image/png"];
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

// POST /installer-applications — public (no auth)
router.post("/installer-applications", async (req, res): Promise<void> => {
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
  } = req.body;

  if (!companyName || !contactName || !email || !phone || !municipality) {
    res.status(400).json({ error: "companyName, contactName, email, phone, and municipality are required" });
    return;
  }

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
      status: "Pending",
    })
    .returning();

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
