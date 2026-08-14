/**
 * Admin Billing & Fee Events page — /admin/billing
 *
 * Two sections:
 *  1. Fee Configuration: admin-configurable opportunity fee rate (euro-cents → EUR display)
 *  2. Fee Events: audit table of every fee event, with inline status update
 *
 * Data isolation: fee events displayed here show only project number/title,
 * customer company, installer company, fee amount, and status.
 * No supplier pricing, no competing installer tender data, no quote line items.
 */

import { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import {
  Euro, Pencil, X, Check, RefreshCw, AlertCircle, Info, ChevronDown, ChevronUp,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// ─── Types ────────────────────────────────────────────────────────────────────

interface FeeConfig {
  id:                number | null;
  opportunityType:   string;
  feeAmountEurCents: number;
  currency:          string;
  label:             string;
  notes:             string | null;
  isActive:          boolean;
}

interface FeeEvent {
  id:                     number;
  projectId:              number;
  invitationId:           number;
  installerApplicationId: number;
  opportunityType:        string;
  feeAmountEurCents:      number;
  currency:               string;
  status:                 string;
  waiverReason:           string | null;
  triggeredBy:            string;
  triggeredAt:            string;
  adminNotes:             string | null;
  projectNumber:          string;
  projectTitle:           string | null;
  customerCompany:        string;
  installerCompany:       string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const FEE_STATUSES = ["waived", "pending", "invoiced", "paid", "credited_cancelled"] as const;

const STATUS_STYLES: Record<string, string> = {
  waived:             "bg-gray-100 text-gray-600 border border-gray-200",
  pending:            "bg-amber-50 text-amber-700 border border-amber-200",
  invoiced:           "bg-blue-50 text-blue-700 border border-blue-200",
  paid:               "bg-green-50 text-green-700 border border-green-200",
  credited_cancelled: "bg-purple-50 text-purple-600 border border-purple-200",
};

const STATUS_LABELS: Record<string, string> = {
  waived:             "Waived",
  pending:            "Pending",
  invoiced:           "Invoiced",
  paid:               "Paid",
  credited_cancelled: "Credited / Cancelled",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function centsToEur(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fi-FI", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[status] ?? STATUS_STYLES.pending}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FeeConfigCard() {
  const [config, setConfig]     = useState<FeeConfig | null>(null);
  const [loading, setLoading]   = useState(true);
  const [editing, setEditing]   = useState(false);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [eurInput, setEurInput] = useState("");
  const [notesInput, setNotesInput] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/admin/fee-config`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setConfig(await r.json());
    } catch { setError("Failed to load fee configuration."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function startEdit() {
    if (!config) return;
    setEurInput((config.feeAmountEurCents / 100).toFixed(2));
    setNotesInput(config.notes ?? "");
    setError(null);
    setEditing(true);
  }

  async function save() {
    const parsed = parseFloat(eurInput);
    if (isNaN(parsed) || parsed < 0) {
      setError("Fee amount must be zero or a positive number (e.g. 0.00 or 500.00).");
      return;
    }
    const cents = Math.round(parsed * 100);
    setSaving(true);
    setError(null);
    try {
      const r = await fetch(`${BASE}/api/admin/fee-config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feeAmountEurCents: cents, notes: notesInput }),
      });
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? `HTTP ${r.status}`);
      }
      setConfig(await r.json());
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <RefreshCw className="w-4 h-4 animate-spin" />Loading fee configuration…
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Euro className="w-4 h-4 text-primary" />
              Opportunity Fee Configuration
            </CardTitle>
            <CardDescription className="mt-1">
              Fixed fee charged to verified installers when a qualified C&amp;I tender
              invitation is dispatched. Independent of tender outcome or value.
              Founding-cohort default: <strong>€0 (fee-free)</strong>.
            </CardDescription>
          </div>
          {!editing && (
            <Button variant="outline" size="sm" onClick={startEdit} className="shrink-0">
              <Pencil className="w-3.5 h-3.5 mr-1.5" />Edit
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!editing ? (
          <div className="space-y-3">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold tabular-nums">
                {centsToEur(config?.feeAmountEurCents ?? 0)}
              </span>
              {(config?.feeAmountEurCents ?? 0) === 0 && (
                <span className="text-xs font-semibold uppercase tracking-wide bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded">
                  Fee-free · Founding cohort
                </span>
              )}
            </div>
            {config?.notes && (
              <p className="text-sm text-muted-foreground">{config.notes}</p>
            )}
            <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5">
              <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-blue-700 leading-relaxed">
                Changing this rate affects <strong>future invitations only</strong>.
                Fee amounts on existing events are frozen at dispatch time and are
                never retroactively updated.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 max-w-sm">
            <div className="space-y-1.5">
              <Label htmlFor="fee-eur">Fee amount (EUR)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
                <Input
                  id="fee-eur"
                  className="pl-7"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={eurInput}
                  onChange={e => setEurInput(e.target.value)}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Enter 0.00 to keep the founding-cohort fee-free rate.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fee-notes">Admin notes (optional)</Label>
              <Textarea
                id="fee-notes"
                rows={2}
                placeholder="E.g. 'Cohort 2 rate effective 1 Sep 2026'"
                value={notesInput}
                onChange={e => setNotesInput(e.target.value)}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600">
                <AlertCircle className="w-4 h-4" />{error}
              </div>
            )}

            <div className="flex gap-2">
              <Button onClick={save} disabled={saving} size="sm">
                {saving ? <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Check className="w-3.5 h-3.5 mr-1.5" />}
                Save
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { setEditing(false); setError(null); }}>
                <X className="w-3.5 h-3.5 mr-1.5" />Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Fee event row (with inline status update) ────────────────────────────────

