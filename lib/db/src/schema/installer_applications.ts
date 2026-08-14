import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Installer network application — submitted publicly, reviewed by admin.
 * clerkUserId is populated the first time an approved installer signs into the portal.
 *
 * Status lifecycle: Pending → Approved | Rejected | MoreInfoRequired
 * Post-approval:    Approved ↔ Suspended
 */
export const installerApplicationsTable = pgTable("installer_applications", {
  id: serial("id").primaryKey(),
  applicationNumber: text("application_number").notNull().unique(),

  // Status
  status: text("status").notNull().default("Pending"),

  // Company identity
  companyName: text("company_name").notNull(),
  businessId: text("business_id"), // Y-tunnus format 1234567-8
  website: text("website"),
  yearsInBusiness: text("years_in_business"),

  // Contact person
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),

  // Service area
  municipality: text("municipality").notNull(),
  regionsServed: text("regions_served"),
  operatingAreaDescription: text("operating_area_description"),

  // Qualifications & compliance
  electricalContractorLicence: text("electrical_contractor_licence"), // yes | no | details
  licenceHolderName: text("licence_holder_name"),
  licenceRegistrationNumber: text("licence_registration_number"),
  tukesRegistrationNumber: text("tukes_registration_number"),
  setiOrKiwaNumber: text("seti_or_kiwa_number"),

  // Capabilities — JSON array of capability key strings
  capabilities: text("capabilities"),

  // Experience
  brandsInstalled: text("brands_installed"),
  essInstallationsLast12Months: text("ess_installations_last_12_months"),
  largestProjectKwh: text("largest_project_kwh"),

  // Insurance & certification
  publicLiabilityInsurer: text("public_liability_insurer"),
  publicLiabilityPolicyNumber: text("public_liability_policy_number"),
  publicLiabilityExpiry: text("public_liability_expiry"),
  hasProfessionalIndemnity: text("has_professional_indemnity"),
  professionalIndemnityInsurer: text("professional_indemnity_insurer"),
  professionalIndemnityExpiry: text("professional_indemnity_expiry"),
  hasIso9001: text("has_iso9001"),
  otherCertifications: text("other_certifications"),

  // About
  teamDescription: text("team_description"),

  // Document upload metadata (JSON array of {name, type, size})
  uploadedDocuments: text("uploaded_documents"),

  // Admin-only — NEVER returned to installer portal
  pricingProfile: text("pricing_profile"),
  adminReviewNotes: text("admin_review_notes"),
  adminInfoRequestMessage: text("admin_info_request_message"),

  // Set on first portal sign-in after approval
  clerkUserId: text("clerk_user_id").unique(),
  // Replit Auth user ID (replaces clerkUserId for new sign-ins)
  replitUserId: text("replit_user_id").unique(),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type InstallerApplication = typeof installerApplicationsTable.$inferSelect;
