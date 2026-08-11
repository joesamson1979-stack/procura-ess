import { useState } from "react";
import { useRoute, Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2, ArrowLeft, Plus, Send, Trophy, ChevronDown, ChevronUp,
  Calendar, MapPin, Zap, Clock, FileText, Users, Award
} from "lucide-react";

async function apiFetch(path: string, opts?: RequestInit) {
  const res = await fetch(path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...opts?.headers },
    credentials: "include",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const STATUS_STEPS = ["Enquiry", "Quoted", "InDesign", "InSupply", "AwaitingInstallation", "Installing", "Commissioned"];
const STATUS_COLORS: Record<string, string> = {
  Enquiry: "bg-gray-100 text-gray-600 border-gray-200",
  Quoted: "bg-blue-100 text-blue-700 border-blue-200",
  InDesign: "bg-indigo-100 text-indigo-700 border-indigo-200",
  InSupply: "bg-amber-100 text-amber-700 border-amber-200",
  AwaitingInstallation: "bg-orange-100 text-orange-700 border-orange-200",
  Installing: "bg-purple-100 text-purple-700 border-purple-200",
  Commissioned: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Closed: "bg-gray-100 text-gray-500 border-gray-200",
};

function StatusStepper({ currentStatus }: { currentStatus: string }) {
  const idx = STATUS_STEPS.indexOf(currentStatus);
  return (
    <div className="flex items-center gap-1 flex-wrap py-2">
      {STATUS_STEPS.map((s, i) => (
        <div key={s} className="flex items-center gap-1">
          <div className={`px-2 py-1 rounded text-xs font-medium ${
            i < idx ? "bg-emerald-100 text-emerald-700" :
            i === idx ? "bg-primary text-primary-foreground" :
            "bg-muted text-muted-foreground"}`}>{s}</div>
          {i < STATUS_STEPS.length - 1 && <div className="w-3 h-px bg-border" />}
        </div>
      ))}
    </div>
  );
}

function TenderCard({ tender, isAwarded }: { tender: any; isAwarded: boolean }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={`border rounded-xl p-5 ${isAwarded ? "border-emerald-300 bg-emerald-50/30 dark:border-emerald-700" : "border-border"}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-sm font-bold">Tender #{tender.id}</span>
            {isAwarded && <Badge className="bg-emerald-100 text-emerald-700 border border-emerald-300 text-xs"><Award className="w-3 h-3 mr-1" />Awarded</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">
            Submitted {new Date(tender.submittedAt).toLocaleDateString("fi-FI")}
            {tender.tenderValidUntil && ` · Valid until ${new Date(tender.tenderValidUntil).toLocaleDateString("fi-FI")}`}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold">€{tender.totalAmountExclVat?.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">excl. VAT</p>
        </div>
      </div>

      {tender.adminComparisonNotes && (
        <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
          <strong>Admin notes:</strong> {tender.adminComparisonNotes}
        </div>
      )}

      <button className="text-xs text-primary hover:underline flex items-center gap-1" onClick={() => setExpanded(e => !e)}>
        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {expanded ? "Hide details" : "Show full tender"}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 text-sm border-t border-border pt-4">
          <div className="grid grid-cols-2 gap-4">
            {tender.labourTotal && <Row label="Labour" value={`€${tender.labourTotal}`} />}
            {tender.equipmentTotal && <Row label="Equipment" value={`€${tender.equipmentTotal}`} />}
            {tender.vatTreatment && <Row label="VAT Treatment" value={tender.vatTreatment} />}
            {tender.proposedStartDate && <Row label="Proposed Start" value={tender.proposedStartDate} />}
            {tender.installationDurationDays && <Row label="Duration" value={`${tender.installationDurationDays} days`} />}
            {tender.leadTimeWeeks && <Row label="Lead Time" value={`${tender.leadTimeWeeks} weeks`} />}
            {tender.workmanshipWarrantyYears && <Row label="Warranty" value={`${tender.workmanshipWarrantyYears} years workmanship`} />}
          </div>
          {tender.scopeInclusions && <LongRow label="Included" value={tender.scopeInclusions} />}
          {tender.scopeExclusions && <LongRow label="Excluded" value={tender.scopeExclusions} />}
          {tender.assumptions && <LongRow label="Assumptions" value={tender.assumptions} />}
          {tender.installerNotes && <LongRow label="Installer Notes" value={tender.installerNotes} />}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value || "—"}</p>
    </div>
  );
}

function LongRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className="text-sm whitespace-pre-wrap">{value}</p>
    </div>
  );
}

export default function ProjectDetailPage() {
  const [, params] = useRoute("/admin/projects/:id");
  const id = params?.id!;
  const qc = useQueryClient();

  const [tab, setTab] = useState("overview");
  const [newStatus, setNewStatus] = useState("");
  const [inviteInstallerId, setInviteInstallerId] = useState("");
  const [inviteDeadline, setInviteDeadline] = useState("");
  const [awardInviteId, setAwardInviteId] = useState<number | null>(null);
  const [awardNote, setAwardNote] = useState("");
  const [tenderNote, setTenderNote] = useState<Record<number, string>>({});
  const [adminProjectNote, setAdminProjectNote] = useState("");

  const { data: project, isLoading, error } = useQuery({
    queryKey: ["/api/projects", id],
    queryFn: () => apiFetch(`/api/projects/${id}`),
  });

  const { data: tenders = [] } = useQuery({
    queryKey: ["/api/projects", id, "tenders"],
    queryFn: () => apiFetch(`/api/projects/${id}/tenders`),
    enabled: tab === "tenders",
  });

  const { data: invitations = [] } = useQuery({
    queryKey: ["/api/projects", id, "invitations"],
    queryFn: () => apiFetch(`/api/projects/${id}/invitations`),
    enabled: tab === "invitations" || tab === "tenders",
  });

  const updateStatus = useMutation({
    mutationFn: (status: string) => apiFetch(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/projects", id] }); setNewStatus(""); },
  });

  const invite = useMutation({
    mutationFn: (body: object) => apiFetch(`/api/projects/${id}/invitations`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/projects", id, "invitations"] });
      setInviteInstallerId("");
      setInviteDeadline("");
    },
  });

  const award = useMutation({
    mutationFn: (body: object) => apiFetch(`/api/projects/${id}/award`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/projects", id] });
      qc.invalidateQueries({ queryKey: ["/api/projects", id, "invitations"] });
      qc.invalidateQueries({ queryKey: ["/api/projects", id, "tenders"] });
      setAwardInviteId(null);
    },
  });

  const saveTenderNote = useMutation({
    mutationFn: ({ tenderId, note }: { tenderId: number; note: string }) =>
      apiFetch(`/api/projects/${id}/tenders/${tenderId}`, { method: "PATCH", body: JSON.stringify({ adminComparisonNotes: note }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/projects", id, "tenders"] }),
  });

  if (isLoading) return <AdminLayout><div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div></AdminLayout>;
  if (error || !project) return <AdminLayout><div className="p-8 text-muted-foreground">Project not found.</div></AdminLayout>;

  const awardedInvite = invitations.find((i: any) => i.status === "Awarded");
  const TABS = ["overview", "invitations", "tenders"];

  return (
    <AdminLayout>
      <div className="p-6 md:p-8 max-w-5xl">
        <Button variant="ghost" asChild className="mb-6 -ml-4 text-muted-foreground">
          <Link href="/admin/projects"><ArrowLeft className="w-4 h-4 mr-2" />All Projects</Link>
        </Button>

        {/* Header */}
        <div className="flex items-start justify-between mb-4 flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <h1 className="text-2xl font-bold font-mono">{project.projectNumber}</h1>
              <Badge className={`border ${STATUS_COLORS[project.status] || "bg-gray-100 text-gray-600"}`}>{project.status}</Badge>
            </div>
            <p className="text-muted-foreground text-sm">
              {project.projectType || "BESS Project"}
              {project.municipality ? ` · ${project.municipality}` : ""}
              {project.rfq ? ` · RFQ ${project.rfq.rfqNumber}` : ""}
            </p>
          </div>
        </div>

        {/* Status stepper */}
        <StatusStepper currentStatus={project.status} />

        {/* Status update */}
        <div className="flex gap-2 mb-8">
          <select className="border border-border rounded-md px-3 py-2 text-sm bg-background flex-1 max-w-xs"
            value={newStatus} onChange={e => setNewStatus(e.target.value)}>
            <option value="">Advance status…</option>
            {STATUS_STEPS.concat(["Closed"]).filter(s => s !== project.status).map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <Button size="sm" disabled={!newStatus || updateStatus.isPending}
            onClick={() => updateStatus.mutate(newStatus)}>
            {updateStatus.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update Status"}
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 border border-border rounded-lg p-1 bg-muted/30 w-fit">
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${
                tab === t ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {t}
            </button>
          ))}
        </div>

        {/* Overview tab */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {project.municipality && <InfoCard icon={MapPin} label="Municipality" value={project.municipality} />}
              {project.customerType && <InfoCard icon={Users} label="Customer Type" value={project.customerType === "commercial" ? "C&I" : "Residential"} />}
              {project.requestedCapacityKwh && <InfoCard icon={Zap} label="Capacity" value={`${project.requestedCapacityKwh} kWh`} />}
              {project.targetInstallationDate && <InfoCard icon={Calendar} label="Target Install" value={project.targetInstallationDate} />}
              {project.projectType && <InfoCard icon={FileText} label="Project Type" value={project.projectType} />}
              {project.awardedInstallerApplicationId && <InfoCard icon={Trophy} label="Awarded Installer (App ID)" value={`#${project.awardedInstallerApplicationId}`} />}
            </div>

            {project.rfq && (
              <div className="border border-border rounded-xl p-6">
                <h3 className="font-semibold mb-3">Originating RFQ</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <Row label="RFQ Number" value={project.rfq.rfqNumber} />
                  <Row label="Customer Type" value={project.rfq.customerType} />
                  {project.rfq.batteryCapacityKwh && <Row label="Capacity" value={`${project.rfq.batteryCapacityKwh} kWh`} />}
                </div>
                <div className="mt-3">
                  <Link href={`/admin/rfqs/${project.rfqId}`} className="text-xs text-primary hover:underline">View full RFQ →</Link>
                </div>
              </div>
            )}

            {/* Admin notes */}
            <div className="border border-border rounded-xl p-6">
              <h3 className="font-semibold mb-3">Internal Notes</h3>
              <Textarea value={adminProjectNote || project.adminNotes || ""}
                onChange={e => setAdminProjectNote(e.target.value)}
                placeholder="Internal notes about this project..." className="min-h-24 resize-y mb-3" />
              <Button size="sm" variant="outline"
                onClick={() => apiFetch(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify({ adminNotes: adminProjectNote }) })
                  .then(() => qc.invalidateQueries({ queryKey: ["/api/projects", id] }))}>
                Save Notes
              </Button>
            </div>
          </div>
        )}

        {/* Invitations tab */}
        {tab === "invitations" && (
          <div className="space-y-6">
            {/* Invite form */}
            <div className="border border-border rounded-xl p-6 bg-muted/10">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><Plus className="w-4 h-4" />Invite Installer</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="space-y-1.5">
                  <Label>Installer Application ID</Label>
                  <Input type="number" value={inviteInstallerId} onChange={e => setInviteInstallerId(e.target.value)}
                    placeholder="Installer application ID" />
                </div>
                <div className="space-y-1.5">
                  <Label>Tender Deadline</Label>
                  <Input type="datetime-local" value={inviteDeadline} onChange={e => setInviteDeadline(e.target.value)} />
                </div>
              </div>
              <Button size="sm" disabled={!inviteInstallerId || invite.isPending}
                onClick={() => invite.mutate({ installerApplicationId: parseInt(inviteInstallerId), tenderDeadline: inviteDeadline || undefined })}>
                {invite.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                Send Invitation
              </Button>
              {invite.error && <p className="text-xs text-destructive mt-2">{String(invite.error)}</p>}
            </div>

            {/* Invitations list */}
            {invitations.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4">No installers invited yet.</p>
            ) : (
              <div className="space-y-3">
                {invitations.map((inv: any) => (
                  <div key={inv.id} className={`border rounded-xl p-5 ${inv.status === "Awarded" ? "border-emerald-300 bg-emerald-50/30" : "border-border"}`}>
                    <div className="flex items-start justify-between flex-wrap gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{inv.companyName || `Installer #${inv.installerApplicationId}`}</span>
                          <Badge variant="outline" className="text-xs">{inv.status}</Badge>
                        </div>
                        {inv.tenderDeadline && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Deadline: {new Date(inv.tenderDeadline).toLocaleString("fi-FI")}
                          </p>
                        )}
                      </div>
                      {/* Award button — only for submitted tenders, not yet awarded */}
                      {inv.status === "Submitted" && !awardedInvite && (
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => setAwardInviteId(inv.id)}>
                          <Trophy className="w-4 h-4 mr-2" />Award
                        </Button>
                      )}
                    </div>
                    {inv.declineReason && (
                      <p className="text-xs text-muted-foreground mt-2">Declined: {inv.declineReason}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Award confirmation */}
            {awardInviteId !== null && (
              <div className="border border-emerald-300 bg-emerald-50/30 rounded-xl p-6 space-y-4">
                <h3 className="font-semibold flex items-center gap-2"><Trophy className="w-4 h-4 text-emerald-600" />Award Project</h3>
                <p className="text-sm text-muted-foreground">Awarding this tender will notify the winning installer. All other invited installers will be notified as unsuccessful.</p>
                <div className="space-y-2">
                  <Label>Award Notes (internal)</Label>
                  <Textarea value={awardNote} onChange={e => setAwardNote(e.target.value)}
                    placeholder="Why was this tender selected? (internal only)" className="min-h-20 resize-y" />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setAwardInviteId(null)}>Cancel</Button>
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" disabled={award.isPending}
                    onClick={() => award.mutate({ winningInviteId: awardInviteId, adminAwardNote: awardNote })}>
                    {award.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm Award"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tenders tab */}
        {tab === "tenders" && (
          <div className="space-y-4">
            {tenders.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4">No tenders submitted yet.</p>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">
                  {tenders.length} tender{tenders.length !== 1 ? "s" : ""} received · Amounts exclude VAT
                </p>
                {tenders
                  .slice()
                  .sort((a: any, b: any) => a.totalAmountExclVat - b.totalAmountExclVat)
                  .map((tender: any) => {
                    const matchingInvite = invitations.find((i: any) => i.tenderId === tender.id);
                    return (
                      <div key={tender.id}>
                        <TenderCard tender={tender} isAwarded={matchingInvite?.status === "Awarded"} />
                        <div className="mt-2 flex gap-2 items-end">
                          <div className="flex-1">
                            <Textarea
                              value={tenderNote[tender.id] ?? tender.adminComparisonNotes ?? ""}
                              onChange={e => setTenderNote(n => ({ ...n, [tender.id]: e.target.value }))}
                              placeholder="Admin comparison notes (internal only)..." className="min-h-16 resize-y text-xs" />
                          </div>
                          <Button size="sm" variant="outline" className="flex-shrink-0"
                            onClick={() => saveTenderNote.mutate({ tenderId: tender.id, note: tenderNote[tender.id] ?? tender.adminComparisonNotes ?? "" })}>
                            Save Note
                          </Button>
                        </div>
                      </div>
                    );
                  })}
              </>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

function InfoCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="border border-border rounded-xl p-4">
      <div className="flex items-center gap-2 mb-1">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
