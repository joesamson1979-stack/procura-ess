/**
 * Admin Disputes — /admin/disputes and /admin/disputes/:id
 *
 * Shows all Stripe chargebacks/disputes with:
 *   - Status, amount, reason, Stripe deadline
 *   - Evidence completeness checklist
 *   - Chronological activity log (from payment_evidence_events)
 *   - Exportable evidence pack (JSON download)
 *   - Admin note append
 *
 * Evidence is NEVER auto-submitted to Stripe in V1 — admin reviews
 * and submits manually via the Stripe Dashboard.
 */

import { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import {
  ShieldAlert, RefreshCw, AlertCircle, CheckCircle2, XCircle,
  Download, ArrowLeft, ExternalLink, Clock,
} from "lucide-react";
import { useRoute, useLocation } from "wouter";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function centsToEur(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return `€${(cents / 100).toFixed(2)}`;
}

const DISPUTE_STATUS_STYLES: Record<string, string> = {
  warning_needs_response: "bg-amber-50 text-amber-700 border border-amber-200",
  needs_response:         "bg-red-50 text-red-700 border border-red-200",
  under_review:           "bg-blue-50 text-blue-700 border border-blue-200",
  charge_refunded:        "bg-purple-50 text-purple-700 border border-purple-200",
  won:                    "bg-green-50 text-green-700 border border-green-200",
  lost:                   "bg-gray-100 text-gray-600 border border-gray-200",
  none:                   "bg-gray-100 text-gray-500 border border-gray-200",
};

function DisputeStatusBadge({ status }: { status: string }) {
  const label = status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${DISPUTE_STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600"}`}>
      {label}
    </span>
  );
}

interface Dispute {
  id: number;
  paymentId: number;
  rfqId: number | null;
  stripeDisputeId: string;
  disputeStatus: string;
  disputeReason: string | null;
  amountEurCents: number;
  currency: string;
  stripeDeadline: string | null;
  isChargeRefunded: boolean;
  evidenceSubmitted: boolean;
  hasTransactionSummary: boolean;
  hasTosAcceptance: boolean;
  hasProductDescription: boolean;
  hasPricingAtPurchase: boolean;
  hasDeliveryEvidence: boolean;
  hasCustomerComms: boolean;
  hasRefundHistory: boolean;
  hasAdminNotes: boolean;
  disputeCreatedAt: string;
  disputeClosedAt: string | null;
  // Detail
  payment?: any;
  evidence?: Array<{ id: number; eventType: string; occurredAt: string; payload: any; adminNote: string | null }>;
  evidencePack?: any;
}

// ─── Dispute detail ───────────────────────────────────────────────────────────

function DisputeDetail({ id }: { id: number }) {
  const [dispute, setDispute]   = useState<Dispute | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [note, setNote]         = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError]   = useState<string | null>(null);
  const [noteOk, setNoteOk]         = useState(false);
  const [, navigate] = useLocation();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/admin/disputes/${id}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setDispute(await r.json());
    } catch { setError("Failed to load dispute."); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  async function appendNote() {
    if (!note.trim()) return;
    setSavingNote(true);
    setNoteError(null);
    try {
      const r = await fetch(`${BASE}/api/admin/disputes/${id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setNote("");
      setNoteOk(true);
      void load(); // refresh to show new evidence entry
    } catch (e) {
      setNoteError(e instanceof Error ? e.message : "Failed to save note.");
    } finally {
      setSavingNote(false);
    }
  }

  function downloadEvidencePack() {
    if (!dispute?.evidencePack) return;
    const blob = new Blob([JSON.stringify(dispute.evidencePack, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chargeback-evidence-${dispute.stripeDisputeId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <div className="p-8 flex items-center gap-2 text-sm text-muted-foreground"><RefreshCw className="w-4 h-4 animate-spin" />Loading…</div>;
  if (error || !dispute) return <div className="p-8 text-sm text-red-600">{error ?? "Not found"}</div>;

  const isUrgent = dispute.disputeStatus === "needs_response" || dispute.disputeStatus === "warning_needs_response";
  const deadlinePassed = dispute.stripeDeadline ? new Date(dispute.stripeDeadline) < new Date() : false;

  const checklist = [
    { key: "hasTransactionSummary", label: "Transaction summary", value: dispute.hasTransactionSummary },
    { key: "hasTosAcceptance",      label: "ToS acceptance evidence", value: dispute.hasTosAcceptance },
    { key: "hasProductDescription", label: "Product description at purchase", value: dispute.hasProductDescription },
    { key: "hasPricingAtPurchase",  label: "Pricing shown at purchase", value: dispute.hasPricingAtPurchase },
    { key: "hasDeliveryEvidence",   label: "Service delivery / report access", value: dispute.hasDeliveryEvidence },
    { key: "hasCustomerComms",      label: "Customer communications", value: dispute.hasCustomerComms },
    { key: "hasRefundHistory",      label: "Refund / cancellation history", value: dispute.hasRefundHistory },
    { key: "hasAdminNotes",         label: "Admin notes", value: dispute.hasAdminNotes },
  ];
  const completedItems = checklist.filter(c => c.value).length;

  return (
    <AdminLayout>
      <div className="p-8 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/admin/disputes")}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />Disputes
          </Button>
          <div className="h-4 w-px bg-border" />
          <h1 className="text-xl font-bold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-orange-600" />
            Dispute
          </h1>
          <DisputeStatusBadge status={dispute.disputeStatus} />
        </div>

        {/* Deadline warning */}
        {isUrgent && dispute.stripeDeadline && (
          <div className={`flex items-start gap-3 rounded-xl px-4 py-3 border ${
            deadlinePassed
              ? "bg-red-50 border-red-200"
              : "bg-amber-50 border-amber-200"
          }`}>
            <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${deadlinePassed ? "text-red-600" : "text-amber-600"}`} />
            <div>
              <p className={`text-sm font-semibold ${deadlinePassed ? "text-red-700" : "text-amber-700"}`}>
                {deadlinePassed ? "Evidence deadline passed" : "Evidence deadline approaching"}
              </p>
              <p className={`text-xs mt-0.5 ${deadlinePassed ? "text-red-600" : "text-amber-600"}`}>
                Stripe deadline: {fmtDate(dispute.stripeDeadline)}.
                Submit evidence via the Stripe Dashboard (no auto-submission in V1).
              </p>
            </div>
          </div>
        )}

        {/* Summary */}
        <Card>
          <CardContent className="p-6">
            <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-4 text-sm">
              {[
                ["Stripe Dispute ID", dispute.stripeDisputeId],
                ["Reason", dispute.disputeReason ?? "—"],
                ["Amount", centsToEur(dispute.amountEurCents)],
                ["Stripe Deadline", fmtDate(dispute.stripeDeadline)],
                ["Charge Refunded", dispute.isChargeRefunded ? "Yes" : "No"],
                ["Evidence Submitted", dispute.evidenceSubmitted ? "Yes (Stripe Dashboard)" : "No"],
                ["Dispute Created", fmtDate(dispute.disputeCreatedAt)],
                ["Dispute Closed", fmtDate(dispute.disputeClosedAt)],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <dt className="text-xs text-muted-foreground uppercase tracking-wide">{label}</dt>
                  <dd className="font-medium mt-0.5">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 pt-4 border-t border-border flex gap-3">
              <a
                href={`https://dashboard.stripe.com/disputes/${dispute.stripeDisputeId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary flex items-center gap-1 underline hover:no-underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />Submit evidence in Stripe Dashboard
              </a>
              <Button variant="outline" size="sm" onClick={downloadEvidencePack}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export evidence pack (JSON)
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Evidence checklist */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Evidence Completeness</CardTitle>
            <CardDescription>{completedItems}/{checklist.length} items present</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {checklist.map(c => (
                <li key={c.key} className="flex items-center gap-2.5 text-sm">
                  {c.value
                    ? <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                    : <XCircle className="w-4 h-4 text-muted-foreground/40 flex-shrink-0" />
                  }
                  <span className={c.value ? "text-foreground" : "text-muted-foreground"}>{c.label}</span>
                </li>
              ))}
            </ul>
            {!dispute.hasDeliveryEvidence && (
              <div className="mt-3 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">
                  No report delivery evidence recorded. Ask the admin team to add a note confirming
                  when and how the report was delivered to the customer.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Admin note */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Append Admin Note</CardTitle>
            <CardDescription>Notes are appended to the evidence log and cannot be edited.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              rows={3}
              placeholder="e.g. 'Report delivered by email on 2026-08-01. Customer confirmed receipt on 2026-08-02.'"
              value={note}
              onChange={e => setNote(e.target.value)}
            />
            {noteError && <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{noteError}</p>}
            {noteOk && <p className="text-xs text-green-600">Note added to evidence log.</p>}
            <Button size="sm" onClick={appendNote} disabled={savingNote || !note.trim()}>
              {savingNote ? <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
              Append note
            </Button>
          </CardContent>
        </Card>

        {/* Evidence log */}
        {dispute.evidence && dispute.evidence.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Chronological Evidence Log</CardTitle>
              <CardDescription>Append-only — cannot be edited or deleted.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border/50">
                {dispute.evidence.map(ev => (
                  <div key={ev.id} className="px-6 py-3">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-xs font-mono font-semibold text-primary">{ev.eventType}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap flex items-center gap-1">
                        <Clock className="w-3 h-3" />{fmtDate(ev.occurredAt)}
                      </span>
                    </div>
                    {ev.adminNote && <p className="text-sm text-foreground mt-1">{ev.adminNote}</p>}
                    {ev.payload && Object.keys(ev.payload).length > 0 && (
                      <pre className="text-xs text-muted-foreground mt-1 overflow-x-auto whitespace-pre-wrap break-all">
                        {JSON.stringify(ev.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}

// ─── Disputes list ────────────────────────────────────────────────────────────

export default function DisputesPage() {
  const [match, params] = useRoute("/admin/disputes/:id");

  if (match && params?.id) {
    const id = parseInt(String(params.id), 10);
    if (!isNaN(id)) return <DisputeDetail id={id} />;
  }

  return <DisputesList />;
}

function DisputesList() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [, navigate] = useLocation();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${BASE}/api/admin/disputes`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setDisputes(await r.json());
    } catch { setError("Failed to load disputes."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const openCount = disputes.filter(d => !["won", "lost", "charge_refunded"].includes(d.disputeStatus)).length;

  return (
    <AdminLayout>
      <div className="p-8 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-orange-600" />
              Disputes
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {openCount > 0
                ? `${openCount} open dispute${openCount > 1 ? "s" : ""} requiring attention`
                : "No open disputes"}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />Refresh
          </Button>
        </div>

        {openCount > 0 && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-amber-800">Action required</p>
              <p className="text-amber-700 mt-0.5">
                Submit evidence for open disputes via the Stripe Dashboard before the deadline.
                Evidence is <strong>never auto-submitted</strong> from this UI — admin review required.
              </p>
            </div>
          </div>
        )}

        <Card>
          <CardContent className="p-0">
            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 px-6 py-4">
                <AlertCircle className="w-4 h-4" />{error}
              </div>
            )}

            {!error && disputes.length === 0 && !loading && (
              <div className="text-sm text-muted-foreground px-6 py-10 text-center">
                No disputes. Disputes appear here when Stripe reports a chargeback on a payment.
              </div>
            )}

            {disputes.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-muted/30">
                    <tr>
                      {["Created", "Dispute ID", "Reason", "Amount", "Status", "Deadline", "Evidence", ""].map(h => (
                        <th key={h} className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {disputes.map(d => {
                      const deadlinePassed = d.stripeDeadline ? new Date(d.stripeDeadline) < new Date() : false;
                      const checklist = [
                        d.hasTransactionSummary, d.hasTosAcceptance, d.hasProductDescription,
                        d.hasPricingAtPurchase, d.hasDeliveryEvidence, d.hasCustomerComms,
                        d.hasRefundHistory, d.hasAdminNotes,
                      ];
                      const completedItems = checklist.filter(Boolean).length;
                      return (
                        <tr key={d.id} className="hover:bg-muted/30 transition-colors">
                          <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">{fmtDate(d.disputeCreatedAt)}</td>
                          <td className="py-3 px-4 text-xs font-mono text-muted-foreground truncate max-w-[120px]">{d.stripeDisputeId}</td>
                          <td className="py-3 px-4 text-sm">{d.disputeReason ?? "—"}</td>
                          <td className="py-3 px-4 text-sm tabular-nums">{centsToEur(d.amountEurCents)}</td>
                          <td className="py-3 px-4"><DisputeStatusBadge status={d.disputeStatus} /></td>
                          <td className={`py-3 px-4 text-xs whitespace-nowrap ${deadlinePassed ? "text-red-600 font-semibold" : "text-muted-foreground"}`}>
                            {fmtDate(d.stripeDeadline)}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <span className={completedItems === 8 ? "text-green-600" : "text-amber-600"}>
                              {completedItems}/8
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => navigate(`/admin/disputes/${d.id}`)}
                            >
                              View
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
