import { useState } from "react";
import { useRoute, Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowLeft, CheckCircle2, XCircle, AlertCircle, RotateCcw, MessageSquare, Building2, MapPin, Zap, Shield, Users, FileText, ExternalLink } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-700 border-amber-200",
  MoreInfoRequired: "bg-blue-100 text-blue-700 border-blue-200",
  Approved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Rejected: "bg-red-100 text-red-700 border-red-200",
  Suspended: "bg-gray-100 text-gray-600 border-gray-200",
};

const CAPABILITY_LABELS: Record<string, string> = {
  residential_battery: "Residential battery storage",
  ci_battery: "C&I battery storage",
  industrial_battery: "Industrial-scale (>100 kWh) storage",
  residential_solar: "Residential solar PV",
  ci_solar: "C&I solar PV",
  grid_connection: "Grid connection works",
  ev_charging: "EV charging installation",
  hybrid_inverter: "Hybrid inverter / AC-coupled",
  dc_coupled: "DC-coupled battery systems",
};

async function fetchApplication(id: string): Promise<any> {
  const res = await fetch(`/api/installer-applications/${id}`, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to load application");
  return res.json();
}

async function patchApplication(id: string, body: object): Promise<any> {
  const res = await fetch(`/api/installer-applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

function Section({ title, icon: Icon, children }: { title: string; icon?: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-xl p-6">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-muted-foreground" />}{title}
      </h3>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:gap-4 py-2 border-b border-border/50 last:border-0">
      <span className="text-sm text-muted-foreground w-48 flex-shrink-0">{label}</span>
      <span className="text-sm">{value ?? <span className="text-muted-foreground/50 italic">—</span>}</span>
    </div>
  );
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) return null;
  try {
    return new Date(dateStr).toLocaleDateString("fi-FI");
  } catch {
    return dateStr;
  }
}

export default function InstallerApplicationDetailPage() {
  const [, params] = useRoute("/admin/installer-applications/:id");
  const id = params?.id!;
  const qc = useQueryClient();
  const [action, setAction] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [actionInfoMsg, setActionInfoMsg] = useState("");

  const { data: app, isLoading, error } = useQuery({
    queryKey: ["/api/installer-applications", id],
    queryFn: () => fetchApplication(id),
  });

  const mutation = useMutation({
    mutationFn: (body: object) => patchApplication(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/installer-applications", id] });
      qc.invalidateQueries({ queryKey: ["/api/installer-applications"] });
      setAction(null);
      setActionNote("");
      setActionInfoMsg("");
    },
  });

  function doAction(status: string, extra?: object) {
    mutation.mutate({ status, adminNotes: actionNote || undefined, ...extra });
  }

  if (isLoading) return <AdminLayout><div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div></AdminLayout>;
  if (error || !app) return <AdminLayout><div className="p-8 text-muted-foreground">Application not found.</div></AdminLayout>;

  const capabilities: string[] = (() => {
    try { return JSON.parse(app.capabilities || "[]"); } catch { return []; }
  })();

  const uploadedDocs: Array<{ label: string; objectPath?: string; name: string; contentType?: string; size?: number }> = (() => {
    try { return JSON.parse(app.uploadedDocuments || "[]"); } catch { return []; }
  })();

  return (
    <AdminLayout>
      <div className="p-6 md:p-8 max-w-4xl">
        {/* Back */}
        <Button variant="ghost" asChild className="mb-6 -ml-4 text-muted-foreground">
          <Link href="/admin/installer-applications"><ArrowLeft className="w-4 h-4 mr-2" />All Applications</Link>
        </Button>

        {/* Header */}
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <h1 className="text-2xl font-bold">{app.companyName}</h1>
              <Badge className={`border ${STATUS_COLORS[app.status] || "bg-gray-100 text-gray-600"}`}>
                {app.status === "MoreInfoRequired" ? "More Info Required" : app.status}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">Ref: {app.applicationNumber} · Submitted {new Date(app.createdAt).toLocaleDateString("fi-FI")}</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="mb-8 flex flex-wrap gap-2">
          {app.status === "Pending" && (
            <>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setAction("Approve")}>
                <CheckCircle2 className="w-4 h-4 mr-2" />Approve
              </Button>
              <Button size="sm" variant="outline" onClick={() => setAction("RequestInfo")}>
                <MessageSquare className="w-4 h-4 mr-2" />Request More Info
              </Button>
              <Button size="sm" variant="destructive" onClick={() => setAction("Reject")}>
                <XCircle className="w-4 h-4 mr-2" />Reject
              </Button>
            </>
          )}
          {app.status === "MoreInfoRequired" && (
            <>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setAction("Approve")}>
                <CheckCircle2 className="w-4 h-4 mr-2" />Approve
              </Button>
              <Button size="sm" variant="destructive" onClick={() => setAction("Reject")}>
                <XCircle className="w-4 h-4 mr-2" />Reject
              </Button>
            </>
          )}
          {app.status === "Approved" && (
            <Button size="sm" variant="outline" onClick={() => setAction("Suspend")}>
              <AlertCircle className="w-4 h-4 mr-2" />Suspend
            </Button>
          )}
          {app.status === "Suspended" && (
            <Button size="sm" variant="outline" onClick={() => setAction("Reactivate")}>
              <RotateCcw className="w-4 h-4 mr-2" />Reactivate
            </Button>
          )}
        </div>

        {/* Action modal */}
        {action && (
          <div className="mb-8 p-6 border border-border rounded-xl bg-muted/20 space-y-4">
            <h3 className="font-semibold">
              {action === "Approve" ? "Confirm Approval" :
               action === "RequestInfo" ? "Request Additional Information" :
               action === "Reject" ? "Reject Application" :
               action === "Suspend" ? "Suspend Installer Account" :
               "Reactivate Installer Account"}
            </h3>
            {action === "RequestInfo" && (
              <div className="space-y-2">
                <Label>Message to installer *</Label>
                <Textarea value={actionInfoMsg} onChange={e => setActionInfoMsg(e.target.value)}
                  placeholder="Explain what additional information is needed..." className="min-h-24 resize-y" />
              </div>
            )}
            {(action === "Approve" || action === "Reject" || action === "Suspend" || action === "Reactivate") && (
              <div className="space-y-2">
                <Label>Admin Notes (internal, not visible to installer)</Label>
                <Textarea value={actionNote} onChange={e => setActionNote(e.target.value)}
                  placeholder="Any internal notes..." className="min-h-20 resize-y" />
              </div>
            )}
            {action === "Approve" && (
              <p className="text-sm text-muted-foreground">
                Approving will create an installer record. The installer will be able to access the portal after sign-in.
              </p>
            )}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { setAction(null); setActionNote(""); setActionInfoMsg(""); }}>Cancel</Button>
              <Button size="sm" disabled={mutation.isPending || (action === "RequestInfo" && !actionInfoMsg)}
                className={action === "Approve" || action === "Reactivate" ? "bg-emerald-600 hover:bg-emerald-700 text-white" :
                  action === "Reject" || action === "Suspend" ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground" : ""}
                onClick={() => {
                  if (action === "Approve") doAction("Approved");
                  else if (action === "RequestInfo") mutation.mutate({ status: "MoreInfoRequired", adminInfoRequestMessage: actionInfoMsg, adminNotes: actionNote || undefined });
                  else if (action === "Reject") doAction("Rejected");
                  else if (action === "Suspend") doAction("Suspended");
                  else if (action === "Reactivate") doAction("Approved");
                }}>
                {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm"}
              </Button>
            </div>
            {mutation.error && <p className="text-sm text-destructive">{String(mutation.error)}</p>}
          </div>
        )}

        {/* Admin notes (persisted) */}
        {app.adminReviewNotes && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm">
            <p className="font-medium text-amber-800 mb-1">Admin Notes (internal)</p>
            <p className="text-amber-700 whitespace-pre-wrap">{app.adminReviewNotes}</p>
          </div>
        )}
        {app.adminInfoRequestMessage && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm">
            <p className="font-medium text-blue-800 mb-1">Message sent to installer</p>
            <p className="text-blue-700">{app.adminInfoRequestMessage}</p>
          </div>
        )}

        {/* Application data */}
        <div className="space-y-6">
          <Section title="Company Identity" icon={Building2}>
            <Row label="Company Name" value={app.companyName} />
            <Row label="Business ID (Y-tunnus)" value={app.businessId} />
            <Row label="Website" value={app.website} />
            <Row label="Years in Business" value={app.yearsInBusiness} />
          </Section>

          <Section title="Contact Person" icon={Users}>
            <Row label="Full Name" value={app.contactName} />
            <Row label="Email" value={app.email} />
            <Row label="Phone" value={app.phone} />
          </Section>

          <Section title="Service Area" icon={MapPin}>
            <Row label="Primary Municipality" value={app.municipality} />
            <Row label="Regions Served" value={app.regionsServed} />
            {app.operatingAreaDescription && (
              <div className="pt-2">
                <p className="text-sm text-muted-foreground mb-1">Operating Area Description</p>
                <p className="text-sm whitespace-pre-wrap">{app.operatingAreaDescription}</p>
              </div>
            )}
          </Section>

          <Section title="Capabilities" icon={Zap}>
            {capabilities.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {capabilities.map(c => (
                  <Badge key={c} variant="secondary">{CAPABILITY_LABELS[c] || c}</Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">None specified</p>
            )}
          </Section>

          <Section title="Qualifications">
            <Row label="Elec. Contractor Licence" value={app.electricalContractorLicence === "yes" ? "Yes" : "No"} />
            <Row label="Licence Holder" value={app.licenceHolderName} />
            <Row label="Licence Reg. Number" value={app.licenceRegistrationNumber} />
            <Row label="Tukes Registration" value={app.tukesRegistrationNumber} />
            <Row label="SETI / Kiwa Number" value={app.setiOrKiwaNumber} />
          </Section>

          <Section title="Experience">
            <Row label="Brands Installed" value={app.brandsInstalled} />
            <Row label="ESS Installs (last 12m)" value={app.essInstallationsLast12Months} />
            <Row label="Largest Project (kWh)" value={app.largestProjectKwh} />
          </Section>

          <Section title="Insurance & Certification" icon={Shield}>
            <Row label="Liability Insurer" value={app.publicLiabilityInsurer} />
            <Row label="Liability Policy Number" value={app.publicLiabilityPolicyNumber} />
            <Row label="Liability Expiry" value={formatDate(app.publicLiabilityExpiry)} />
            <Row label="Professional Indemnity" value={app.hasProfessionalIndemnity === "yes" ? "Yes" : "No"} />
            {app.hasProfessionalIndemnity === "yes" && (
              <>
                <Row label="Indemnity Insurer" value={app.professionalIndemnityInsurer} />
                <Row label="Indemnity Expiry" value={formatDate(app.professionalIndemnityExpiry)} />
              </>
            )}
            <Row label="ISO 9001 / Quality Cert" value={app.hasIso9001 === "yes" ? "Yes" : "No"} />
            {app.otherCertifications && (
              <div className="pt-2">
                <p className="text-sm text-muted-foreground mb-1">Other Certifications</p>
                <p className="text-sm">{app.otherCertifications}</p>
              </div>
            )}
          </Section>

          {uploadedDocs.length > 0 && (
            <Section title="Uploaded Documents" icon={FileText}>
              <div className="space-y-1">
                {uploadedDocs.map((doc, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0 gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{doc.label}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {doc.name}
                        {doc.size ? ` · ${(doc.size / 1024).toFixed(0)} KB` : ""}
                        {doc.contentType ? ` · ${doc.contentType}` : ""}
                      </p>
                    </div>
                    {doc.objectPath && (
                      <a
                        href={`/api/storage${doc.objectPath}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-primary hover:underline flex-shrink-0"
                      >
                        View / Download <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {app.teamDescription && (
            <Section title="About the Company">
              <p className="text-sm whitespace-pre-wrap">{app.teamDescription}</p>
            </Section>
          )}

          {(app.clerkUserId || app.replitUserId) && (
            <Section title="Portal Access">
              {app.replitUserId && <Row label="Replit User ID" value={app.replitUserId} />}
              {app.clerkUserId && <Row label="Clerk User ID (legacy)" value={app.clerkUserId} />}
              <Row label="Portal Linked" value="Yes — installer has signed in" />
            </Section>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
