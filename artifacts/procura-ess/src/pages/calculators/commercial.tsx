import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { useTranslation } from "react-i18next";
import { trackEvent } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Calculator, AlertTriangle, ExternalLink, ChevronDown, ChevronUp, Info } from "lucide-react";
import { calculateCommercial, CommercialInputs, ScenarioResult } from "@/lib/calculator-engine";
import { MARKET_DATA } from "@/lib/calculator-data";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface MarketMeta { source: string; period: string; lastVerified: string | null; verifiedBy: string | null; managed: boolean; }

const D = MARKET_DATA;

function currency(n: number, dp = 0) {
  return "€" + n.toLocaleString("fi-FI", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

function ScenarioCard({ s }: { s: ScenarioResult }) {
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
        <span className="text-sm font-bold text-foreground">
          {s.paybackYears > 30 ? ">30" : s.paybackYears} yrs
        </span>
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
          {open ? "Hide" : "Show"} breakdown
        </button>
        {open && (
          <div className="mt-3 space-y-1.5">
            {[
              ["Spot arbitrage", s.annualBenefit.spotArbitrageEur],
              ["Solar self-consumption", s.annualBenefit.solarSelfConsumptionEur],
              ["VPP / FCR revenue", s.annualBenefit.vppRevenueEur],
              ["Demand charge savings", s.annualBenefit.demandChargeEur],
              ["Grid upgrade avoided (ann.)", s.annualBenefit.gridUpgradeAvoidedEur],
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

export default function CommercialCalculatorPage() {
  // Fire once on mount — no-op if analytics consent is absent
  useEffect(() => { trackEvent({ name: "calculator_view", params: { calculator_type: "commercial" } }); }, []);
  const [showFaq, setShowFaq] = useState(false);

  // Inputs
  const [batteryKwh, setBatteryKwh] = useState(200);
  const [batteryKw, setBatteryKw] = useState(100);
  const [installedCost, setInstalledCost] = useState(200000);
  const [annualConsumption, setAnnualConsumption] = useState(500000);
  const [tariff] = useState<"spot">("spot");
  const [solarKwp, setSolarKwp] = useState(0);
  const [vpp, setVpp] = useState(true);
  const [location, setLocation] = useState<"south" | "central" | "north">("south");

  const [operatingHours, setOperatingHours] = useState(2200);
  const [demandCharges, setDemandCharges] = useState(true);
  const [gridCapacity, setGridCapacity] = useState(150);
  const [requiredPeak, setRequiredPeak] = useState(200);

  const inputs: CommercialInputs = {
    batteryKwh, batteryKw, installedCostEur: installedCost,
    annualConsumptionKwh: annualConsumption,
    tariffType: tariff,
    solarKwp, vppParticipation: vpp, location,
    peakDemandKw: requiredPeak,
    operatingHoursPerYear: operatingHours,
    hasDemandCharges: demandCharges,
    gridConnectionCapacityKw: gridCapacity,
    requiredPeakKw: requiredPeak,
    businessType: "other",
  };
  const result = calculateCommercial(inputs);
  const base = result.scenarios[1];

  const { data: marketMeta } = useQuery<MarketMeta>({
    queryKey: ["market-data-meta"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/market-data/meta`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const { t } = useTranslation();

  return (
    <PublicLayout>
      <PageMeta title={t("meta.calculators.commercial.title")} description={t("meta.calculators.commercial.description")} />
      <section className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto max-w-5xl px-4 md:px-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-white/20 p-2 rounded-lg"><Calculator className="w-5 h-5" /></div>
            <span className="text-primary-foreground/80 text-sm font-medium">{t("calc.commercial.eyebrow")}</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">{t("calc.commercial.h1")}</h1>
          <p className="text-primary-foreground/80 leading-relaxed max-w-2xl">
            {t("calc.commercial.description")}
          </p>
          <p className="text-primary-foreground/60 text-sm mt-3">
            {t("calc.commercial.note")}{" "}
            <Link href="/quote-request?type=commercial" className="underline">{t("calc.commercial.ctaProposal")}</Link>
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-5xl px-4 md:px-8 py-10">
        <div className="bg-muted/40 border border-border rounded-xl px-4 py-3 mb-8 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">Data: <span className="font-medium text-foreground">Fingrid Open Data, {marketMeta?.period ?? D.meta.coveragePeriod}</span></span>
          {marketMeta?.lastVerified ? (
            <span className="text-muted-foreground">Verified: <span className="font-medium">{new Date(marketMeta.lastVerified).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span></span>
          ) : (
            <span className="text-muted-foreground">Updated: <span className="font-medium">{D.meta.lastUpdated}</span></span>
          )}
          <a href="https://avoin.fingrid.fi/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">Fingrid Open Data <ExternalLink className="w-3 h-3" /></a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Inputs */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h2 className="font-semibold text-lg">{t("calc.commercial.sections.systemParams")}</h2>

              <div className="space-y-2">
                <div className="flex justify-between"><Label className="text-sm font-medium">Battery capacity</Label><span className="text-primary font-bold">{batteryKwh} kWh</span></div>
                <Slider min={50} max={5000} step={50} value={[batteryKwh]} onValueChange={([v]) => setBatteryKwh(v)} />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between"><Label className="text-sm font-medium">Inverter / PCS power</Label><span className="text-primary font-bold">{batteryKw} kW</span></div>
                <Slider min={25} max={2000} step={25} value={[batteryKw]} onValueChange={([v]) => setBatteryKw(v)} />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Total installed cost (excl. VAT)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                  <Input type="number" value={installedCost} onChange={e => setInstalledCost(Number(e.target.value))} className="pl-7" />
                </div>
                <p className="text-xs text-muted-foreground">Indicative range: €700–€1,200/kWh installed (100–500 kWh systems).</p>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Annual electricity consumption (kWh)</Label>
                <Input type="number" value={annualConsumption} onChange={e => setAnnualConsumption(Number(e.target.value))} />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Annual operating hours</Label>
                <Input type="number" value={operatingHours} onChange={e => setOperatingHours(Number(e.target.value))} min={500} max={8760} />
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h2 className="font-semibold text-lg">{t("calc.commercial.sections.demandGrid")}</h2>

              <div className="space-y-2">
                <div className="flex justify-between"><Label className="text-sm font-medium">Current peak demand</Label><span className="text-primary font-bold">{requiredPeak} kW</span></div>
                <Slider min={25} max={2000} step={25} value={[requiredPeak]} onValueChange={([v]) => setRequiredPeak(v)} />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between"><Label className="text-sm font-medium">Grid connection capacity</Label><span className="font-bold">{gridCapacity} kW</span></div>
                <Slider min={25} max={2000} step={25} value={[gridCapacity]} onValueChange={([v]) => setGridCapacity(v)} />
                <p className="text-xs text-muted-foreground">If peak demand exceeds grid connection capacity, the battery avoids upgrade costs.</p>
              </div>

              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={demandCharges} onChange={e => setDemandCharges(e.target.checked)} className="mt-0.5 accent-primary" />
                <div>
                  <p className="text-sm font-medium">Include demand charge savings</p>
                  <p className="text-xs text-muted-foreground">Peak demand charges at ~€{D.commercial.demandCharge_EUR_kW_month}/kW/month.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={vpp} onChange={e => setVpp(e.target.checked)} className="mt-0.5 accent-primary" />
                <div>
                  <p className="text-sm font-medium flex items-center gap-1">
                    VPP / FCR participation
                    <a href="/knowledge/vpp-demand-response" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary"><Info className="w-3.5 h-3.5" /></a>
                  </p>
                  <p className="text-xs text-muted-foreground">Fingrid FCR-D/N reserve market revenue (via aggregator or direct).</p>
                </div>
              </label>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h2 className="font-semibold text-lg">{t("calc.commercial.sections.solar")}</h2>
              <div className="space-y-2">
                <div className="flex justify-between"><Label className="text-sm font-medium">Solar capacity</Label><span className="text-primary font-bold">{solarKwp > 0 ? `${solarKwp} kWp` : "None"}</span></div>
                <Slider min={0} max={1000} step={10} value={[solarKwp]} onValueChange={([v]) => setSolarKwp(v)} />
              </div>
              {solarKwp > 0 && (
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
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-3 space-y-5">
            <h2 className="font-semibold text-lg">{t("calc.commercial.sections.results")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {result.scenarios.map(s => <ScenarioCard key={s.label} s={s} />)}
            </div>

            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h3 className="font-semibold">{t("calc.commercial.sections.baseCaseBreakdown")}</h3>
              <div className="space-y-2">
                {[
                  [t("calc.commercial.labels.spotArbitrage"),       base.annualBenefit.spotArbitrageEur],
                  [t("calc.commercial.labels.solarSelfConsumption"),base.annualBenefit.solarSelfConsumptionEur],
                  [t("calc.commercial.labels.vppFcrReserve"),       base.annualBenefit.vppRevenueEur],
                  [t("calc.commercial.labels.demandChargeReduction"),base.annualBenefit.demandChargeEur],
                  [t("calc.commercial.labels.gridUpgradeAvoided"),  base.annualBenefit.gridUpgradeAvoidedEur],
                ].map(([label, value]) => (
                  <div key={label as string} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-muted-foreground min-w-0">{label as string}</span>
                    <span className={`font-medium flex-shrink-0 ${(value as number) === 0 ? "text-muted-foreground" : ""}`}>
                      {(value as number) === 0 ? "—" : `${currency(value as number)}/yr`}
                    </span>
                  </div>
                ))}
                <div className="border-t pt-2 flex items-baseline justify-between gap-3 font-semibold">
                  <span className="min-w-0">{t("calc.commercial.labels.totalAnnualBenefit")}</span>
                  <span className="text-primary flex-shrink-0">{currency(base.annualBenefit.totalAnnualBenefitEur)}/yr</span>
                </div>
              </div>
            </div>

            {/* Stats — equal-height cards via items-stretch */}
            <div className="grid grid-cols-2 gap-4 items-stretch">
              <div className="bg-muted/40 border border-border rounded-xl p-4 flex flex-col items-center justify-center text-center min-h-[5.5rem]">
                <div className="text-sm text-muted-foreground mb-1">{t("calc.commercial.labels.capacityAtYear10")}</div>
                <div className="text-xl font-bold">{result.degradedCapacityAtY10Kwh} kWh</div>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex flex-col items-center justify-center text-center min-h-[5.5rem]">
                <div className="text-sm text-muted-foreground mb-1">{t("calc.commercial.labels.costPerKwhInstalled")}</div>
                <div className="text-xl font-bold whitespace-nowrap">{currency(installedCost / batteryKwh)}/kWh</div>
              </div>
            </div>

            {result.solarNote && <p className="text-xs text-muted-foreground italic">{result.solarNote}</p>}

            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 dark:text-amber-300">{D.meta.disclaimer}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button asChild size="lg" className="font-semibold">
                <Link href="/quote-request?type=commercial">{t("calc.commercial.cta1")}</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="font-semibold">
                <Link href="/calculators/residential">{t("calc.commercial.cta2")}</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t pt-10">
          <button onClick={() => setShowFaq(!showFaq)} className="flex items-center gap-2 text-xl font-bold mb-4 hover:text-primary transition-colors">
            {showFaq ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            {t("calc.commercial.faqHeading")}
          </button>
          {showFaq && (
            <div className="space-y-3 text-sm text-muted-foreground max-w-3xl">
              <p><strong>Demand charge savings</strong> are calculated using the battery's rated kW power, assuming it can reduce peak demand by up to {(D.commercial.peakDemandReductionPct * 100).toFixed(0)}% when correctly dispatched, at the typical Finnish DSO demand charge rate of €{D.commercial.demandCharge_EUR_kW_month}/kW/month.</p>
              <p><strong>Grid upgrade avoided</strong> is modelled as the annualised cost (over 15 years) of a grid capacity upgrade at €{D.commercial.gridCapacityUpgradeCost_EUR_kW}/kW — applicable where the current peak demand exceeds the grid connection capacity.</p>
              <p><strong>VPP/FCR revenue</strong> is scaled from residential estimates using battery kWh capacity. Commercial systems may participate directly (rather than via aggregator) if capacity is sufficient — which changes the fee structure.</p>
              <p><strong>Data source:</strong> {D.meta.primarySource}. {D.meta.licenceNote}</p>
              <p>For projects above 1,000 kW, standard tariff and FCR assumptions may not apply. Contact us for a project-specific analysis.</p>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
