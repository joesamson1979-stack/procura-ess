import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Calculator, Info, AlertTriangle, ExternalLink, ChevronDown, ChevronUp,
  BatteryCharging, Zap, Radio, Sun, Euro, PiggyBank,
} from "lucide-react";
import { calculateResidential, baselineInstalledCostInclVat, ResidentialInputs, StreamBand } from "@/lib/calculator-engine";
import { MARKET_DATA } from "@/lib/calculator-data";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const D = MARKET_DATA;

function currency(n: number, dp = 0) {
  return "€" + n.toLocaleString("fi-FI", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

function bandText(b: StreamBand) {
  return `${currency(b.lower)}–${currency(b.upper)}`;
}

export default function ResidentialCalculatorPage() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"quick" | "advanced">("quick");
  const [showFaq, setShowFaq] = useState(false);
  const [showFinancials, setShowFinancials] = useState(false);

  // Inputs
  const [batteryKwh, setBatteryKwh] = useState(10);
  const [batteryKw, setBatteryKw] = useState(5);
  const [installedCost, setInstalledCost] = useState(() => Math.round(baselineInstalledCostInclVat(10) / 100) * 100);
  const [annualConsumption, setAnnualConsumption] = useState(8000);
  const [tariff, setTariff] = useState<"spot" | "fixed">("spot");
  const [fixedTariff, setFixedTariff] = useState(0.16);
  const [solarKwp, setSolarKwp] = useState(0);
  const [vpp, setVpp] = useState(false);
  const [location, setLocation] = useState<"south" | "central" | "north">("south");
  const [taxCredit, setTaxCredit] = useState(false);
  const [hasCapacityTariff, setHasCapacityTariff] = useState(false);
  const [capacityTariffRate, setCapacityTariffRate] = useState(10);

  const inputs: ResidentialInputs = {
    batteryKwh, batteryKw, installedCostEur: installedCost,
    annualConsumptionKwh: annualConsumption,
    tariffType: tariff, fixedTariffEur: fixedTariff,
    solarKwp, vppParticipation: vpp, location,
    kotitalousvahennys: taxCredit,
    hasCapacityTariff,
    capacityTariffRate: hasCapacityTariff ? capacityTariffRate : undefined,
  };
  const result = calculateResidential(inputs);
  const B = result.benefits;
  const F = result.financials;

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
    document.title = "Battery Opportunity Calculator — Procura ESS™";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "See what a home battery could do for you in Finland: recommended size, annual electricity optimisation, flexibility value, and indicative price range. Uses real Fingrid market data.");
  }, []);

  // Quote CTA with calculator snapshot pre-fill
  let quoteHref = "/quote-request";
  try {
    const snap = JSON.stringify({
      batteryKwh, batteryKw, annualConsumption, solarKwp, vpp, tariff, location,
      expectedAnnualBenefit: Math.round(B.combinedAnnual.expected),
      annualBenefitLower: Math.round(B.combinedAnnual.lower),
      annualBenefitUpper: Math.round(B.combinedAnnual.upper),
      expectedPaybackYears: F.paybackYears.expected,
      tenYearNetReturn: F.tenYearNetReturnEur.expected,
    });
    quoteHref = `/quote-request?from=calculator&snap=${encodeURIComponent(btoa(snap))}`;
  } catch {}

  return (
    <PublicLayout>
      <PageMeta title={t("meta.calculators.residential.title")} description={t("meta.calculators.residential.description")} />
      {/* Header */}
      <section className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto max-w-5xl px-4 md:px-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-white/20 p-2 rounded-lg"><Calculator className="w-5 h-5" /></div>
            <span className="text-primary-foreground/80 text-sm font-medium">Battery Opportunity Calculator</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">What Could a Battery Do for Your Home?</h1>
          <p className="text-primary-foreground/80 leading-relaxed max-w-2xl">
            See the recommended battery size for your household, your estimated annual electricity optimisation,
            potential flexibility revenue, and an indicative installed price range — all based on published Finnish market data, compiled January 2025 and intended for periodic refresh.
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-5xl px-4 md:px-8 py-10">
        {/* Data notice — reflects actual source data years */}
        <div className="bg-muted/40 border border-border rounded-xl px-4 py-3 mb-8 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">Market data: <span className="font-medium text-foreground">{D.meta.coveragePeriod}</span></span>
          {marketMeta?.lastVerified ? (
            <span className="text-muted-foreground">Verified: <span className="font-medium">{new Date(marketMeta.lastVerified).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span></span>
          ) : (
            <span className="text-muted-foreground">Compiled: <span className="font-medium">{D.meta.lastUpdated}</span></span>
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
          {/* ═══ Inputs ═══ */}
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
                  <p className="text-xs text-muted-foreground">Flexibility/VPP revenue scales with inverter power.</p>
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-sm font-medium">Total installed cost (incl. VAT)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                  <Input type="number" value={installedCost} onChange={e => setInstalledCost(Number(e.target.value))} className="pl-7" min={3000} max={100000} />
                </div>
                <p className="text-xs text-muted-foreground">Supplier baseline for {batteryKwh} kWh: ~{currency(Math.round(baselineInstalledCostInclVat(batteryKwh) / 100) * 100)} installed incl. VAT. Complex sites can cost more.</p>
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
                {tariff === "fixed" && (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Fixed-price contracts have no hourly price variation, so battery price-shifting savings do not apply. A spot contract unlocks the full optimisation value.
                  </p>
                )}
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
                  <p className="text-sm font-medium">Include VPP / FCR reserve revenue <a href="/knowledge/vpp-demand-response" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary ml-1"><Info className="w-3.5 h-3.5 inline" /></a></p>
                  <p className="text-xs text-muted-foreground">Off by default because eligibility is not guaranteed: your battery model must prequalify and an aggregator must operate in your area. Tick to see the conditional revenue estimate.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={taxCredit} onChange={e => setTaxCredit(e.target.checked)} className="mt-0.5 accent-primary" />
                <div>
                  <p className="text-sm font-medium">Home improvement tax credit (kotitalousvähennys)</p>
                  <p className="text-xs text-muted-foreground">Estimate the 40% labour-cost deduction from your income tax. {D.kotitalousvahennys.note}</p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={hasCapacityTariff} onChange={e => setHasCapacityTariff(e.target.checked)} className="mt-0.5 accent-primary" />
                <div>
                  <p className="text-sm font-medium">My DSO charges a capacity / peak-demand tariff</p>
                  <p className="text-xs text-muted-foreground">Only tick this if your network company bills you based on peak power (teholiittymä / tehotariffi).</p>
                </div>
              </label>
              {hasCapacityTariff && (
                <div className="space-y-1 pl-7">
                  <Label className="text-xs font-medium">Capacity charge (€/kW/month)</Label>
                  <Input type="number" value={capacityTariffRate} step={0.5} min={1} max={30}
                    onChange={e => setCapacityTariffRate(Number(e.target.value))} className="max-w-[8rem]" />
                </div>
              )}
            </div>
          </div>

          {/* ═══ Results — Battery Opportunity hierarchy ═══ */}
          <div className="lg:col-span-3 space-y-4">

            {/* 1 ── Recommended battery size */}
            <div className="bg-primary/5 border border-primary/30 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <BatteryCharging className="w-4 h-4 text-primary" />
                <h2 className="font-semibold">Recommended Battery Size</h2>
              </div>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-bold text-primary">{result.recommendation.recommendedKwh} kWh</span>
                <span className={`text-sm font-medium ${result.recommendation.sizeAssessment === "well matched" ? "text-green-700 dark:text-green-400" : "text-amber-700 dark:text-amber-400"}`}>
                  Your selection ({batteryKwh} kWh) is {result.recommendation.sizeAssessment}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-1.5">{result.recommendation.rationale}</p>
            </div>

            {/* 2 ── Annual electricity optimisation */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-primary" />
                <h3 className="font-semibold">Estimated Annual Electricity Optimisation</h3>
              </div>
              <div className="text-2xl font-bold text-foreground mb-1">
                {currency(B.electricityOptimisation.total.expected)}<span className="text-sm font-semibold text-muted-foreground ml-1">/yr expected</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">Estimate range: {bandText(B.electricityOptimisation.total)}/yr</p>
              <div className="space-y-1.5 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-muted-foreground">Price-shifting on spot tariff</span>
                  <span className="font-medium">{B.electricityOptimisation.arbitrage.expected > 0 ? `${currency(B.electricityOptimisation.arbitrage.expected)}/yr` : "—"}</span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-muted-foreground">Solar self-consumption improvement</span>
                  <span className="font-medium">{B.electricityOptimisation.solarSelfConsumption.expected > 0 ? `${currency(B.electricityOptimisation.solarSelfConsumption.expected)}/yr` : "—"}</span>
                </div>
              </div>
              {tariff === "fixed" && (
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-2">No price-shifting value on a fixed tariff — hourly prices don't vary.</p>
              )}
            </div>

            {/* 3 ── Flexibility / VPP value */}
            {vpp && (
              <div className="bg-card border border-border rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Radio className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold">Potential Flexibility / VPP Value</h3>
                </div>
                <div className="text-2xl font-bold text-foreground mb-1">
                  {currency(B.flexibilityVpp.bands.expected)}<span className="text-sm font-semibold text-muted-foreground ml-1">/yr expected</span>
                </div>
                <p className="text-xs text-muted-foreground mb-3">Market-price estimate range: {bandText(B.flexibilityVpp.bands)}/yr · scales with your {batteryKw} kW inverter</p>
                <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 flex gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800 dark:text-amber-300">{B.flexibilityVpp.eligibilityNote}</p>
                </div>
              </div>
            )}

            {/* Capacity tariff — only when the customer has one */}
            {B.capacityTariff.applicable && (
              <div className="bg-card border border-border rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Euro className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold">Capacity Tariff Saving</h3>
                </div>
                <div className="text-xl font-bold">{currency(B.capacityTariff.annualSavingEur)}<span className="text-sm font-semibold text-muted-foreground ml-1">/yr</span></div>
                <p className="text-xs text-muted-foreground mt-1">Assumes the battery shaves ~70% of your inverter power off billed peak demand at €{capacityTariffRate}/kW/month.{vpp && <> Derated 20% because the inverter also commits capacity to FCR reserve duty — the same kW cannot serve both at full value.</>}</p>
              </div>
            )}

            {/* 4 ── Combined annual benefit */}
            <div className="bg-primary text-primary-foreground rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <PiggyBank className="w-4 h-4" />
                <h3 className="font-semibold">Estimated Combined Annual Benefit</h3>
              </div>
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-bold">{currency(B.combinedAnnual.expected)}<span className="text-base font-semibold opacity-80">/yr</span></span>
                <span className="text-sm opacity-80">≈ {currency(B.combinedAnnual.expected / 12)}/month</span>
              </div>
              <p className="text-xs opacity-75 mt-1.5">
                Estimate range: {bandText(B.combinedAnnual)}/yr · in today's euros · each value stream banded on its own drivers
                {vpp && <> · includes VPP revenue that is conditional on eligibility</>}
              </p>
            </div>

            {/* 5 ── Solar opportunity / note */}
            {result.solarOpportunity && (
              <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-2xl p-4 flex gap-3">
                <Sun className="w-4 h-4 text-green-700 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-green-800 dark:text-green-300">{result.solarOpportunity}</p>
              </div>
            )}
            {result.solarNote && <p className="text-xs text-muted-foreground italic">{result.solarNote}</p>}

            {/* 6 ── Indicative installed price range */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <h3 className="font-semibold mb-1">Indicative Installed Price Range</h3>
              <div className="text-xl font-bold">{currency(result.indicativePriceRange.lowEur)} – {currency(result.indicativePriceRange.highEur)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                For a {batteryKwh} kWh residential system, installed, incl. 25.5% VAT. Lower bound reflects a real supplier baseline ({currency(result.indicativePriceRange.baselineExVatEur)} ex VAT: battery + hybrid inverter package plus standard installation); upper bound allows for retrofit or complex electrical work. Actual quotes depend on brand and site conditions.
                {F.taxCreditApplied && <> With the home improvement tax credit, your estimated effective cost is reduced by ~{currency(F.taxCreditEur)}.</>}
              </p>
            </div>

            {/* CTA — primary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button asChild size="lg" className="font-semibold">
                <a href={quoteHref}>Get Installation Quotes</a>
              </Button>
              <Button asChild variant="outline" size="lg" className="font-semibold">
                <Link href="/calculators/commercial">Commercial Calculator</Link>
              </Button>
            </div>

            {/* 7 ── Financial details (secondary, collapsible) */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <button
                onClick={() => setShowFinancials(!showFinancials)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
              >
                <span className="font-semibold">Financial Details</span>
                {showFinancials ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
              </button>
              {showFinancials && (
                <div className="px-5 pb-5 space-y-5">

                  {/* Investment summary */}
                  <div className="space-y-1.5 text-sm border-t pt-4">
                    <div className="flex justify-between"><span className="text-muted-foreground">Installed cost (entered)</span><span className="font-medium">{currency(F.grossCapexEur)}</span></div>
                    {F.taxCreditApplied && (
                      <>
                        <div className="flex justify-between"><span className="text-muted-foreground">Est. kotitalousvähennys credit</span><span className="font-medium text-green-700 dark:text-green-400">−{currency(F.taxCreditEur)}</span></div>
                        <div className="flex justify-between font-semibold border-t pt-1.5"><span>Effective investment</span><span>{currency(F.effectiveCapexEur)}</span></div>
                      </>
                    )}
                    {F.taxCreditApplied && <p className="text-xs text-muted-foreground pt-1">{F.taxCreditNote}</p>}
                  </div>

                  {/* Estimate band table */}
                  <div>
                    <h4 className="text-sm font-semibold mb-2">Estimate Bands — stream by stream</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-muted-foreground border-b">
                            <th className="text-left py-1.5 font-medium">Value stream</th>
                            <th className="text-right py-1.5 font-medium">Lower</th>
                            <th className="text-right py-1.5 font-medium">Expected</th>
                            <th className="text-right py-1.5 font-medium">Upper</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-border/50">
                            <td className="py-1.5">Price-shifting (spot)</td>
                            <td className="text-right">{currency(B.electricityOptimisation.arbitrage.lower)}</td>
                            <td className="text-right font-medium">{currency(B.electricityOptimisation.arbitrage.expected)}</td>
                            <td className="text-right">{currency(B.electricityOptimisation.arbitrage.upper)}</td>
                          </tr>
                          <tr className="border-b border-border/50">
                            <td className="py-1.5">Solar self-consumption</td>
                            <td className="text-right">{currency(B.electricityOptimisation.solarSelfConsumption.lower)}</td>
                            <td className="text-right font-medium">{currency(B.electricityOptimisation.solarSelfConsumption.expected)}</td>
                            <td className="text-right">{currency(B.electricityOptimisation.solarSelfConsumption.upper)}</td>
                          </tr>
                          <tr className="border-b border-border/50">
                            <td className="py-1.5">Flexibility / VPP</td>
                            <td className="text-right">{currency(B.flexibilityVpp.bands.lower)}</td>
                            <td className="text-right font-medium">{currency(B.flexibilityVpp.bands.expected)}</td>
                            <td className="text-right">{currency(B.flexibilityVpp.bands.upper)}</td>
                          </tr>
                          {B.capacityTariff.applicable && (
                            <tr className="border-b border-border/50">
                              <td className="py-1.5">Capacity tariff</td>
                              <td className="text-right">{currency(B.capacityTariff.annualSavingEur)}</td>
                              <td className="text-right font-medium">{currency(B.capacityTariff.annualSavingEur)}</td>
                              <td className="text-right">{currency(B.capacityTariff.annualSavingEur)}</td>
                            </tr>
                          )}
                          <tr className="font-semibold">
                            <td className="py-1.5">Total / yr</td>
                            <td className="text-right">{currency(B.combinedAnnual.lower)}</td>
                            <td className="text-right">{currency(B.combinedAnnual.expected)}</td>
                            <td className="text-right">{currency(B.combinedAnnual.upper)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Bands are calculated per stream: price-shifting varies with market volatility (180–330 full cycles/yr);
                      solar with annual weather (±12–18%); flexibility with FCR market prices (FCR-D partial → FCR-D + FCR-N blend).
                      They are not one blanket multiplier.
                    </p>
                  </div>

                  {/* Payback & returns */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-muted/40 rounded-xl p-3 text-center">
                      <div className="text-lg font-bold">{F.paybackYears.expected} yrs</div>
                      <div className="text-xs text-muted-foreground">Simple payback (expected)</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{F.paybackYears.lower}–{F.paybackYears.upper} yrs range</div>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3 text-center">
                      <div className="text-lg font-bold">{currency(F.tenYearNetReturnEur.expected)}</div>
                      <div className="text-xs text-muted-foreground">10-yr net return (expected)</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{currency(F.tenYearNetReturnEur.lower)} to {currency(F.tenYearNetReturnEur.upper)}</div>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3 text-center">
                      <div className="text-lg font-bold">{F.roi10Pct.expected}%</div>
                      <div className="text-xs text-muted-foreground">10-yr ROI (expected)</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{F.roi10Pct.lower}% to {F.roi10Pct.upper}%</div>
                    </div>
                  </div>

                  {/* Degradation & cost of doing nothing */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-muted/40 rounded-xl p-3 text-center">
                      <div className="text-sm text-muted-foreground mb-0.5">Capacity at year 10</div>
                      <div className="text-lg font-bold">{F.degradedCapacityAtY10Kwh} kWh</div>
                      <div className="text-xs text-muted-foreground">~{Math.round((F.degradedCapacityAtY10Kwh / batteryKwh) * 100)}% of original</div>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3 text-center">
                      <div className="text-sm text-muted-foreground mb-0.5">10-yr extra electricity cost without battery</div>
                      <div className="text-lg font-bold">{currency(F.costOfDoingNothingEur10yr)}</div>
                      <div className="text-xs text-muted-foreground">assumes 3%/yr price escalation</div>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground">{F.calculationNote}</p>
                  <p className="text-xs text-muted-foreground">{B.flexibilityVpp.sourceNote}</p>
                </div>
              )}
            </div>

            {/* Disclaimer */}
            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 dark:text-amber-300">{result.disclaimer}</p>
            </div>
            <p className="text-xs text-muted-foreground">{result.dataNote}</p>
          </div>
        </div>

        {/* FAQ / methodology */}
        <div className="mt-12 border-t pt-10">
          <button onClick={() => setShowFaq(!showFaq)} className="flex items-center gap-2 text-xl font-bold mb-4 hover:text-primary transition-colors">
            {showFaq ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            How are these calculations made?
          </button>
          {showFaq && (
            <div className="space-y-4 text-sm text-muted-foreground max-w-3xl">
              <p><strong>Price-shifting savings (spot tariff only)</strong> compare the full all-in retail cost of charging at off-peak hours ({currency(D.tariff.spotContractTotal_EUR_kWh_offpeak, 2)}/kWh typical, incl. distribution, tax and VAT) against the avoided all-in peak-hour cost ({currency(D.tariff.spotContractTotal_EUR_kWh_peak, 2)}/kWh typical). Charging energy exceeds discharged energy by the round-trip efficiency ({(D.battery.roundTripEfficiency * 100).toFixed(1)}%), and both sides of the trade are costed separately. Fixed-price contracts have no hourly variation, so this saving is zero on a fixed tariff. The expected estimate assumes ~250 full cycles/year; the band spans 180–330 cycles depending on market volatility. Because solar charging and grid price-shifting compete for the same daily cycle, cycles consumed storing solar surplus are deducted from the arbitrage estimate — the two streams are never double-counted.</p>
              <p><strong>Solar self-consumption savings</strong> depend on how much of your daily solar surplus the battery can actually store. We estimate the surplus from your system size and location, compare it with the battery's usable capacity, apply a seasonal utilisation factor of 75% (Finnish solar is heavily summer-weighted — the annual average overstates what a battery can actually capture), and account for round-trip losses: export revenue is foregone on every kWh charged ({currency(D.tariff.solarExportRate_EUR_kWh, 3)}/kWh), while avoided grid purchases apply only to the {(D.battery.roundTripEfficiency * 100).toFixed(1)}% that comes back out. A small battery paired with large solar captures proportionally less.</p>
              <p><strong>Flexibility / VPP revenue</strong> scales with your inverter's power rating (kW) — not battery energy — because Fingrid reserve products procure power capacity. The expected estimate uses the volume-weighted FCR-D price from Fingrid's official 2025 yearly-market results; the upper estimate blends in partial FCR-N participation. All figures are net of a {D.vpp.aggregatorSharePct}% aggregator share and scaled by an 80% availability factor — a home battery cannot offer reserve capacity during the hours it is charging or discharging for the household, so full-year reserve duty is never assumed. Eligibility is a separate, real barrier: your battery model and area must qualify — this is stated alongside the estimate, not hidden inside it.</p>
              <p><strong>Battery degradation</strong> is modelled per revenue type: energy-dependent savings (price-shifting, solar) decline with energy capacity at {(D.battery.annualCapacityDegradation * 100).toFixed(1)}%/yr (floored at 70%); power-dependent revenue (flexibility) declines with power capability at {(D.battery.annualPowerDegradation * 100).toFixed(1)}%/yr (floored at 95%).</p>
              <p><strong>All benefit figures are in today's euros</strong> — no electricity-price inflation is applied to savings. The separate "cost of doing nothing" figure assumes 3%/yr price escalation and is labelled accordingly.</p>
              <p><strong>Kotitalousvähennys</strong> (if selected) estimates 40% of the installation-labour component, anchored to the standard-installation baseline (€{D.residentialCostBaseline.installationExVat_EUR.toLocaleString("fi-FI")} ex VAT) and capped at {currency(D.kotitalousvahennys.maxCreditPerPerson_EUR)} per person per year, per 2024 Finnish Tax Administration rules. It reduces the effective investment, never the displayed benefit streams.</p>
              <p><strong>Data currency:</strong> tariff structure and spot statistics are {D.meta.tariffDataYear} Finnish market data; FCR reserve prices are official Fingrid {D.meta.fcrDataYear} yearly-market results. Source: {D.meta.primarySource}. Spot price data: {D.meta.spotDataSource}.</p>
              <p><strong>Licensing note:</strong> {D.meta.licenceNote}</p>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
