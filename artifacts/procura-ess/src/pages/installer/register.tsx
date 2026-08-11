import { useState } from "react";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, UploadCloud, FileCheck2 } from "lucide-react";

const CAPABILITIES = [
  { id: "residential_battery", label: "Residential battery storage" },
  { id: "ci_battery", label: "C&I battery storage" },
  { id: "industrial_battery", label: "Industrial-scale (>100 kWh) storage" },
  { id: "residential_solar", label: "Residential solar PV" },
  { id: "ci_solar", label: "C&I solar PV" },
  { id: "grid_connection", label: "Grid connection works" },
  { id: "ev_charging", label: "EV charging installation" },
  { id: "hybrid_inverter", label: "Hybrid inverter / AC-coupled systems" },
  { id: "dc_coupled", label: "DC-coupled battery systems" },
];

const DOC_SLOTS = [
  { id: "elec_licence", label: "Electrical Contractor Licence (Sähköurakoitsijalupa)" },
  { id: "tukes", label: "Tukes Registration Certificate" },
  { id: "seti_kiwa", label: "SETI or Kiwa Certification" },
  { id: "liability", label: "Public Liability Insurance Certificate" },
  { id: "indemnity", label: "Professional Indemnity Certificate" },
  { id: "iso", label: "ISO 9001 or Quality Certification" },
];

interface FormData {
  companyName: string; businessId: string; website: string; yearsInBusiness: string;
  contactName: string; email: string; phone: string;
  municipality: string; regionsServed: string; operatingAreaDescription: string;
  electricalContractorLicence: string; licenceHolderName: string;
  licenceRegistrationNumber: string; tukesRegistrationNumber: string; setiOrKiwaNumber: string;
  capabilities: string[];
  brandsInstalled: string; essInstallationsLast12Months: string; largestProjectKwh: string;
  publicLiabilityInsurer: string; publicLiabilityPolicyNumber: string; publicLiabilityExpiry: string;
  hasProfessionalIndemnity: string;
  professionalIndemnityInsurer: string; professionalIndemnityExpiry: string;
  hasIso9001: string; otherCertifications: string;
  teamDescription: string;
}

interface UploadedDoc {
  docId: string;
  label: string;
  objectPath: string;
  name: string;
  contentType: string;
  size: number;
}

const STEPS = ["Company & Contact", "Service Area", "Qualifications & Docs", "Experience", "Insurance", "About"];

