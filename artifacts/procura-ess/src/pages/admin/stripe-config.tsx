/**
 * Admin Stripe Payment Configuration — /admin/stripe-config
 *
 * Lets the operator configure the Professional Feasibility Report product:
 *   - Price in EUR (cent-level precision)
 *   - Product name and description (snapshot-frozen at checkout time)
 *   - VAT rate %
 *   - Terms of Service version string
 *   - isActive toggle (live-mode gate)
 *
 * Important: changing price/description DOES NOT affect existing payments.
 * The values are frozen at checkout creation time.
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
  CreditCard, Pencil, X, Check, RefreshCw, AlertCircle, Info,
  ShieldCheck, ShieldOff,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface StripeConfig {
  id: number | null;
  productKey: string;
  productName: string;
  productDescription: string;
  priceEurCents: number;
  currency: string;
  vatRatePct: number;
  termsVersion: string;
  isActive: boolean;
  notes: string | null;
}

function centsToEur(cents: number): string {
  return (cents / 100).toFixed(2);
}

export default function StripeConfigPage() {
  const [config, setConfig]     = useState<StripeConfig | null>(null);
  const [loading, setLoading]   = useState(true);
  const [editing, setEditing]   = useState(false);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState<string | null>(null);

  // Edit form state
  const [eurInput, setEurInput]     = useState("");
  const [nameInput, setNameInput]   = useState("");
  const [descInput, setDescInput]   = useState("");
  const [vatInput, setVatInput]     = useState("");
  const [tosInput, setTosInput]     = useState("");
  const [activeInput, setActiveInput] = useState(false);
  const [notesInput, setNotesInput] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/admin/stripe-config`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setConfig(await r.json());
    } catch { setError("Failed to load Stripe configuration."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function startEdit() {
    if (!config) return;
    setEurInput(centsToEur(config.priceEurCents));
    setNameInput(config.productName);
    setDescInput(config.productDescription);
    setVatInput(String(config.vatRatePct));
    setTosInput(config.termsVersion);
    setActiveInput(config.isActive);
    setNotesInput(config.notes ?? "");
    setError(null);
    setEditing(true);
  }

  async function save() {
    const parsed = parseFloat(eurInput);
    if (isNaN(parsed) || parsed < 0) {
      setError("Price must be zero or a positive number (e.g. 0.00 or 2500.00).");
      return;
    }
    const vatParsed = parseInt(vatInput, 10);
    if (isNaN(vatParsed) || vatParsed < 0 || vatParsed > 100) {
      setError("VAT rate must be 0–100.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const r = await fetch(`${BASE}/api/admin/stripe-config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceEurCents: Math.round(parsed * 100),
          productName: nameInput,
          productDescription: descInput,
          vatRatePct: vatParsed,
          termsVersion: tosInput,
          isActive: activeInput,
          notes: notesInput || null,
        }),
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
      <AdminLayout>
        <div className="p-8 flex items-center gap-2 text-muted-foreground text-sm">
          <RefreshCw className="w-4 h-4 animate-spin" />Loading…
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-8 max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Stripe Payment Configuration</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Configure the Professional Feasibility Report product. Changing these values
            does <strong>not</strong> affect existing payments — price and description are
            snapshot-frozen at checkout creation time.
          </p>
        </div>

        {/* Live-mode warning */}
        {config?.isActive && (
          <div className="flex items-start gap-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-xl px-4 py-3">
            <ShieldCheck className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-green-800 dark:text-green-300">Payment active</p>
              <p className="text-xs text-green-700 dark:text-green-400 mt-0.5">
                Online payment is enabled. Customers will be directed to Stripe Checkout after RFQ submission.
              </p>
            </div>
          </div>
        )}

        {config && !config.isActive && (
          <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3">
            <ShieldOff className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Payment inactive</p>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                Online payment is disabled. Customers see a "contact us" message at checkout.
                Enable only after completing the live-mode activation checklist.
              </p>
            </div>
          </div>
        )}

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="w-4 h-4 text-primary" />
                  Product &amp; Pricing
                </CardTitle>
                <CardDescription className="mt-1">
                  Professional Feasibility Report — the paid C&amp;I assessment product.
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
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground uppercase tracking-wide">Price (ex. VAT)</dt>
                    <dd className="text-2xl font-bold tabular-nums mt-0.5">€{centsToEur(config?.priceEurCents ?? 0)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground uppercase tracking-wide">VAT rate</dt>
                    <dd className="text-lg font-semibold mt-0.5">{config?.vatRatePct ?? 0}%</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-muted-foreground uppercase tracking-wide">Product name</dt>
                    <dd className="font-medium mt-0.5">{config?.productName}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-muted-foreground uppercase tracking-wide">Product description</dt>
                    <dd className="text-muted-foreground mt-0.5 leading-relaxed">{config?.productDescription}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground uppercase tracking-wide">Terms version</dt>
                    <dd className="font-mono text-sm mt-0.5">{config?.termsVersion}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground uppercase tracking-wide">Status</dt>
                    <dd className="mt-0.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        config?.isActive
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : "bg-gray-100 text-gray-600 border border-gray-200"
                      }`}>
                        {config?.isActive ? "Active" : "Inactive"}
                      </span>
                    </dd>
                  </div>
                  {config?.notes && (
                    <div className="col-span-2">
                      <dt className="text-xs text-muted-foreground uppercase tracking-wide">Notes</dt>
                      <dd className="text-sm text-muted-foreground mt-0.5">{config.notes}</dd>
                    </div>
                  )}
                </dl>

                <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5">
                  <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-700 leading-relaxed">
                    Changing price or description affects <strong>future checkouts only</strong>.
                    Values on existing payment records are frozen at checkout creation time.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 max-w-lg">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="price-eur">Price (EUR, ex. VAT)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
                      <Input
                        id="price-eur"
                        className="pl-7"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={eurInput}
                        onChange={e => setEurInput(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="vat-pct">VAT rate (%)</Label>
                    <div className="relative">
                      <Input
                        id="vat-pct"
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        placeholder="0"
                        value={vatInput}
                        onChange={e => setVatInput(e.target.value)}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="product-name">Product name</Label>
                  <Input
                    id="product-name"
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    placeholder="Professional Feasibility Report"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="product-desc">Product description</Label>
                  <Textarea
                    id="product-desc"
                    rows={3}
                    value={descInput}
                    onChange={e => setDescInput(e.target.value)}
                    placeholder="Site-specific C&I BESS feasibility assessment…"
                  />
                  <p className="text-xs text-muted-foreground">Shown to customers at checkout and frozen in evidence records.</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tos-ver">Terms of Service version</Label>
                  <Input
                    id="tos-ver"
                    value={tosInput}
                    onChange={e => setTosInput(e.target.value)}
                    placeholder="v1"
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">Version string frozen into chargeback evidence at checkout time.</p>
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeInput}
                      onChange={e => setActiveInput(e.target.checked)}
                      className="w-4 h-4 rounded border-border text-primary"
                    />
                    <span className="text-sm font-medium">Enable online payment (isActive)</span>
                  </label>
                </div>
                {activeInput && (
                  <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 leading-relaxed">
                      <strong>Only activate after completing the live-mode checklist:</strong>{" "}
                      production Stripe secrets, webhook endpoint registration, webhook signing secret,
                      approved product price, VAT/tax configuration, and refund policy review.
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="cfg-notes">Admin notes (optional)</Label>
                  <Textarea
                    id="cfg-notes"
                    rows={2}
                    value={notesInput}
                    onChange={e => setNotesInput(e.target.value)}
                    placeholder="E.g. 'Activated for cohort 2 — 1 Sep 2026'"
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

        {/* Live-mode activation checklist */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Live-Mode Activation Checklist
            </CardTitle>
            <CardDescription>
              Complete all items before setting isActive = true with live Stripe credentials.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {[
                ["STRIPE_LIVE_SECRET_KEY", "Production Stripe secret key set in workspace secrets"],
                ["STRIPE_LIVE_WEBHOOK_SECRET", "Production webhook signing secret set in workspace secrets"],
                ["Webhook endpoint", "Stripe webhook endpoint registered: POST /api/webhooks/stripe"],
                ["Approved price", "Product price reviewed and approved by operator"],
                ["VAT configuration", "VAT rate reviewed for Finnish/EU customer sales"],
                ["Refund policy", "Refund terms finalised and reflected in Terms of Service"],
                ["ToS version", "Terms of Service version set to match published document"],
                ["Final E2E test", "Full payment flow tested in Stripe test mode before going live"],
              ].map(([key, desc]) => (
                <li key={key} className="flex items-start gap-2.5">
                  <div className="w-4 h-4 rounded border-2 border-muted-foreground/30 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-mono text-xs text-primary">{key}</span>
                    <span className="text-muted-foreground ml-2">{desc}</span>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