function FeeEventRow({ event, onUpdate }: { event: FeeEvent; onUpdate: (updated: FeeEvent) => void }) {
  const [expanded, setExpanded]     = useState(false);
  const [statusSel, setStatusSel]   = useState(event.status);
  const [notesSel, setNotesSel]     = useState(event.adminNotes ?? "");
  const [saving, setSaving]         = useState(false);
  const [saveErr, setSaveErr]       = useState<string | null>(null);

  async function patch() {
    setSaving(true);
    setSaveErr(null);
    try {
      const r = await fetch(`${BASE}/api/admin/fee-events/${event.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusSel, adminNotes: notesSel }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const updated: FeeEvent = await r.json();
      onUpdate(updated);
      setExpanded(false);
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <tr className="hover:bg-muted/30 transition-colors">
        <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
          {fmtDate(event.triggeredAt)}
        </td>
        <td className="py-3 px-4">
          <p className="text-sm font-medium">{event.projectNumber}</p>
          {event.projectTitle && (
            <p className="text-xs text-muted-foreground truncate max-w-[180px]">{event.projectTitle}</p>
          )}
        </td>
        <td className="py-3 px-4 text-sm text-muted-foreground truncate max-w-[160px]">
          {event.installerCompany}
        </td>
        <td className="py-3 px-4 text-sm tabular-nums">
          {centsToEur(event.feeAmountEurCents)}
        </td>
        <td className="py-3 px-4">
          <StatusBadge status={event.status} />
        </td>
        <td className="py-3 px-4 text-right">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => { setExpanded(e => !e); setSaveErr(null); }}
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span className="ml-1">{expanded ? "Close" : "Update"}</span>
          </Button>
        </td>
      </tr>

      {expanded && (
        <tr className="bg-muted/20 border-t border-border/50">
          <td colSpan={6} className="px-4 py-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Status</label>
                <select
                  value={statusSel}
                  onChange={e => setStatusSel(e.target.value)}
                  className="text-sm border border-input rounded-md px-2 py-1.5 bg-background"
                >
                  {FEE_STATUSES.map(s => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 flex-1 min-w-[200px]">
                <label className="text-xs font-medium text-muted-foreground">Admin notes</label>
                <Input
                  value={notesSel}
                  onChange={e => setNotesSel(e.target.value)}
                  placeholder="Optional internal notes…"
                  className="text-sm"
                />
              </div>
              <Button size="sm" onClick={patch} disabled={saving}>
                {saving ? <RefreshCw className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Check className="w-3.5 h-3.5 mr-1" />}
                Save
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setExpanded(false)}>Cancel</Button>
              {saveErr && (
                <span className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />{saveErr}
                </span>
              )}
            </div>
            {event.waiverReason && (
              <p className="text-xs text-muted-foreground mt-2">
                Waiver reason: <code className="bg-muted px-1 rounded">{event.waiverReason}</code>
              </p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Fee Events Table ─────────────────────────────────────────────────────────

function FeeEventsTable() {
  const [events, setEvents]   = useState<FeeEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${BASE}/api/admin/fee-events`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setEvents(await r.json());
    } catch { setError("Failed to load fee events."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function handleUpdate(updated: FeeEvent) {
    setEvents(evs => evs.map(e => e.id === updated.id ? updated : e));
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Opportunity Fee Events</CardTitle>
            <CardDescription>
              One record per tender invitation dispatched. Fee amount is frozen at
              dispatch time. Updating a row status here does not trigger any payment.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {error && (
          <div className="flex items-center gap-2 text-sm text-red-600 px-6 py-4">
            <AlertCircle className="w-4 h-4" />{error}
          </div>
        )}

        {!error && events.length === 0 && !loading && (
          <div className="text-sm text-muted-foreground px-6 py-8 text-center">
            No fee events yet. Events are created automatically when tender invitations are
            dispatched to verified installers.
          </div>
        )}

        {events.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/30">
                <tr>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground">Date</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground">Project</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground">Installer</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground">Amount</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground">Status</th>
                  <th className="py-2.5 px-4 text-right text-xs font-semibold text-muted-foreground"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {events.map(ev => (
                  <FeeEventRow key={ev.id} event={ev} onUpdate={handleUpdate} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function BillingPage() {
  return (
    <AdminLayout>
      <div className="p-8 max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Billing & Fee Events</h1>
          <p className="text-muted-foreground mt-1">
            ProcuraESS uses a fixed qualified-opportunity fee model. Customers use
            feasibility screening and procurement free of charge. Verified installers
            join the network without a membership fee. A fixed, disclosed fee may apply
            when a verified installer receives a qualified C&amp;I tender invitation.
          </p>
        </div>

        {/* Fee configuration */}
        <FeeConfigCard />

        {/* Fee events audit table */}
        <FeeEventsTable />
      </div>
    </AdminLayout>
  );
}
