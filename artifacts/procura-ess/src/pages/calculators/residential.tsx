import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Calculator, Info, TrendingUp, AlertTriangle, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { calculateResidential, ResidentialInputs, ScenarioResult } from "@/lib/calculator-engine";
import { MARKET_DATA } from "@/lib/calculator-data";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const D = MARKET_DATA;

function currency(n: number, dp = 0) {
  return "€" + n.toLocaleString("fi-FI", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

function ScenarioCard({ s, installedCost }: { s: ScenarioResult; installedCost: number }) {
  const [open, setOpen] = useState(false);
  const colorMap = {
    "Conservative": "border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800",
    "Base case": "border-primary/30 bg-primary/5",
    "Higher return": "border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800",
  };
  const textMap = {
    "Conservative": "text-amber-700 dark:text-amber-400",
    "Base case": "text-primary",
    "Higher return": "text-green-700 dark:text-green-400",
  };
  return (
    <div className={`border rounded-2xl p-5 flex flex-col overflow-hidden ${colorMap[s.label]}`}>

      {/* ── Scenario label ── */}
      <span className={`block text-xs font-semibold uppercase tracking-widest mb-1 ${textMap[s.label]}`}>
        {s.label}
      </span>

      {/* ── Annual benefit — hero, full card width, no horizontal competition ── */}
      <div className={`text-2xl font-bold leading-tight ${textMap[s.label]}`}>
        {currency(s.annualBenefit.totalAnnualBenefitEur)}
        <span className="text-sm font-semibold ml-0.5 opacity-80">/yr</span>
      </div>

      {/* ── Payback — secondary row, same baseline across all three cards ── */}
      <div className="flex items-center gap-1.5 mt-1 mb-4">
        <span className="text-xs text-muted-foreground">Payback</span>
        <span className="text-sm font-bold text-foreground">{s.paybackYears} yrs</span>
      </div>

      {/* ── Metrics — equal-height boxes for 10yr return and ROI ── */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-background/60 rounded-lg px-2 py-2.5 flex flex-col items-center justify-center min-h-[3.5rem] text-center">
          <div className="text-sm font-semibold leading-tight whitespace-nowrap">{currency(s.tenYearReturnEur)}</div>
          <div className="text-xs text-muted-foreground mt-0.5">10yr net return</div>
        </div>
        <div className="bg-background/60 rounded-lg px-2 py-2.5 flex flex-col items-center justify-center min-h-[3.5rem] text-center">
          <div className="text-sm font-semibold leading-tight whitespace-nowrap">{s.roi10Pct}%</div>
          <div className="text-xs text-muted-foreground mt-0.5">10yr ROI</div>
        </div>
      </div>

      {/* ── Breakdown toggle — pinned to bottom via mt-auto ── */}
      <div className="mt-auto border-t border-current/10 pt-3">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {open
            ? <ChevronUp className="w-3 h-3 flex-shrink-0" />
            : <ChevronDown className="w-3 h-3 flex-shrink-0" />}
          {open ? "Hide" : "Show"} benefit breakdown
        </button>
        {open && (
          <div className="mt-3 space-y-1.5">
            {[
              ["Spot price arbitrage", s.annualBenefit.spotArbitrageEur],
              ["Solar self-consumption", s.annualBenefit.solarSelfConsumptionEur],
              ["VPP / reserve market", s.annualBenefit.vppRevenueEur],
            ].filter(([, v]) => (v as number) > 0).map(([label, value]) => (
              <div key={label as string} className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-muted-foreground min-w-0">{label as string}</span>
                <span className="text-xs font-medium flex-shrink-0">{currency(value as number)}/yr</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResidentialCalculatorPage() {
  const [mode, setMode] = useState<"quick" | "advanced">("quick");
  const [showFaq, setShowFaq] = useState(false);

  // Inputs
  const [batteryKwh, setBatteryKwh] = useState(10);
  const [batteryKw, setBatteryKw] = useState(5);
  const [installedCost, setInstalledCost] = useState(12000);
  const [annualConsumption, setAnnualConsumption] = useState(8000);
  const [tariff, setTariff] = useState<"spot" | "fixed">("spot");
  const [fixedTariff, setFixedTariff] = useState(0.16);
  const [solarKwp, setSolarKwp] = useState(0);
  const [vpp, setVpp] = useState(true);
  const [location, setLocation] = useState<"south" | "central" | "north">("south");

  const inputs: ResidentialInputs = {
    batteryKwh, batteryKw, installedCostEur: installedCost,
    annualConsumptionKwh: annualConsumption,
    tariffType: tariff, fixedTariffEur: fixedTariff,
    solarKwp, vppParticipation: vpp, location,
  };
  const result = calculateResidential(inputs);
  const base = result.scenarios[1];

  const { data: marketMeta } = useQuery<{ source: string; period: string; lastVerified: string | null; verifiedBy: string | null; managed: boolean }>({
    queryKey: ["market-data-meta"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/market-data/meta`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    document.title = "Residential ESS Payback Calculator — Procura ESS™";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "Estimate the payback period and ROI of a residential battery storage system in Finland. Uses real Fingrid market data.");
  }, []);

  return (
    <PublicLayout>
      {/* Header */}
      <section className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto max-w-5xl px-4 md:px-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-white/20 p-2 rounded-lg"><Calculator className="w-5 h-5" /></div>
            <span className="text-primary-foreground/80 text-sm font-medium">Residential ESS Payback Calculator</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">How Much Could Your Battery Save?</h1>
          <p className="text-primary-foreground/80 leading-relaxed max-w-2xl">
            Estimate your payback period, annual benefit, and 10-year ROI using current Finnish electricity market data. Results show three scenarios — conservative, base case, and higher return.
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-5xl px-4 md:px-8 py-10">
        {/* Data notice */}
        <div className="bg-muted/40 border border-border rounded-xl px-4 py-3 mb-8 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">Market data: <span className="font-medium text-foreground">Fingrid Open Data, {marketMeta?.period ?? D.meta.coveragePeriod}</span></span>
          {marketMeta?.lastVerified ? (
            <span className="text-muted-foreground">Verified: <span className="font-medium">{new Date(marketMeta.lastVerified).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span></span>
          ) : (
            <span className="text-muted-foreground">Last updated: <span className="font-medium">{D.meta.lastUpdated}</span></span>
          )}
          <a href="https://avoin.fingrid.fi/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
            Source <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Mode toggle */}
        <div className="flex gap-2 mb-8">
          <button onClick={() => setMode("quick")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === "quick" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"}`}>
            Quick Estimate
          </button>
          <button onClick={() => setMode("advanced")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === "advanced" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"}`}>
            Advanced
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Inputs */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
              <h2 className="font-semibold text-lg">Your System</h2>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Battery capacity</Label>
                  <span className="text-primary font-bold">{batteryKwh} kWh</span>
                </div>
                <Slider min={5} max={30} step={1} value={[batteryKwh]} onValueChange={([v]) => setBatteryKwh(v)} />
                <div className="flex justify-between text-xs text-muted-foreground"><span>5 kWh</span><span>30 kWh</span></div>
              </div>

              {mode === "advanced" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Inverter power</Label>
                    <span className="text-primary font-bold">{batteryKw} kW</span>
                  </div>
                  <Slider min={3} max={15} step={1} value={[batteryKw]} onValueChange={([v]) => setBatteryKw(v)} />
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-sm font-medium">Total installed cost (incl. VAT)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                  <Input type="number" value={installedCost} onChange={e => setInstalledCost(Number(e.target.value))} className="pl-7" min={3000} max={100000} />
                </div>
                <p className="text-xs text-muted-foreground">Typical range: €8,000–€20,000 for 10–15 kWh residential system.</p>
              </div>

              {mode === "advanced" && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Annual electricity consumption (kWh)</Label>
                  <Input type="number" value={annualConsumption} onChange={e => setAnnualConsumption(Number(e.target.value))} min={1000} max={50000} />
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-sm font-medium">Electricity tariff</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(["spot", "fixed"] as const).map(t => (
                    <button key={t} onClick={() => setTariff(t)}
                      className={`py-2 px-3 rounded-lg text-sm border transition-colors ${tariff === t ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:bg-muted/30"}`}>
                      {t === "spot" ? "Spot (pörssisähkö)" : "Fixed price"}
                    </button>
                  ))}
                </div>
                {tariff === "fixed" && mode === "advanced" && (
                  <div className="relative mt-2">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
                    <Input type="number" value={fixedTariff} step={0.01} onChange={e => setFixedTariff(Number(e.target.value))} className="pl-7" placeholder="0.16" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">/kWh</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Existing solar panels</Label>
                  <span className="text-primary font-bold">{solarKwp > 0 ? `${solarKwp} kWp` : "None"}</span>
                </div>
                <Slider min={0} max={20} step={1} value={[solarKwp]} onValueChange={([v]) => setSolarKwp(v)} />
                <div className="flex justify-between text-xs text-muted-foreground"><span>None</span><span>20 kWp</span></div>
              </div>

              {solarKwp > 0 && mode === "advanced" && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Location</Label>
                  <div className="grid grid-cols-3 gap-1">
                    {(["south","central","north"] as const).map(l => (
                      <button key={l} onClick={() => setLocation(l)}
                        className={`py-1.5 text-xs rounded-lg border transition-colors ${location === l ? "border-primary bg-primary/10 text-primary font-medium" : "border-border hover:bg-muted/30"}`}>
                        {l.charAt(0).toUpperCase() + l.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={vpp} onChange={e => setVpp(e.target.checked)} className="mt-0.5 accent-primary" />
                <div>
                  <p className="text-sm font-medium">VPP / FCR participation <a href="/knowledge/vpp-demand-response" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary ml-1"><Info className="w-3.5 h-3.5 inline" /></a></p>
                  <p className="text-xs text-muted-foreground">Include estimated reserve market revenue from Fingrid FCR programmes (via aggregator).</p>
                </div>
              </label>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-3 space-y-5">
            <h2 className="font-semibold text-lg">Estimated Results</h2>

            {/* Scenario cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {result.scenarios.map(s => <ScenarioCard key={s.label} s={s} installedCost={installedCost} />)}
            </div>

            {/* Summary */}
            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h3 className="font-semibold">Base Case — Annual Benefit Breakdown</h3>
              <div className="space-y-2">
                {[
                  ["Spot price arbitrage", base.annualBenefit.spotArbitrageEur],
                  ["Solar self-consumption improvement", base.annualBenefit.solarSelfConsumptionEur],
                  ["VPP / reserve market revenue", base.annualBenefit.vppRevenueEur],
                ].map(([label, value]) => (
                  <div key={label as string} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-muted-foreground min-w-0">{label as string}</span>
                    <span className={`font-medium flex-shrink-0 ${(value as number) === 0 ? "text-muted-foreground" : "text-foreground"}`}>
                      {(value as number) === 0 ? "—" : `${currency(value as number)}/yr`}
                    </span>
                  </div>
                ))}
                <div className="border-t pt-2 flex items-baseline justify-between gap-3 font-semibold">
                  <span className="min-w-0">Total annual benefit</span>
                  <span className="text-primary flex-shrink-0">{currency(base.annualBenefit.totalAnnualBenefitEur)}/yr</span>
                </div>
              </div>
            </div>

            {/* Additional stats — equal-height cards via items-stretch (grid default) */}
            <div className="grid grid-cols-2 gap-4 items-stretch">
              <div className="bg-muted/40 border border-border rounded-xl p-4 flex flex-col items-center justify-center text-center min-h-[5.5rem]">
                <div className="text-sm text-muted-foreground mb-1">Capacity at year 10</div>
                <div className="text-xl font-bold">{result.degradedCapacityAtY10Kwh} kWh</div>
                <div className="text-xs text-muted-foreground mt-0.5">~{Math.round((result.degradedCapacityAtY10Kwh / batteryKwh) * 100)}% of original</div>
              </div>
              {result.costOfDoingNothingEur10yr > 0 ? (
                <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex flex-col items-center justify-center text-center min-h-[5.5rem]">
                  <div className="text-sm text-muted-foreground mb-1">Extra cost without battery</div>
                  <div className="text-xl font-bold text-amber-700 dark:text-amber-400">{currency(result.costOfDoingNothingEur10yr)}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">est. 10yr electricity cost increase</div>
                </div>
              ) : (
                <div className="bg-muted/20 border border-border rounded-xl p-4 flex flex-col items-center justify-center text-center min-h-[5.5rem]">
                  <div className="text-xs text-muted-foreground">Enter annual consumption<br />to see opportunity cost</div>
                </div>
              )}
            </div>

            {result.solarNote && <p className="text-xs text-muted-foreground italic">{result.solarNote}</p>}

            {/* Disclaimer */}
            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 dark:text-amber-300">{D.meta.disclaimer}</p>
            </div>

            {/* CTAs */}
            {(() => {
              // Encode the current calculator state as a snap for the RFQ form pre-fill.
              // The form decodes this at mount and pre-fills matching fields.
              let quoteHref = "/quote-request";
              try {
                const snap = JSON.stringify({
                  batteryKwh,
                  batteryKw,
                  annualConsumption,
                  solarKwp,
                  vpp,
                  tariff,
                  location,
                  scenarios: result.scenarios.map(s => ({
                    label: s.label,
                    annualBenefit: s.annualBenefit.totalAnnualBenefitEur,
                    paybackYears: s.paybackYears,
                    tenYearReturn: s.tenYearReturnEur,
                    roi10Pct: s.roi10Pct,
                  })),
                });
                quoteHref = `/quote-request?from=calculator&snap=${encodeURIComponent(btoa(snap))}`;
              } catch {}
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button asChild size="lg" className="font-semibold">
                    <a href={quoteHref}>Get Installation Quotes</a>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="font-semibold">
                    <Link href="/calculators/commercial">Commercial Calculator</Link>
                  </Button>
                </div>
              );
            })()}
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-12 border-t pt-10">
          <button onClick={() => setShowFaq(!showFaq)} className="flex items-center gap-2 text-xl font-bold mb-4 hover:text-primary transition-colors">
            {showFaq ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            How are these calculations made?
          </button>
          {showFaq && (
            <div className="space-y-4 text-sm text-muted-foreground max-w-3xl">
              <p><strong>Spot arbitrage savings</strong> are estimated using the average peak/off-peak price spread from Fingrid's open data for the FI area (2024), applied to the battery's usable capacity cycling approximately 250 times per year.</p>
              <p><strong>Solar self-consumption savings</strong> are calculated from the estimated annual solar yield for your location and system size, using the difference between what self-consumption earns (avoided grid purchase) vs. what export earns (buy-back rate).</p>
              <p><strong>VPP/FCR revenue</strong> is estimated from Fingrid's published FCR-D and FCR-N market clearing prices, scaled to residential battery capacity and adjusted for the typical aggregator fee share ({D.vpp.aggregatorSharePct}%).</p>
              <p><strong>Battery degradation</strong> is modelled at {(D.battery.annualCapacityDegradation * 100).toFixed(1)}% per year capacity loss, floored at 70% of original capacity.</p>
              <p><strong>Data source:</strong> {D.meta.primarySource}. Spot price data: {D.meta.spotDataSource}.</p>
              <p><strong>Licensing note:</strong> {D.meta.licenceNote}</p>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
