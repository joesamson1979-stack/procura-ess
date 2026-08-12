import { useState, useEffect, useRef } from "react";
import { useLocation, useParams, Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { useGetRfq, useUpdateRfq, getGetRfqQueryKey, useListQuotes, useCreateQuote, getListQuotesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { ArrowLeft, Building2, User, MapPin, Zap, Calendar, Battery, Phone, Mail, Loader2, Save, Users, Factory, FileText, Plus, FolderKanban, Calculator, Sun } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { StatusBadge } from "./dashboard";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { RfqUpdateStatus } from "@workspace/api-client-react";

const STATUSES: RfqUpdateStatus[] = ['New', 'InReview', 'Quoted', 'Won', 'Lost', 'Cancelled'];

export default function RfqDetailPage() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: rfq, isLoading } = useGetRfq(id, { query: { enabled: !!id, queryKey: getGetRfqQueryKey(id) } });
  const updateRfq = useUpdateRfq();
  
  const { data: quotes, isLoading: quotesLoading } = useListQuotes({ rfqId: id }, { query: { enabled: !!id, queryKey: getListQuotesQueryKey({ rfqId: id }) } });
  const createQuote = useCreateQuote();

  const [notes, setNotes] = useState("");
  const [qualifying, setQualifying] = useState(false);
  const [qualifyError, setQualifyError] = useState<string | null>(null);
  const [qualifiedProject, setQualifiedProject] = useState<{ id: number; projectNumber: string } | null>(null);
  const initializedForId = useRef<number | null>(null);

  useEffect(() => {
    if (rfq && initializedForId.current !== rfq.id) {
      setNotes(rfq.adminNotes || "");
      initializedForId.current = rfq.id;
    }
  }, [rfq]);

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (!rfq) {
    return (
      <AdminLayout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold mb-4 text-foreground">RFQ Not Found</h2>
          <Button onClick={() => setLocation("/admin/rfqs")}>Back to RFQ List</Button>
        </div>
      </AdminLayout>
    );
  }

  const handleStatusChange = (newStatus: RfqUpdateStatus) => {
    updateRfq.mutate(
      { id, data: { status: newStatus } },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetRfqQueryKey(id), data);
          toast({
            title: "Status Updated",
            description: `RFQ status changed to ${newStatus}`,
          });
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Update failed",
            description: "Could not update RFQ status",
          });
        }
      }
    );
  };

  const handleNotesSave = () => {
    updateRfq.mutate(
      { id, data: { adminNotes: notes } },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetRfqQueryKey(id), data);
          toast({
            title: "Notes Saved",
            description: "Internal notes have been updated.",
          });
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Update failed",
            description: "Could not save notes",
          });
        }
      }
    );
  };

  const handleQualify = async () => {
    setQualifying(true);
    setQualifyError(null);
    try {
      const res = await fetch(`/api/rfqs/${id}/qualify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (res.status === 409) {
        const data = await res.json();
        setQualifiedProject({ id: data.projectId, projectNumber: data.projectNumber });
        toast({ title: "Project already exists", description: `Project ${data.projectNumber} was created earlier.` });
        return;
      }
      if (!res.ok) throw new Error(await res.text());
      const project = await res.json();
      setQualifiedProject({ id: project.id, projectNumber: project.projectNumber });
      queryClient.setQueryData(getGetRfqQueryKey(id), (old: any) => old ? { ...old, status: "InReview" } : old);
      toast({ title: "Project created", description: `${project.projectNumber} is ready for the tender pipeline.` });
    } catch (e: any) {
      setQualifyError(e.message || "Failed to qualify RFQ");
    } finally {
      setQualifying(false);
    }
  };

  const handleCreateQuote = () => {
    createQuote.mutate(
      { data: { rfqId: id } },
      {
        onSuccess: (newQuote) => {
          toast({ title: "Quote created", description: "Navigating to quote builder..." });
          setLocation(`/admin/quotes/${newQuote.id}`);
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to create quote" });
        }
      }
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="shrink-0 rounded-full bg-muted/50 hover:bg-muted">
            <Link href="/admin/rfqs">
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">{rfq.rfqNumber}</h1>
                <StatusBadge status={rfq.status} />
              </div>
              <p className="text-muted-foreground text-sm">
                Submitted on {format(new Date(rfq.createdAt), "MMMM d, yyyy 'at' HH:mm")}
              </p>
            </div>
            
            <div className="flex items-center gap-3 bg-card border border-border p-2 rounded-lg shadow-sm">
              <span className="text-sm font-medium text-muted-foreground whitespace-nowrap pl-2">Update Status:</span>
              <Select value={rfq.status} onValueChange={(v) => handleStatusChange(v as RfqUpdateStatus)}>
                <SelectTrigger className="w-[140px] font-semibold border-none bg-transparent focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => (
                    <SelectItem key={s} value={s}>{s === 'InReview' ? 'In Review' : s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Project Details */}
            <Card className="border-border shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border">
                <CardTitle>Project Specifications</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                  <DetailItem icon={Building2} label="Project Type" value={rfq.projectType} />
                  <DetailItem icon={MapPin} label="Location" value={rfq.municipality} />
                  <DetailItem icon={Users} label="Segment" value={rfq.customerType === 'residential' ? 'Residential' : 'Commercial & Industrial'} />
                  <DetailItem icon={Calendar} label="Target Date" value={rfq.targetInstallationDate || 'Not specified'} />
                  
                  <div className="col-span-1 sm:col-span-2 border-t border-border/50 pt-6 mt-2 grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                    <DetailItem icon={Battery} label="Requested Capacity" value={rfq.requestedCapacityKwh ? `${rfq.requestedCapacityKwh} kWh` : 'To be sized'} />
                    <DetailItem icon={Factory} label="Preferred Brand" value={rfq.preferredManufacturer || 'Any tier-1'} />
                  </div>

                  <div className="col-span-1 sm:col-span-2 border-t border-border/50 pt-6 mt-2">
                    <h4 className="text-sm font-semibold text-foreground mb-4">Technical Requirements</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <RequirementItem label="Existing Solar PV" value={rfq.hasSolar} details={rfq.hasSolar ? `${rfq.existingSolarCapacityKwp} kWp ${rfq.existingInverter ? `(${rfq.existingInverter})` : ''}` : null} />
                      <RequirementItem label="Backup Power Required" value={rfq.backupRequired} />
                      <RequirementItem label="VPP / FCR Interest" value={rfq.vppInterest} />
                    </div>
                  </div>
                  
                  {rfq.notes && (
                    <div className="col-span-1 sm:col-span-2 border-t border-border/50 pt-6 mt-2">
                      <h4 className="text-sm font-semibold text-foreground mb-2">Customer Notes</h4>
                      <div className="p-4 bg-muted/30 rounded-lg text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                        {rfq.notes}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <CalculatorSnapshotCard rfq={rfq} />
          </div>

          <div className="space-y-6">
            {/* Contact Details */}
            <Card className="border-border shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border">
                <CardTitle>Customer Details</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="font-semibold text-lg text-foreground mb-2">{rfq.company}</div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span>{rfq.contactName}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <a href={`mailto:${rfq.email}`} className="text-primary hover:underline">{rfq.email}</a>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <a href={`tel:${rfq.phone}`} className="text-primary hover:underline">{rfq.phone}</a>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Internal Notes */}
            <Card className="border-border shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle>Internal Notes</CardTitle>
                  <CardDescription>Visible only to admin team</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <Textarea 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes about pricing, availability, or correspondence..."
                  className="min-h-32 resize-y text-sm bg-background"
                />
                <Button 
                  onClick={handleNotesSave} 
                  disabled={updateRfq.isPending}
                  className="w-full"
                >
                  {updateRfq.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Save Notes
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Qualify to Project */}
        <Card className="border-border shadow-sm">
          <CardHeader className="bg-muted/10 border-b border-border flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Tender Pipeline</CardTitle>
              <CardDescription>Qualify this RFQ into the sealed-tender project pipeline</CardDescription>
            </div>
            {qualifiedProject ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-emerald-700 font-medium">Project created</span>
                <Button size="sm" variant="outline" asChild>
                  <a href={`/admin/projects/${qualifiedProject.id}`}>
                    <FolderKanban className="w-4 h-4 mr-2" />
                    Open {qualifiedProject.projectNumber}
                  </a>
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleQualify}
                disabled={qualifying || rfq.status === 'Won' || rfq.status === 'Lost' || rfq.status === 'Cancelled'}
                className="gap-2"
              >
                {qualifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderKanban className="w-4 h-4" />}
                Qualify to Project
              </Button>
            )}
          </CardHeader>
          {qualifyError && (
            <div className="px-6 py-3 bg-destructive/10 border-b border-destructive/20 text-sm text-destructive">{qualifyError}</div>
          )}
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">
              Qualifying creates a project pre-populated with all RFQ details. You can then invite approved installers to submit sealed tenders.
              {rfq.status === 'Won' || rfq.status === 'Lost' || rfq.status === 'Cancelled'
                ? " This RFQ is finalised and cannot be qualified."
                : ""}
            </p>
          </CardContent>
        </Card>

        {/* Quotes Section */}
        <Card className="border-border shadow-sm">
          <CardHeader className="bg-muted/10 border-b border-border flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Quotes</CardTitle>
              <CardDescription>Manage commercial proposals for this RFQ</CardDescription>
            </div>
            {quotes && quotes.some(q => q.status === 'Sent' || q.status === 'Accepted') ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <Button disabled className="gap-2">
                      <Plus className="w-4 h-4" />
                      Create Quote
                    </Button>
                  </div>
                </TooltipTrigger>
                <TooltipContent>Cannot create new quotes (existing quote is Sent or Accepted)</TooltipContent>
              </Tooltip>
            ) : rfq.status === 'Won' || rfq.status === 'Lost' || rfq.status === 'Cancelled' ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <Button disabled className="gap-2">
                      <Plus className="w-4 h-4" />
                      Create Quote
                    </Button>
                  </div>
                </TooltipTrigger>
                <TooltipContent>Cannot create quotes for finalised RFQs</TooltipContent>
              </Tooltip>
            ) : (
              <Button onClick={handleCreateQuote} disabled={createQuote.isPending} className="gap-2">
                {createQuote.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create Quote
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {quotesLoading ? (
              <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : quotes && quotes.length > 0 ? (
              <div className="divide-y divide-border">
                {quotes.map((quote) => (
                  <Link key={quote.id} href={`/admin/quotes/${quote.id}`}>
                    <div className="flex items-center justify-between p-4 hover:bg-muted/50 cursor-pointer transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{quote.quoteNumber}</div>
                          <div className="text-sm text-muted-foreground">
                            {quote.validUntil ? `Valid until ${format(new Date(quote.validUntil), "MMM d, yyyy")}` : 'No expiry set'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <StatusBadge status={quote.status} />
                        <ArrowLeft className="w-4 h-4 text-muted-foreground rotate-180" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                  <FileText className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-foreground">No quotes yet</h3>
                <p className="text-muted-foreground text-sm mt-1 max-w-sm mx-auto mb-4">
                  Create the first commercial proposal for this RFQ.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </AdminLayout>
  );
}

interface CalcSnapshot {
  batteryKwh?: number;
  batteryKw?: number;
  annualConsumption?: number;
  solarKwp?: number;
  vpp?: boolean;
  tariff?: string;
  location?: string;
  scenarios?: Array<{
    label?: string;
    annualBenefit?: number;
    paybackYears?: number;
    tenYearReturn?: number;
  }>;
}

// Runtime validation — the snapshot originates from a public endpoint, so every
// displayed field is type-checked; malformed fields become undefined and render as "—".
const asNum = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
const asStr = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

function parseSnapshot(raw: unknown): CalcSnapshot | null {
  let obj: unknown = raw;
  if (typeof raw === "string") {
    try { obj = JSON.parse(raw); } catch { return null; }
  }
  if (obj == null || typeof obj !== "object" || Array.isArray(obj)) return null;
  const o = obj as Record<string, unknown>;
  const scenarios = Array.isArray(o.scenarios)
    ? o.scenarios
        .filter((s): s is Record<string, unknown> => s != null && typeof s === "object" && !Array.isArray(s))
        .map(s => ({
          label: asStr(s.label),
          annualBenefit: asNum(s.annualBenefit),
          paybackYears: asNum(s.paybackYears),
          tenYearReturn: asNum(s.tenYearReturn),
        }))
    : undefined;
  const snap: CalcSnapshot = {
    batteryKwh: asNum(o.batteryKwh),
    batteryKw: asNum(o.batteryKw),
    annualConsumption: asNum(o.annualConsumption),
    solarKwp: asNum(o.solarKwp),
    vpp: typeof o.vpp === "boolean" ? o.vpp : undefined,
    tariff: asStr(o.tariff),
    location: asStr(o.location),
    scenarios,
  };
  const hasData = Object.values(snap).some(v => v !== undefined);
  return hasData ? snap : null;
}

const eur = (n: number) =>
  new Intl.NumberFormat("fi-FI", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

function CalculatorSnapshotCard({ rfq }: { rfq: unknown }) {
  const snap = parseSnapshot((rfq as { calculatorSnapshot?: unknown })?.calculatorSnapshot);
  if (!snap) return null;

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="bg-muted/10 border-b border-border">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-primary" />
          <CardTitle>From Customer's Calculator</CardTitle>
        </div>
        <CardDescription>Indicative — from customer's calculator session</CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-6 gap-x-8">
          <DetailItem
            icon={Battery}
            label="Battery"
            value={
              snap.batteryKwh != null
                ? `${snap.batteryKwh} kWh${snap.batteryKw != null ? ` / ${snap.batteryKw} kW` : ""}`
                : "—"
            }
          />
          <DetailItem
            icon={Sun}
            label="Solar"
            value={snap.solarKwp != null && snap.solarKwp > 0 ? `${snap.solarKwp} kWp` : "None"}
          />
          <DetailItem icon={Zap} label="VPP / FCR" value={snap.vpp ? "Included" : "Not included"} />
          <DetailItem
            icon={FileText}
            label="Tariff"
            value={snap.tariff ? snap.tariff.charAt(0).toUpperCase() + snap.tariff.slice(1) : "—"}
          />
          <DetailItem
            icon={Building2}
            label="Annual Consumption"
            value={snap.annualConsumption != null ? `${snap.annualConsumption.toLocaleString("fi-FI")} kWh` : "—"}
          />
        </div>

        {snap.scenarios && snap.scenarios.length > 0 && (
          <div className="border-t border-border/50 pt-5">
            <h4 className="text-sm font-semibold text-foreground mb-3">Indicative Scenarios</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {snap.scenarios.map((s, i) => (
                <div key={i} className="p-4 rounded-lg border border-border/50 bg-muted/10">
                  <div className="text-sm font-medium text-foreground mb-2">{s.label ?? `Scenario ${i + 1}`}</div>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Annual benefit</span>
                      <span className="font-semibold text-foreground">{s.annualBenefit != null ? `${eur(s.annualBenefit)}/yr` : "—"}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Payback</span>
                      <span className="font-semibold text-foreground">{s.paybackYears != null ? `${s.paybackYears.toFixed(1)} yrs` : "—"}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">10-yr return</span>
                      <span className="font-semibold text-foreground">{s.tenYearReturn != null ? eur(s.tenYearReturn) : "—"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          All figures are indicative — from the customer's calculator session. They do not reflect a formal quote.
        </p>
      </CardContent>
    </Card>
  );
}

function DetailItem({ icon: Icon, label, value }: { icon: any, label: string, value: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        <Icon className="w-4 h-4" />
        <span>{label}</span>
      </div>
      <div className="font-semibold text-foreground">{value}</div>
    </div>
  );
}

function RequirementItem({ label, value, details }: { label: string, value: boolean, details?: string | null }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border border-border/50 bg-muted/10">
      <div className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${value ? 'bg-primary text-primary-foreground' : 'bg-muted-foreground/30 text-background'}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-2.5 h-2.5">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <div>
        <div className={`text-sm font-medium ${value ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</div>
        {details && <div className="text-xs text-muted-foreground mt-1">{details}</div>}
      </div>
    </div>
  );
}
