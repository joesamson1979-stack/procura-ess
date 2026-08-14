import { useState } from "react";
import { useUser, SignIn } from "@clerk/react";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Calendar, MapPin, Zap, Clock, CheckCircle2, XCircle, AlertCircle, ArrowRight } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiFetch<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", ...opts?.headers },
    credentials: "include",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status}: ${text}`);
  }
  return res.json();
}

type PortalStatus = "loading" | "no_application" | "Pending" | "MoreInfoRequired" | "Approved" | "Rejected" | "Suspended";

interface PortalMe {
  applicationNumber: string;
  status: string;
  companyName: string;
  adminInfoRequestMessage?: string;
  clerkUserId?: string;
}

interface Invitation {
  id: number;
  projectId: number;
  status: string;
  tenderDeadline?: string;
  project: {
    projectNumber: string;
    municipality?: string;
    projectType?: string;
    customerType?: string;
    requestedCapacityKwh?: number;
    targetInstallationDate?: string;
  };
  tender?: {
    id: number;
    isDraft: boolean;
    totalAmountExclVat: number | null;
    submittedAt: string | null;
  };
}

function StatusBanner({ status, message }: { status: string; message?: string }) {
  const configs: Record<string, { icon: typeof AlertCircle; color: string; title: string; body: string }> = {
    Pending: {
      icon: Clock, color: "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30",
      title: "Application Under Review",
      body: "We've received your application and are reviewing it. You'll hear from us within 5 business days.",
    },
    MoreInfoRequired: {
      icon: AlertCircle, color: "border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30",
      title: "Additional Information Required",
      body: message || "We need some additional information to process your application. Please see the message below.",
    },
    Rejected: {
      icon: XCircle, color: "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30",
      title: "Application Not Approved",
      body: "Unfortunately your application was not approved at this time. Please contact us if you have questions.",
    },
    Suspended: {
      icon: AlertCircle, color: "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30",
      title: "Account Suspended",
      body: "Your account has been suspended. Please contact us for more information.",
    },
  };
  const cfg = configs[status];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <div className={`border rounded-xl p-6 ${cfg.color}`}>
      <div className="flex gap-4">
        <Icon className="w-6 h-6 mt-0.5 flex-shrink-0" />
        <div>
          <h3 className="font-semibold mb-1">{cfg.title}</h3>
          <p className="text-sm text-muted-foreground">{cfg.body}</p>
        </div>
      </div>
    </div>
  );
}

function InviteCard({ invite, onAccept, onDecline }: {
  invite: Invitation;
  onAccept: (id: number) => Promise<void>;
  onDecline: (id: number, reason: string) => void;
}) {
  const [declining, setDeclining] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [accepting, setAccepting] = useState(false);
  const deadlinePast = invite.tenderDeadline ? new Date(invite.tenderDeadline) < new Date() : false;
  const daysLeft = invite.tenderDeadline
    ? Math.max(0, Math.ceil((new Date(invite.tenderDeadline).getTime() - Date.now()) / 86400000))
    : null;

  const statusColor: Record<string, string> = {
    Invited: "bg-blue-100 text-blue-700",
    Accepted: "bg-amber-100 text-amber-700",
    Submitted: "bg-emerald-100 text-emerald-700",
    Awarded: "bg-emerald-100 text-emerald-700",
    Unsuccessful: "bg-gray-100 text-gray-600",
    Declined: "bg-gray-100 text-gray-600",
  };

  // Draft saved notice for Accepted invites with a draft tender
  const hasDraftTender = invite.tender?.isDraft === true && invite.status === "Accepted";

  return (
    <div className="border border-border rounded-xl p-6 bg-card">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs text-muted-foreground mb-1">Project Reference</p>
          <p className="font-mono font-bold text-lg">{invite.project.projectNumber}</p>
        </div>
        <Badge className={statusColor[invite.status] || "bg-gray-100 text-gray-600"}>{invite.status}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
        {invite.project.municipality && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="w-4 h-4 flex-shrink-0" />{invite.project.municipality}
          </div>
        )}
        {invite.project.projectType && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Zap className="w-4 h-4 flex-shrink-0" />{invite.project.projectType}
          </div>
        )}
        {invite.project.requestedCapacityKwh && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Zap className="w-4 h-4 flex-shrink-0" />{invite.project.requestedCapacityKwh} kWh
          </div>
        )}
        {invite.project.customerType && (
          <div className="flex items-center gap-2 text-muted-foreground capitalize">
            {invite.project.customerType === "commercial" ? "Commercial" : "Residential"}
          </div>
        )}
        {invite.project.targetInstallationDate && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-4 h-4 flex-shrink-0" />Target: {invite.project.targetInstallationDate}
          </div>
        )}
        {invite.tenderDeadline && (
          <div className={`flex items-center gap-2 ${deadlinePast ? "text-destructive" : daysLeft! <= 3 ? "text-amber-600" : "text-muted-foreground"}`}>
            <Clock className="w-4 h-4 flex-shrink-0" />
            {deadlinePast ? "Deadline passed" : `${daysLeft} day${daysLeft !== 1 ? "s" : ""} to submit`}
          </div>
        )}
      </div>

      {/* Awarded state */}
      {invite.status === "Awarded" && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
          <CheckCircle2 className="w-4 h-4" />You have been awarded this project. Procura will be in touch shortly.
        </div>
      )}

      {/* Unsuccessful state */}
      {invite.status === "Unsuccessful" && (
        <div className="p-3 bg-muted/50 border border-border rounded-lg text-muted-foreground text-sm">
          This project has been awarded to another installer. Thank you for your tender.
        </div>
      )}

      {/* Submitted state (non-draft) */}
      {invite.status === "Submitted" && invite.tender && !invite.tender.isDraft && (
        <div className="p-3 bg-muted/50 border border-border rounded-lg text-sm">
          <p className="font-medium mb-1">Tender Submitted</p>
          {invite.tender.totalAmountExclVat != null && (
            <p className="text-muted-foreground">Total: €{invite.tender.totalAmountExclVat.toLocaleString()} excl. VAT</p>
          )}
          {invite.tender.submittedAt && (
            <p className="text-muted-foreground text-xs mt-1">Submitted {new Date(invite.tender.submittedAt).toLocaleDateString("fi-FI")}</p>
          )}
          {!deadlinePast && (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => onAccept(invite.id)}>
              Update Tender
            </Button>
          )}
        </div>
      )}

      {/* Draft saved notice — Accepted with a draft tender */}
      {hasDraftTender && (
        <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm">
          <p className="font-medium text-amber-700">Draft Saved</p>
          <p className="text-amber-600 text-xs mt-1 mb-3">Your draft tender is saved. Review and submit when ready.</p>
          <Button
            size="sm"
            disabled={accepting}
            onClick={async () => {
              setAccepting(true);
              try { await onAccept(invite.id); } finally { setAccepting(false); }
            }}
          >
            {accepting ? <><Loader2 className="mr-2 w-4 h-4 animate-spin" />Opening...</> : "Continue & Submit →"}
          </Button>
        </div>
      )}

      {/* Invited / Accepted — show actions (when no draft tender notice) */}
      {(invite.status === "Invited" || (invite.status === "Accepted" && !hasDraftTender)) && (
        <div className="space-y-3">
          {!declining ? (
            <div className="flex gap-3">
              <Button
                className="flex-1"
                disabled={accepting}
                onClick={async () => {
                  setAccepting(true);
                  try { await onAccept(invite.id); } finally { setAccepting(false); }
                }}
              >
                {accepting
                  ? <><Loader2 className="mr-2 w-4 h-4 animate-spin" />Accepting...</>
                  : invite.status === "Accepted"
                    ? <>Submit Tender <ArrowRight className="ml-2 w-4 h-4" /></>
                    : <>Accept & Submit Tender <ArrowRight className="ml-2 w-4 h-4" /></>
                }
              </Button>
              {invite.status === "Invited" && !accepting && (
                <Button variant="outline" onClick={() => setDeclining(true)}>Decline</Button>
              )}
            </div>
          ) : (
            <div className="space-y-3 p-4 border border-border rounded-lg bg-muted/30">
              <p className="text-sm font-medium">Reason for declining</p>
              <select className="w-full border border-border rounded-md px-3 py-2 text-sm bg-background"
                value={declineReason} onChange={e => setDeclineReason(e.target.value)}>
                <option value="">Select a reason...</option>
                <option value="capacity">At capacity / no availability</option>
                <option value="geography">Outside service area</option>
                <option value="scope">Outside scope of capabilities</option>
                <option value="other">Other</option>
              </select>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setDeclining(false)}>Cancel</Button>
                <Button variant="destructive" size="sm" disabled={!declineReason}
                  onClick={() => { onDecline(invite.id, declineReason); setDeclining(false); }}>
                  Confirm Decline
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TenderForm({ invite, onSuccess, isCommercial, hasSolar }: {
  invite: Invitation;
  onSuccess: () => void;
  isCommercial: boolean;
  hasSolar: boolean;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    totalAmountExclVat: invite.tender?.totalAmountExclVat?.toString() || "",
    vatTreatment: "standard",
    vatExplanation: "",
    labourTotal: "",
    equipmentTotal: "",
    proposedStartDate: "",
    installationDurationDays: "",
    leadTimeWeeks: "",
    scopeInclusions: "",
    scopeExclusions: "",
    assumptions: "",
    workmanshipWarrantyYears: "",
    additionalWarrantyDetails: "",
    installerNotes: "",
    tenderValidUntil: "",
  });
  const [commercialBreakdown, setCb] = useState<Record<string, string>>({
    essEquipment: "",
    solarEquipment: "",
    inverterPcs: "",
    electricalBos: "",
    installationLabour: "",
    civilFoundation: "",
    engineeringDesign: "",
    gridConnectionCommissioning: "",
    monitoringEms: "",
    vppIntegration: "",
    annualOm: "",
    logisticsTravel: "",
  });
  const [proposedCommissioningDate, setProposedCommissioningDate] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  // Determine if this tender is already submitted (non-draft) — show only Update button
  const isSubmitted = invite.tender && !invite.tender.isDraft;

  const breakdownSum = Object.entries(commercialBreakdown)
    .filter(([key]) => key !== "annualOm") // annualOm is per year, exclude from one-time sum
    .reduce((sum, [, v]) => sum + (parseFloat(v) || 0), 0);

  function buildBody() {
    const body: Record<string, unknown> = {
      ...form,
      totalAmountExclVat: parseFloat(form.totalAmountExclVat),
      labourTotal: form.labourTotal ? parseFloat(form.labourTotal) : undefined,
      equipmentTotal: form.equipmentTotal ? parseFloat(form.equipmentTotal) : undefined,
      installationDurationDays: form.installationDurationDays ? parseInt(form.installationDurationDays) : undefined,
      leadTimeWeeks: form.leadTimeWeeks ? parseInt(form.leadTimeWeeks) : undefined,
      workmanshipWarrantyYears: form.workmanshipWarrantyYears ? parseInt(form.workmanshipWarrantyYears) : undefined,
    };
    if (isCommercial) {
      body.commercialBreakdown = JSON.stringify(commercialBreakdown);
      body.proposedCommissioningDate = proposedCommissioningDate;
      body.paymentTerms = paymentTerms;
    }
    return body;
  }

  async function saveDraft() {
    setDraftSaving(true);
    setError(null);
    try {
      const method = invite.tender && !invite.tender.isDraft ? "PATCH" : "POST";
      const r = await fetch(`${BASE}/api/installer-portal/invitations/${invite.id}/tender`, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(buildBody()),
      });
      if (r.ok) {
        setDraftSavedAt(new Date().toLocaleTimeString());
        qc.invalidateQueries({ queryKey: ["/api/installer-portal/invitations"] });
      } else {
        const text = await r.text().catch(() => "");
        setError(`Save failed: ${text}`);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDraftSaving(false);
    }
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const body = buildBody();
      if (isSubmitted) {
        // Already submitted, non-draft — use PATCH to update
        await apiFetch(`/api/installer-portal/invitations/${invite.id}/tender`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
      } else {
        // New or draft — submit sealed tender
        await apiFetch(`/api/installer-portal/invitations/${invite.id}/tender/submit`, {
          method: "POST",
          body: JSON.stringify(body),
        });
      }
      qc.invalidateQueries({ queryKey: ["/api/installer-portal/invitations"] });
      onSuccess();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Commercial Breakdown — shown before pricing section for commercial projects */}
      {isCommercial && (
        <div>
          <h3 className="text-lg font-semibold border-b border-border pb-2 mb-4">Commercial Cost Breakdown</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TField label="ESS Equipment (€)">
              <Input type="number" value={commercialBreakdown.essEquipment}
                onChange={e => setCb(p => ({ ...p, essEquipment: e.target.value }))} placeholder="0.00" />
            </TField>
            {hasSolar && (
              <TField label="Solar PV Equipment (€)">
                <Input type="number" value={commercialBreakdown.solarEquipment}
                  onChange={e => setCb(p => ({ ...p, solarEquipment: e.target.value }))} placeholder="0.00" />
              </TField>
            )}
            <TField label="Inverter/PCS (€)">
              <Input type="number" value={commercialBreakdown.inverterPcs}
                onChange={e => setCb(p => ({ ...p, inverterPcs: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="Electrical/BOS (€)">
              <Input type="number" value={commercialBreakdown.electricalBos}
                onChange={e => setCb(p => ({ ...p, electricalBos: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="Installation Labour (€)">
              <Input type="number" value={commercialBreakdown.installationLabour}
                onChange={e => setCb(p => ({ ...p, installationLabour: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="Civil/Foundation Works (€)">
              <Input type="number" value={commercialBreakdown.civilFoundation}
                onChange={e => setCb(p => ({ ...p, civilFoundation: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="Engineering & Design (€)">
              <Input type="number" value={commercialBreakdown.engineeringDesign}
                onChange={e => setCb(p => ({ ...p, engineeringDesign: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="Grid Connection & Commissioning (€)">
              <Input type="number" value={commercialBreakdown.gridConnectionCommissioning}
                onChange={e => setCb(p => ({ ...p, gridConnectionCommissioning: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="Monitoring/EMS (€)">
              <Input type="number" value={commercialBreakdown.monitoringEms}
                onChange={e => setCb(p => ({ ...p, monitoringEms: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="VPP Integration (€, optional)">
              <Input type="number" value={commercialBreakdown.vppIntegration}
                onChange={e => setCb(p => ({ ...p, vppIntegration: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="Annual O&M (€/year, optional)">
              <Input type="number" value={commercialBreakdown.annualOm}
                onChange={e => setCb(p => ({ ...p, annualOm: e.target.value }))} placeholder="0.00" />
            </TField>
            <TField label="Logistics & Travel (€)">
              <Input type="number" value={commercialBreakdown.logisticsTravel}
                onChange={e => setCb(p => ({ ...p, logisticsTravel: e.target.value }))} placeholder="0.00" />
            </TField>
          </div>
          {breakdownSum > 0 && (
            <div className="mt-3 p-3 bg-muted/50 border border-border rounded-lg text-sm">
              <span className="text-muted-foreground">Breakdown sum (excl. annual O&M): </span>
              <span className="font-semibold">€{breakdownSum.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>
          )}
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold border-b border-border pb-2 mb-4">Pricing</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TField label="Total Installation Price (€ excl. VAT) *">
            <Input type="number" value={form.totalAmountExclVat} onChange={e => set("totalAmountExclVat", e.target.value)} placeholder="0.00" />
          </TField>
          <TField label="VAT Treatment">
            <select className="w-full border border-border rounded-md px-3 py-2 text-sm bg-background"
              value={form.vatTreatment} onChange={e => set("vatTreatment", e.target.value)}>
              <option value="standard">Standard (25.5%)</option>
              <option value="exempt">VAT Exempt</option>
              <option value="other">Other</option>
            </select>
          </TField>
          {form.vatTreatment !== "standard" && (
            <div className="md:col-span-2">
              <TField label="VAT Explanation">
                <Input value={form.vatExplanation} onChange={e => set("vatExplanation", e.target.value)} placeholder="Explain VAT treatment..." />
              </TField>
            </div>
          )}
          <TField label="Labour Total (€, optional)">
            <Input type="number" value={form.labourTotal} onChange={e => set("labourTotal", e.target.value)} placeholder="0.00" />
          </TField>
          <TField label="Equipment Total (€, optional)">
            <Input type="number" value={form.equipmentTotal} onChange={e => set("equipmentTotal", e.target.value)} placeholder="0.00" />
          </TField>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold border-b border-border pb-2 mb-4">Timeline</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TField label="Proposed Start Date">
            <Input type="date" value={form.proposedStartDate} onChange={e => set("proposedStartDate", e.target.value)} />
          </TField>
          <TField label="Installation Duration (days)">
            <Input type="number" value={form.installationDurationDays} onChange={e => set("installationDurationDays", e.target.value)} placeholder="e.g. 2" />
          </TField>
          <TField label="Lead Time from Award (weeks)">
            <Input type="number" value={form.leadTimeWeeks} onChange={e => set("leadTimeWeeks", e.target.value)} placeholder="e.g. 4" />
          </TField>
        </div>
        {isCommercial && (
          <div className="mt-4">
            <TField label="Proposed Commissioning Date">
              <Input type="date" value={proposedCommissioningDate} onChange={e => setProposedCommissioningDate(e.target.value)} />
            </TField>
          </div>
        )}
      </div>

      <div>
        <h3 className="text-lg font-semibold border-b border-border pb-2 mb-4">Scope</h3>
        <div className="space-y-4">
          <TField label="What's Included">
            <Textarea value={form.scopeInclusions} onChange={e => set("scopeInclusions", e.target.value)}
              placeholder="List everything included in your price..." className="min-h-24 resize-y" />
          </TField>
          <TField label="What's Excluded">
            <Textarea value={form.scopeExclusions} onChange={e => set("scopeExclusions", e.target.value)}
              placeholder="List anything not included (e.g. scaffolding, grid connection fee, commissioning)..." className="min-h-24 resize-y" />
          </TField>
          <TField label="Assumptions">
            <Textarea value={form.assumptions} onChange={e => set("assumptions", e.target.value)}
              placeholder="State any assumptions you've made about the site or scope..." className="min-h-20 resize-y" />
          </TField>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold border-b border-border pb-2 mb-4">Warranty</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TField label="Workmanship Warranty (years)">
            <Input type="number" value={form.workmanshipWarrantyYears} onChange={e => set("workmanshipWarrantyYears", e.target.value)} placeholder="e.g. 2" />
          </TField>
          <TField label="Tender Valid Until">
            <Input type="date" value={form.tenderValidUntil} onChange={e => set("tenderValidUntil", e.target.value)} />
          </TField>
          <div className="md:col-span-2">
            <TField label="Additional Warranty / Service Coverage">
              <Textarea value={form.additionalWarrantyDetails} onChange={e => set("additionalWarrantyDetails", e.target.value)}
                placeholder="Any extended warranty, maintenance contracts, or service coverage..." className="min-h-20 resize-y" />
            </TField>
          </div>
        </div>
        {isCommercial && (
          <div className="mt-4">
            <TField label="Payment Terms">
              <Input value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} placeholder="e.g. 30% upfront, 40% on delivery, 30% on commissioning" />
            </TField>
          </div>
        )}
      </div>

      <div>
        <h3 className="text-lg font-semibold border-b border-border pb-2 mb-4">Covering Notes</h3>
        <TField label="Tender Notes / Covering Letter">
          <Textarea value={form.installerNotes} onChange={e => set("installerNotes", e.target.value)}
            placeholder="Any additional information you'd like to share with Procura regarding this tender..." className="min-h-32 resize-y" />
        </TField>
      </div>

      {error && <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">{error}</div>}

      <div className="p-4 bg-muted/50 border border-border rounded-lg text-sm text-muted-foreground">
        <strong>Sealed tender notice:</strong> Your tender is sealed and confidential. Procura staff can view it for evaluation purposes only. You will not see other installers' bids, how many tenders were received, any rankings, or supplier pricing. Your identity is never shared with the customer.
      </div>

      {draftSavedAt && !isSubmitted && (
        <p className="text-xs text-muted-foreground text-center">Draft saved at {draftSavedAt}</p>
      )}

      {isSubmitted ? (
        // Already submitted, non-draft — single Update button
        <Button onClick={submit} disabled={submitting || !form.totalAmountExclVat} className="w-full h-12 text-base font-semibold">
          {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Updating...</> : "Update Tender"}
        </Button>
      ) : (
        // New or draft — Save Draft + Submit Sealed Tender
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={saveDraft}
            disabled={draftSaving || submitting || !form.totalAmountExclVat}
          >
            {draftSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : "Save Draft"}
          </Button>
          <Button
            className="flex-1 h-12 text-base font-semibold"
            onClick={submit}
            disabled={submitting || draftSaving || !form.totalAmountExclVat}
          >
            {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Submitting...</> : "Submit Sealed Tender"}
          </Button>
        </div>
      )}
    </div>
  );
}

function TField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

export default function InstallerPortalPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const qc = useQueryClient();
  const [activeInvite, setActiveInvite] = useState<Invitation | null>(null);

  const { data: me, isLoading: meLoading, error: meError } = useQuery<PortalMe>({
    queryKey: ["/api/installer-portal/me"],
    queryFn: () => apiFetch("/api/installer-portal/me"),
    enabled: isSignedIn,
    retry: false,
  });

  const { data: invitations = [] } = useQuery<Invitation[]>({
    queryKey: ["/api/installer-portal/invitations"],
    queryFn: () => apiFetch("/api/installer-portal/invitations"),
    enabled: me?.status === "Approved",
  });

  const respondMutation = useMutation({
    mutationFn: ({ inviteId, status, declineReason }: { inviteId: number; status: string; declineReason?: string }) =>
      apiFetch(`/api/installer-portal/invitations/${inviteId}`, { method: "PATCH", body: JSON.stringify({ status, declineReason }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/installer-portal/invitations"] }),
  });

  if (!isLoaded) {
    return (
      <PublicLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </PublicLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <PublicLayout>
        <div className="flex min-h-[calc(100dvh-4rem)] items-center justify-center bg-muted/30 px-4 py-20">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">Installer Portal</h1>
              <p className="text-muted-foreground">Sign in to access your project invitations and tender submissions.</p>
            </div>
            <SignIn routing="hash" />
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (meLoading) {
    return (
      <PublicLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </PublicLayout>
    );
  }

  // No application found for this Clerk user
  if (meError || !me) {
    return (
      <PublicLayout>
        <div className="max-w-2xl mx-auto px-4 py-20">
          <div className="border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 rounded-xl p-8 text-center">
            <AlertCircle className="w-10 h-10 text-amber-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">No Application Found</h2>
            <p className="text-muted-foreground mb-6">
              We couldn't find an approved installer application linked to <strong>{user?.primaryEmailAddress?.emailAddress}</strong>.
              If you've applied, your application may still be under review.
            </p>
            <Button asChild variant="outline">
              <a href="/installer/register">Register as an Installer</a>
            </Button>
          </div>
        </div>
      </PublicLayout>
    );
  }

  // Tender form view
  if (activeInvite) {
    const isCommercial = activeInvite.project?.customerType === "commercial";
    const hasSolar = activeInvite.project?.projectType?.toLowerCase().includes("solar") ?? false;
    return (
      <PublicLayout>
        <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12">
          <div className="container mx-auto max-w-3xl px-4">
            <Button variant="ghost" className="mb-6 -ml-4 text-muted-foreground" onClick={() => setActiveInvite(null)}>
              ← Back to portal
            </Button>
            <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <div className="p-8 border-b border-border bg-muted/10">
                <h1 className="text-2xl font-bold mb-1">
                  {activeInvite.tender && !activeInvite.tender.isDraft ? "Update Your Tender" : activeInvite.tender?.isDraft ? "Continue Your Draft Tender" : "Submit Your Tender"}
                </h1>
                <p className="text-muted-foreground">Project {activeInvite.project.projectNumber} · {activeInvite.project.municipality}</p>
              </div>
              <div className="p-8">
                <TenderForm
                  invite={activeInvite}
                  onSuccess={() => setActiveInvite(null)}
                  isCommercial={isCommercial}
                  hasSolar={hasSolar}
                />
              </div>
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  // Main portal view
  return (
    <PublicLayout>
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12">
        <div className="container mx-auto max-w-4xl px-4">
          {/* Header */}
          <div className="mb-8">
            <p className="text-sm text-muted-foreground mb-1">Installer Portal</p>
            <h1 className="text-3xl font-bold">{me.companyName}</h1>
            <p className="text-muted-foreground mt-1">Ref: {me.applicationNumber}</p>
          </div>

          {/* Status banners for non-active states */}
          {me.status !== "Approved" && (
            <StatusBanner status={me.status} message={me.adminInfoRequestMessage} />
          )}

          {/* Approved — show invitations */}
          {me.status === "Approved" && (
            <div className="space-y-4">
              {/* Fee disclosure — transparency card shown to all approved installers */}
              <div className="border border-border rounded-xl bg-card px-5 py-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0 w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                    <span className="text-emerald-600 text-sm font-bold">€</span>
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Network fee transparency</p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      <strong>No monthly membership fee.</strong> As a founding-cohort member,
                      no opportunity fee applies when you receive a tender invitation — you are
                      currently fee-free. Any future fee will be disclosed to you before it takes
                      effect and will not depend on tender outcome or value.
                    </p>
                  </div>
                </div>
              </div>

              {invitations.length === 0 ? (
                <div className="border border-border rounded-xl p-10 text-center bg-card">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-4" />
                  <h2 className="text-xl font-bold mb-2">Welcome to the Network</h2>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    You're on the Procura ESS installer network. We'll notify you when a suitable project opportunity becomes available in your area.
                  </p>
                </div>
              ) : (
                <>
                  <h2 className="text-xl font-semibold">Your Project Invitations</h2>
                  {invitations.map(invite => (
                    <InviteCard
                      key={invite.id}
                      invite={invite}
                      onAccept={async (id) => {
                        const inv = invitations.find(i => i.id === id)!;
                        if (inv.status === "Invited") {
                          // Await acceptance — tender submission requires Accepted status on the server.
                          // Only open the tender form once acceptance has been persisted.
                          await respondMutation.mutateAsync({ inviteId: id, status: "Accepted" });
                          setActiveInvite({ ...inv, status: "Accepted" });
                        } else {
                          // Already Accepted or Submitted — open tender form immediately
                          setActiveInvite(inv);
                        }
                      }}
                      onDecline={(id, reason) =>
                        respondMutation.mutate({ inviteId: id, status: "Declined", declineReason: reason })
                      }
                    />
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
