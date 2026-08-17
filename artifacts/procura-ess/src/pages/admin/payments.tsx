/**
 * Admin Payments — /admin/payments
 *
 * Lists all Stripe payment records with status, amount, RFQ reference,
 * customer, and dispute indicator.
 * Detail view includes full evidence log and admin refund action.
 */

import { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import {
  CreditCard, RefreshCw, AlertCircle, ChevronDown, ChevronUp,
  ExternalLink, ShieldAlert, ArrowLeft,
} from "lucide-react";
import { useRoute, useLocation } from "wouter";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function centsToEur(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return `€${(cents / 100).toFixed(2)}`;
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  pending:  "bg-amber-50 text-amber-700 border border-amber-200",
  paid:     "bg-green-50 text-green-700 border border-green-200",
  failed:   "bg-red-50 text-red-700 border border-red-200",
  refunded: "bg-purple-50 text-purple-700 border border-purple-200",
  disputed: "bg-orange-50 text-orange-700 border border-orange-200",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PAYMENT_STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

interface Payment {
  id: number;
  rfqId: number | null;
  rfqNumber: string | null;
  paymentStatus: string;
  stripeMode: string;
  productName: string;
  priceEurCents: number;
  currency: string;
  vatRatePct: number;
  customerEmail: string | null;
  customerName: string | null;
  refundStatus: string;
  refundedAmountEurCents: number;
  disputeStatus: string;
  stripeDisputeId: string | null;
  checkoutCreatedAt: string;
  paidAt: string | null;
  // Detail fields
  stripePaymentIntentId?: string | null;
  evidence?: Array<{ id: number; eventType: string; occurredAt: string; payload: any; adminNote: string | null }>;
}

// ─── Payment detail (inline) ─────────────────────────────────────────────────

function PaymentDetail({ id }: { id: number }) {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [, navigate] = useLocation();

  // Refund form
  const [showRefund, setShowRefund] = useState(false);
  const [refundCents, setRefundCents] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refunding, setRefunding]     = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refundOk, setRefundOk]       = useState(false);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const r = await fetch(`${BASE}/api/admin/payments/${id}`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        setPayment(await r.json());
      } catch { setError("Failed to load payment."); }
      finally { setLoading(false); }
    })();
  }, [id]);

  async function issueRefund() {
    if (!payment) return;
    const cents = Math.round(parseFloat(refundCents) * 100);
    if (isNaN(cents) || cents <= 0) { setRefundError("Enter a valid positive amount."); return; }
    setRefunding(true);
    setRefundError(null);
    try {
      const r = await fetch(`${BASE}/api/admin/payments/${id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountEurCents: cents, reason: refundReason }),
      });
      if (!r.ok) {
        const b = await r.json().catch(() => ({}));
        throw new Error((b as any).error ?? `HTTP ${r.status}`);
      }
      setRefundOk(true);
      setShowRefund(false);
    } catch (e) {
      setRefundError(e instanceof Error ? e.message : "Refund failed.");
    } finally {
      setRefunding(false);
    }
  }

  if (loading) return <div className="p-8 flex items-center gap-2 text-muted-foreground text-sm"><RefreshCw className="w-4 h-4 animate-spin" />Loading…</div>;
  if (error || !payment) return <div className="p-8 text-sm text-red-600">{error ?? "Not found"}</div>;

  return (
    <AdminLayout>
      <div className="p-8 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/admin/payments")}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />Payments
          </Button>
          <div className="h-4 w-px bg-border" />
          <h1 className="text-xl font-bold">Payment #{payment.id}</h1>
          <StatusBadge status={payment.paymentStatus} />
          {payment.stripeMode === "test" && (
            <span className="text-xs font-semibold uppercase bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">TEST</span>
          )}
        </div>

        {/* Summary card */}
        <Card>
          <CardContent className="p-6">
            <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-4 text-sm">
              {[
                ["RFQ", payment.rfqNumber ?? "—"],
                ["Customer", payment.customerName ?? "—"],
                ["Email", payment.customerEmail ?? "—"],
                ["Product", payment.productName],
                ["Amount (ex. VAT)", centsToEur(payment.priceEurCents)],
                ["VAT rate", `${payment.vatRatePct}%`],
                ["Currency", payment.currency],
                ["Checkout created", fmtDate(payment.checkoutCreatedAt)],
                ["Paid at", fmtDate(payment.paidAt)],
                ["Refund status", payment.refundStatus],
                ["Refunded", centsToEur(payment.refundedAmountEurCents)],
                ["Dispute status", payment.disputeStatus],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <dt className="text-xs text-muted-foreground uppercase tracking-wide">{label}</dt>
                  <dd className="font-medium mt-0.5">{value}</dd>
                </div>
              ))}
            </dl>

            {/* Stripe dashboard link */}
            {payment.stripePaymentIntentId && (
              <div className="mt-4 pt-4 border-t border-border">
                <a
                  href={`https://dashboard.stripe.com/${payment.stripeMode === "test" ? "test/" : ""}payments/${payment.stripePaymentIntentId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary flex items-center gap-1 underline hover:no-underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View in Stripe Dashboard
                </a>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Refund action */}
        {(payment.paymentStatus === "paid" || payment.paymentStatus === "disputed") && !refundOk && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Issue Refund</CardTitle>
              <CardDescription>Admin-controlled refund via Stripe. Partial or full.</CardDescription>
            </CardHeader>
            <CardContent>
              {!showRefund ? (
                <Button variant="outline" size="sm" onClick={() => setShowRefund(true)}>
                  Initiate refund…
                </Button>
              ) : (
                <div className="space-y-3 max-w-sm">
                  <div className="space-y-1.5">
                    <Label>Refund amount (EUR)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        className="pl-7"
                        placeholder="0.00"
                        value={refundCents}
                        onChange={e => setRefundCents(e.target.value)}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Max refundable: {centsToEur(payment.priceEurCents - payment.refundedAmountEurCents)}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Reason</Label>
                    <Input
                      placeholder="e.g. Customer request — project cancelled"
                      value={refundReason}
                      onChange={e => setRefundReason(e.target.value)}
                    />
                  </div>
                  {refundError && (
                    <p className="text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />{refundError}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button size="sm" onClick={issueRefund} disabled={refunding} variant="destructive">
                      {refunding ? <RefreshCw className="w-3.5 h-3.5 mr-1 animate-spin" /> : null}
                      Confirm refund
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setShowRefund(false)}>Cancel</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
        {refundOk && (
          <div className="text-sm text-green-700 flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
            <AlertCircle className="w-4 h-4" />Refund issued successfully. Stripe will process it within 5–10 business days.
          </div>
        )}

        {/* Dispute link */}
        {payment.stripeDisputeId && (
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <ShieldAlert className="w-5 h-5 text-orange-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-orange-700">This payment has an active dispute</p>
                <p className="text-xs text-muted-foreground">Dispute ID: {payment.stripeDisputeId}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/admin/disputes`)}
              >
                View Disputes
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Evidence log */}
        {payment.evidence && payment.evidence.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Evidence Log</CardTitle>
              <CardDescription>Append-only audit trail — chronological order.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border/50">
                {payment.evidence.map(ev => (
                  <div key={ev.id} className="px-6 py-3">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-xs font-mono font-semibold text-primary">{ev.eventType}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{fmtDate(ev.occurredAt)}</span>
                    </div>
                    {ev.adminNote && (
                      <p className="text-sm text-foreground mt-1">{ev.adminNote}</p>
                    )}
                    {ev.payload && (
                      <pre className="text-xs text-muted-foreground mt-1 overflow-x-auto">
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

// ─── Payments list ────────────────────────────────────────────────────────────

export default function PaymentsPage() {
  const [match, params] = useRoute("/admin/payments/:id");

  if (match && params?.id) {
    const id = parseInt(String(params.id), 10);
    if (!isNaN(id)) return <PaymentDetail id={id} />;
  }

  return <PaymentsList />;
}

function PaymentsList() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [, navigate] = useLocation();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${BASE}/api/admin/payments`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setPayments(await r.json());
    } catch { setError("Failed to load payments."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const totalPaid = payments.filter(p => p.paymentStatus === "paid").length;
  const totalRevenue = payments
    .filter(p => p.paymentStatus === "paid")
    .reduce((s, p) => s + p.priceEurCents - (p.refundedAmountEurCents ?? 0), 0);

  return (
    <AdminLayout>
      <div className="p-8 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
            <p className="text-muted-foreground text-sm mt-1">
              All Stripe payment records — {totalPaid} paid, {centsToEur(totalRevenue)} net revenue
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />Refresh
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 px-6 py-4">
                <AlertCircle className="w-4 h-4" />{error}
              </div>
            )}

            {!error && payments.length === 0 && !loading && (
              <div className="text-sm text-muted-foreground px-6 py-10 text-center">
                No payments yet. They appear here after customers initiate Stripe Checkout.
              </div>
            )}

            {payments.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-muted/30">
                    <tr>
                      {["Date", "RFQ", "Customer", "Product", "Amount", "Status", "Dispute", ""].map(h => (
                        <th key={h} className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {payments.map(p => (
                      <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">{fmtDate(p.checkoutCreatedAt)}</td>
                        <td className="py-3 px-4 text-sm font-mono">{p.rfqNumber ?? "—"}</td>
                        <td className="py-3 px-4 text-sm truncate max-w-[140px]">{p.customerName ?? p.customerEmail ?? "—"}</td>
                        <td className="py-3 px-4 text-sm text-muted-foreground truncate max-w-[140px]">{p.productName}</td>
                        <td className="py-3 px-4 text-sm tabular-nums">{centsToEur(p.priceEurCents)}</td>
                        <td className="py-3 px-4"><StatusBadge status={p.paymentStatus} /></td>
                        <td className="py-3 px-4">
                          {p.stripeDisputeId && (
                            <span className="text-xs text-orange-600 flex items-center gap-1">
                              <ShieldAlert className="w-3.5 h-3.5" />Dispute
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => navigate(`/admin/payments/${p.id}`)}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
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