export default function InstallerRegisterPage() {
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState<Record<string, boolean>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<FormData>({
    companyName: "", businessId: "", website: "", yearsInBusiness: "",
    contactName: "", email: "", phone: "",
    municipality: "", regionsServed: "", operatingAreaDescription: "",
    electricalContractorLicence: "yes", licenceHolderName: "",
    licenceRegistrationNumber: "", tukesRegistrationNumber: "", setiOrKiwaNumber: "",
    capabilities: [],
    brandsInstalled: "", essInstallationsLast12Months: "", largestProjectKwh: "",
    publicLiabilityInsurer: "", publicLiabilityPolicyNumber: "", publicLiabilityExpiry: "",
    hasProfessionalIndemnity: "yes",
    professionalIndemnityInsurer: "", professionalIndemnityExpiry: "",
    hasIso9001: "no", otherCertifications: "",
    teamDescription: "",
  });

  const set = (field: keyof FormData, value: string) =>
    setForm(f => ({ ...f, [field]: value }));

  const toggleCapability = (id: string) =>
    setForm(f => ({
      ...f,
      capabilities: f.capabilities.includes(id)
        ? f.capabilities.filter(c => c !== id)
        : [...f.capabilities, id],
    }));

  async function handleDocUpload(docId: string, label: string, file: File) {
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(file.type)) {
      setUploadErrors(p => ({ ...p, [docId]: "Only PDF, JPEG, or PNG files are accepted." }));
      return;
    }
    setUploadingDocs(p => ({ ...p, [docId]: true }));
    setUploadErrors(p => { const n = { ...p }; delete n[docId]; return n; });
    try {
      const urlRes = await fetch("/api/installer-applications/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type }),
      });
      if (!urlRes.ok) throw new Error("Could not prepare upload. Please try again.");
      const { uploadURL, objectPath } = await urlRes.json();

      const putRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) throw new Error("File upload failed. Please try again.");

      setUploadedDocs(prev => {
        const filtered = prev.filter(d => d.docId !== docId);
        return [...filtered, { docId, label, objectPath, name: file.name, contentType: file.type, size: file.size }];
      });
    } catch (err: any) {
      setUploadErrors(p => ({ ...p, [docId]: err.message || "Upload failed" }));
    } finally {
      setUploadingDocs(p => ({ ...p, [docId]: false }));
    }
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/installer-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          capabilities: JSON.stringify(form.capabilities),
          uploadedDocuments: JSON.stringify(
            uploadedDocs.map(d => ({
              label: d.label,
              objectPath: d.objectPath,
              name: d.name,
              contentType: d.contentType,
              size: d.size,
            }))
          ),
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setSubmitted(data.applicationNumber);
    } catch (e: any) {
      setError(e.message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <PublicLayout>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-muted/30 py-20 px-4">
          <div className="max-w-lg w-full bg-card border border-border rounded-xl p-10 text-center shadow-sm">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h1 className="text-2xl font-bold mb-3">Application Received</h1>
            <p className="text-muted-foreground mb-2">
              Thank you for applying to the Procura ESS installer network.
            </p>
            <p className="text-muted-foreground mb-6">
              We'll review your application and be in touch within <strong>5 business days</strong>.
            </p>
            <div className="bg-muted/50 rounded-lg p-4 mb-6">
              <p className="text-xs text-muted-foreground mb-1">Your reference number</p>
              <p className="text-xl font-mono font-bold text-foreground">{submitted}</p>
            </div>
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Return to Home</Link>
            </Button>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-20">
        <div className="container mx-auto max-w-3xl px-4">
          <Button variant="ghost" asChild className="mb-6 -ml-4 text-muted-foreground hover:text-foreground">
            <Link href="/"><ArrowLeft className="w-4 h-4 mr-2" />Back to home</Link>
          </Button>

          <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
            {/* Header */}
            <div className="p-8 md:p-10 border-b border-border bg-muted/10">
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Register as an Installer</h1>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Join the Procura ESS vetted installer network. Applications reviewed within 5 business days.
              </p>
              {/* Step progress */}
              <div className="flex items-center gap-1 mt-4 flex-wrap gap-y-2">
                {STEPS.map((s, i) => (
                  <div key={s} className="flex items-center gap-1">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                      i < step ? "bg-primary text-primary-foreground" :
                      i === step ? "bg-primary/20 text-primary border-2 border-primary" :
                      "bg-muted text-muted-foreground"}`}>
                      {i < step ? "✓" : i + 1}
                    </div>
                    <span className={`text-xs hidden sm:block ${i === step ? "text-foreground font-medium" : "text-muted-foreground"}`}>{s}</span>
                    {i < STEPS.length - 1 && <div className="w-4 h-px bg-border mx-1" />}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-8 md:p-10 space-y-6">
              {/* Step 0: Company & Contact */}
              {step === 0 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Company Identity</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Company Name *" required>
                      <Input value={form.companyName} onChange={e => set("companyName", e.target.value)} placeholder="Asennuspalvelut Oy" />
                    </Field>
                    <Field label="Finnish Business ID (Y-tunnus)" hint="Format: 1234567-8">
                      <Input value={form.businessId} onChange={e => set("businessId", e.target.value)} placeholder="1234567-8" />
                    </Field>
                    <Field label="Website">
                      <Input type="url" value={form.website} onChange={e => set("website", e.target.value)} placeholder="https://example.fi" />
                    </Field>
                    <Field label="Years in Business">
                      <Input value={form.yearsInBusiness} onChange={e => set("yearsInBusiness", e.target.value)} placeholder="e.g. 8" />
                    </Field>
                  </div>
                  <h2 className="text-lg font-semibold pt-2">Contact Person</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Full Name *" required>
                      <Input value={form.contactName} onChange={e => set("contactName", e.target.value)} placeholder="Matti Meikäläinen" />
                    </Field>
                    <Field label="Email Address *" required>
                      <Input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="matti@example.fi" />
                    </Field>
                    <Field label="Phone *" required>
                      <Input type="tel" value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+358 40 123 4567" />
                    </Field>
                  </div>
                </div>
              )}

              {/* Step 1: Service Area */}
              {step === 1 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Service Area</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Primary Municipality *" required>
                      <Input value={form.municipality} onChange={e => set("municipality", e.target.value)} placeholder="e.g. Helsinki" />
                    </Field>
                    <Field label="All Regions / Municipalities Served">
                      <Input value={form.regionsServed} onChange={e => set("regionsServed", e.target.value)} placeholder="e.g. Uusimaa, Pirkanmaa, Varsinais-Suomi" />
                    </Field>
                  </div>
                  <Field label="Operating Area Description">
                    <Textarea value={form.operatingAreaDescription} onChange={e => set("operatingAreaDescription", e.target.value)}
                      placeholder="Describe your typical operating radius, whether you travel for larger projects, etc."
                      className="min-h-24 resize-y" />
                  </Field>
                  <div className="space-y-4">
                    <h2 className="text-lg font-semibold">Capabilities</h2>
                    <p className="text-sm text-muted-foreground">Select all that apply to your company.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {CAPABILITIES.map(cap => (
                        <div key={cap.id} className="flex items-center gap-3 p-3 border border-border rounded-lg hover:bg-muted/30 transition-colors cursor-pointer"
                          onClick={() => toggleCapability(cap.id)}>
                          <Checkbox id={cap.id} checked={form.capabilities.includes(cap.id)} onCheckedChange={() => toggleCapability(cap.id)} />
                          <label htmlFor={cap.id} className="text-sm cursor-pointer">{cap.label}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Qualifications & Documents */}
              {step === 2 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Qualifications & Compliance</h2>
                  <Field label="Electrical Contractor Licence Holder">
                    <div className="flex gap-4">
                      {["yes", "no"].map(v => (
                        <label key={v} className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="elicence" value={v} checked={form.electricalContractorLicence === v}
                            onChange={() => set("electricalContractorLicence", v)} className="accent-primary" />
                          <span className="text-sm capitalize">{v}</span>
                        </label>
                      ))}
                    </div>
                  </Field>
                  {form.electricalContractorLicence === "yes" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/20 border border-border/50 rounded-lg">
                      <Field label="Licence Holder Name">
                        <Input value={form.licenceHolderName} onChange={e => set("licenceHolderName", e.target.value)} placeholder="Full name" />
                      </Field>
                      <Field label="Registration Number">
                        <Input value={form.licenceRegistrationNumber} onChange={e => set("licenceRegistrationNumber", e.target.value)} placeholder="Licence reg. number" />
                      </Field>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Tukes Registration Number" hint="If applicable">
                      <Input value={form.tukesRegistrationNumber} onChange={e => set("tukesRegistrationNumber", e.target.value)} placeholder="Tukes reg. number" />
                    </Field>
                    <Field label="SETI or Kiwa Certification Number" hint="If held">
                      <Input value={form.setiOrKiwaNumber} onChange={e => set("setiOrKiwaNumber", e.target.value)} placeholder="Cert. number" />
                    </Field>
                  </div>

                  {/* Document uploads */}
                  <div className="space-y-3">
                    <h3 className="font-medium">Supporting Documents</h3>
                    <p className="text-sm text-muted-foreground">
                      Upload copies of your key licences and certificates now to speed up verification.
                      Accepted formats: PDF, JPG, PNG. Documents are stored securely and visible only to Procura ESS staff.
                    </p>
                    <div className="space-y-2 pt-1">
                      {DOC_SLOTS.map(doc => {
                        const uploaded = uploadedDocs.find(d => d.docId === doc.id);
                        const isUploading = uploadingDocs[doc.id];
                        const uploadError = uploadErrors[doc.id];
                        return (
                          <div key={doc.id} className="p-3 border border-border rounded-lg">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                {uploaded ? (
                                  <FileCheck2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                                ) : (
                                  <UploadCloud className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                                )}
                                <span className="text-sm truncate">{doc.label}</span>
                              </div>
                              <label className={`cursor-pointer flex-shrink-0 ${isUploading ? "pointer-events-none opacity-50" : ""}`}>
                                <span className="text-xs px-2.5 py-1 rounded border border-border hover:bg-muted/50 transition-colors">
                                  {isUploading
                                    ? <><Loader2 className="w-3 h-3 inline animate-spin mr-1" />Uploading…</>
                                    : uploaded ? "Replace" : "Choose file"}
                                </span>
                                <input
                                  type="file"
                                  className="hidden"
                                  accept=".pdf,.jpg,.jpeg,.png"
                                  disabled={isUploading}
                                  onChange={e => e.target.files?.[0] && handleDocUpload(doc.id, doc.label, e.target.files[0])}
                                />
                              </label>
                            </div>
                            {uploaded && !isUploading && (
                              <p className="text-xs text-emerald-600 mt-1.5 ml-6">
                                ✓ {uploaded.name} ({(uploaded.size / 1024).toFixed(0)} KB)
                              </p>
                            )}
                            {uploadError && (
                              <p className="text-xs text-destructive mt-1.5 ml-6">{uploadError}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Experience */}
              {step === 3 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Experience</h2>
                  <Field label="Brands Currently Installed">
                    <Input value={form.brandsInstalled} onChange={e => set("brandsInstalled", e.target.value)}
                      placeholder="e.g. SolarEdge, Fronius, Sungrow, Pixii" />
                  </Field>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="ESS Installations Completed (Last 12 months)">
                      <Input type="number" value={form.essInstallationsLast12Months} onChange={e => set("essInstallationsLast12Months", e.target.value)} placeholder="e.g. 24" />
                    </Field>
                    <Field label="Largest Single Project (kWh)">
                      <Input type="number" value={form.largestProjectKwh} onChange={e => set("largestProjectKwh", e.target.value)} placeholder="e.g. 500" />
                    </Field>
                  </div>
                </div>
              )}

              {/* Step 4: Insurance */}
              {step === 4 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Insurance & Certification</h2>

                  <div className="space-y-4">
                    <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Public Liability Insurance</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Insurance Provider">
                        <Input value={form.publicLiabilityInsurer} onChange={e => set("publicLiabilityInsurer", e.target.value)} placeholder="e.g. If P&C Insurance" />
                      </Field>
                      <Field label="Policy Number">
                        <Input value={form.publicLiabilityPolicyNumber} onChange={e => set("publicLiabilityPolicyNumber", e.target.value)} placeholder="Policy number" />
                      </Field>
                      <Field label="Policy Expiry Date">
                        <Input type="date" value={form.publicLiabilityExpiry} onChange={e => set("publicLiabilityExpiry", e.target.value)} />
                      </Field>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Professional Indemnity Insurance</h3>
                    <Field label="Do you hold professional indemnity insurance?">
                      <div className="flex gap-4 pt-1">
                        {["yes", "no"].map(v => (
                          <label key={v} className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="pi" value={v} checked={form.hasProfessionalIndemnity === v}
                              onChange={() => set("hasProfessionalIndemnity", v)} className="accent-primary" />
                            <span className="text-sm capitalize">{v}</span>
                          </label>
                        ))}
                      </div>
                    </Field>
                    {form.hasProfessionalIndemnity === "yes" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/20 border border-border/50 rounded-lg">
                        <Field label="Insurer Name">
                          <Input value={form.professionalIndemnityInsurer} onChange={e => set("professionalIndemnityInsurer", e.target.value)} placeholder="e.g. Fennia" />
                        </Field>
                        <Field label="Policy Expiry Date">
                          <Input type="date" value={form.professionalIndemnityExpiry} onChange={e => set("professionalIndemnityExpiry", e.target.value)} />
                        </Field>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="ISO 9001 or Equivalent Quality Cert">
                      <div className="flex gap-4 pt-1">
                        {["yes", "no"].map(v => (
                          <label key={v} className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="iso" value={v} checked={form.hasIso9001 === v}
                              onChange={() => set("hasIso9001", v)} className="accent-primary" />
                            <span className="text-sm capitalize">{v}</span>
                          </label>
                        ))}
                      </div>
                    </Field>
                  </div>
                  <Field label="Any Other Relevant Certifications">
                    <Textarea value={form.otherCertifications} onChange={e => set("otherCertifications", e.target.value)}
                      placeholder="List any other certifications, quality marks, or industry memberships..." className="min-h-24 resize-y" />
                  </Field>
                </div>
              )}

              {/* Step 5: About */}
              {step === 5 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">About Your Company</h2>
                  <Field label="Team & Operating Model">
                    <Textarea value={form.teamDescription} onChange={e => set("teamDescription", e.target.value)}
                      placeholder="Tell us about your team size, how you operate, subcontractor usage, quality assurance approach, and anything else that would help us understand your business..."
                      className="min-h-40 resize-y" />
                  </Field>
                  {error && (
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">{error}</div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    By submitting you confirm all information is accurate. We may contact you to verify details before approving your application.
                  </p>
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-between pt-4 border-t border-border">
                <Button variant="outline" onClick={() => setStep(s => s - 1)} disabled={step === 0}>
                  <ArrowLeft className="w-4 h-4 mr-2" />Previous
                </Button>
                {step < STEPS.length - 1 ? (
                  <Button onClick={() => setStep(s => s + 1)}>
                    Next<ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button onClick={handleSubmit} disabled={submitting || !form.companyName || !form.contactName || !form.email || !form.phone || !form.municipality}>
                    {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</> : "Submit Application"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

function Field({ label, children, hint, required }: { label: string; children: React.ReactNode; hint?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}{required && <span className="text-destructive ml-0.5"> *</span>}
        {hint && <span className="text-muted-foreground font-normal ml-1.5 text-xs">({hint})</span>}
      </Label>
      {children}
    </div>
  );
}
