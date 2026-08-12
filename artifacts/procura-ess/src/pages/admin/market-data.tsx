import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, DatabaseZap, CheckCircle2, AlertCircle } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface MarketDataMeta {
  source: string;
  period: string;
  lastVerified: string | null;
  verifiedBy: string | null;
  notes: string | null;
  managed: boolean;
}

export default function MarketDataPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery<MarketDataMeta>({
    queryKey: ["market-data-meta"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/market-data/meta`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const [form, setForm] = useState({
    source: "",
    period: "",
    lastVerified: new Date().toISOString().split("T")[0],
    verifiedBy: "",
    notes: "",
  });
  const [dirty, setDirty] = useState(false);

  // Pre-fill form when data loads (only once)
  const [prefilled, setPrefilled] = useState(false);
  if (data && !prefilled) {
    setForm({
      source: data.source,
      period: data.period,
      lastVerified: data.lastVerified ?? new Date().toISOString().split("T")[0],
      verifiedBy: data.verifiedBy ?? "Procura ESS team",
      notes: data.notes ?? "",
    });
    setPrefilled(true);
  }

  const mutation = useMutation({
    mutationFn: async (payload: typeof form) => {
      const res = await fetch(`${BASE}/api/market-data/meta`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          source: payload.source || undefined,
          period: payload.period || undefined,
          lastVerified: payload.lastVerified || undefined,
          verifiedBy: payload.verifiedBy || undefined,
          notes: payload.notes,
        }),
      });
      if (!res.ok) {
        const { error } = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(error ?? "Failed to save");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Market data metadata saved" });
      setDirty(false);
      queryClient.invalidateQueries({ queryKey: ["market-data-meta"] });
    },
    onError: (err: any) => {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    },
  });

  function handleChange(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    setDirty(true);
  }

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Market Data</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage the provenance and verification metadata for Fingrid/market data used in the public calculators.</p>
        </div>
      {/* Current status card */}
      <Card className="mb-8">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <DatabaseZap className="w-4 h-4" />
              Current Published Status
            </CardTitle>
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            ) : isError ? (
              <Badge variant="destructive">Error</Badge>
            ) : data?.managed ? (
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border-0">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Admin-managed
              </Badge>
            ) : (
              <Badge variant="secondary">
                <AlertCircle className="w-3 h-3 mr-1" />
                Using defaults
              </Badge>
            )}
          </div>
          <CardDescription>
            This is what the public calculators currently display in their data provenance banner.
          </CardDescription>
        </CardHeader>
        {data && (
          <CardContent>
            <div className="bg-muted/40 border border-border rounded-xl p-4 space-y-2 text-sm">
              <div className="grid grid-cols-[120px_1fr] gap-1">
                <span className="text-muted-foreground">Source</span>
                <span className="font-medium">{data.source}</span>
              </div>
              <div className="grid grid-cols-[120px_1fr] gap-1">
                <span className="text-muted-foreground">Period</span>
                <span className="font-medium">{data.period}</span>
              </div>
              <div className="grid grid-cols-[120px_1fr] gap-1">
                <span className="text-muted-foreground">Last verified</span>
                <span className="font-medium">
                  {data.lastVerified
                    ? new Date(data.lastVerified).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
                    : "Not yet set"}
                </span>
              </div>
              <div className="grid grid-cols-[120px_1fr] gap-1">
                <span className="text-muted-foreground">Verified by</span>
                <span className="font-medium">{data.verifiedBy ?? "Not set"}</span>
              </div>
              {data.notes && (
                <div className="grid grid-cols-[120px_1fr] gap-1">
                  <span className="text-muted-foreground">Notes</span>
                  <span className="font-medium">{data.notes}</span>
                </div>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Update form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Update Verification Record</CardTitle>
          <CardDescription>
            When you update Fingrid data in the TypeScript calculator constants, record
            the new source, period, and verification date here so the public calculator
            displays accurate provenance information.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate(form);
            }}
            className="space-y-5"
          >
            <div className="space-y-1.5">
              <Label htmlFor="source">Data source</Label>
              <Input
                id="source"
                value={form.source}
                onChange={(e) => handleChange("source", e.target.value)}
                placeholder="e.g. Fingrid Open Data (avoin.fingrid.fi) — CC-BY 4.0"
              />
              <p className="text-xs text-muted-foreground">The dataset or publication this data was drawn from.</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="period">Data period / coverage</Label>
              <Input
                id="period"
                value={form.period}
                onChange={(e) => handleChange("period", e.target.value)}
                placeholder="e.g. 2024 calendar year (Jan–Dec 2024, provisional)"
              />
              <p className="text-xs text-muted-foreground">The date range the constants represent.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <Label htmlFor="lastVerified">Date last verified</Label>
                <Input
                  id="lastVerified"
                  type="date"
                  value={form.lastVerified}
                  onChange={(e) => handleChange("lastVerified", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="verifiedBy">Verified by</Label>
                <Input
                  id="verifiedBy"
                  value={form.verifiedBy}
                  onChange={(e) => handleChange("verifiedBy", e.target.value)}
                  placeholder="Name or team"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={(e) => handleChange("notes", e.target.value)}
                placeholder="Any caveats or flags about this data (not shown publicly)"
                rows={3}
              />
              <p className="text-xs text-muted-foreground">Internal notes only — not displayed on the public calculator pages.</p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              {dirty && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    if (data) {
                      setForm({
                        source: data.source,
                        period: data.period,
                        lastVerified: data.lastVerified ?? new Date().toISOString().split("T")[0],
                        verifiedBy: data.verifiedBy ?? "Procura ESS team",
                        notes: data.notes ?? "",
                      });
                    }
                    setDirty(false);
                  }}
                >
                  Reset
                </Button>
              )}
              <Button type="submit" disabled={mutation.isPending || !dirty}>
                {mutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Record
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* What to update note */}
      <Card className="mt-8 border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/10">
        <CardContent className="pt-5">
          <div className="flex gap-3 text-sm">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-amber-800 dark:text-amber-300">
              <p className="font-semibold mb-1">Updating the actual constants</p>
              <p className="text-amber-700 dark:text-amber-400 text-xs leading-relaxed">
                The numeric calculator constants (Fingrid solar yields, grid tariffs, spot differentials,
                VPP/FCR rates) live in{" "}
                <code className="bg-amber-100 dark:bg-amber-900/40 px-1 rounded text-xs">
                  artifacts/procura-ess/src/lib/calculator-data.ts
                </code>
                . Update those values, then update this record to reflect the new verification date.
                The VPP/FCR formula must not change without Finnish market validation.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </AdminLayout>
  );
}
