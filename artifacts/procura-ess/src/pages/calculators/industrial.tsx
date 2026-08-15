import { useState, useMemo, useRef, useEffect } from "react";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BarChart, Bar, LineChart, Line, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  Legend, ResponsiveContainer, Cell, ReferenceLine,
} from "recharts";
import {
  Info, AlertTriangle, ChevronDown, ChevronUp, TrendingUp,
  Zap, Building2, Calculator, ExternalLink, Upload,
  BarChart2, Shield, AlertCircle, DollarSign, CheckCircle2,
  FileText, ChevronRight,
} from "lucide-react";
import {
  calculateIndustrial, computeCapex, computeGridCapitalBenefit,
  ENGINE_ASSUMPTIONS_VERSION,
  type IndustrialInputs, type SiteInputs, type BatteryInputs,
  type CapexInputs, type OpexInputs, type FinancingInputs,
  type RevenueInputs, type ReserveServiceInputs, type ScenarioOutput,
  type IntervalDataStatus, type GridCapacityTreatment,
  type DataCentreInputs,
} from "@/lib/industrial-calculator-engine";

/** Screening defaults for the Data Centre archetype. Replaced by actual site data. */
const DEFAULT_DC: DataCentreInputs = {
  itLoadKw: 800, pue: 1.5, gridConnectionKw: 1_500,
  upsTopology: "N+1", existingUpsCapacityKwh: 200, backupGeneratorKw: 1_200,
  criticalLoadKw: 400, minResilienceDurationMin: 15,
  plannedExpansionKw: 200, commercialDispatchFraction: 0.50,
};
import { INDUSTRIAL_DEFAULTS, FINGRID_REFERENCE } from "@/lib/industrial-calculator-data";
import {
  SITE_ARCHETYPES, getArchetype, applyArchetypeDefaults,
  ARCHETYPE_ASSUMPTIONS_VERSION, ARCHETYPE_ASSUMPTIONS_NOTE,
  type ArchetypeId,
} from "@/lib/industrial-archetypes";
import { parseIntervalCsv, type IntervalValidationReport } from "@/lib/interval-data";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// ─── Formatting helpers ───────────────────────────────────────────────────────

function eur(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? "−" : "";
  if (a >= 1_000_000) return `${sign}€${(a / 1_000_000).toFixed(2)}M`;
  if (a >= 1_000) return `${sign}€${(a / 1_000).toFixed(1)}k`;
  return `${sign}€${a.toFixed(0)}`;
}
function eurFull(n: number): string {
  const sign = n < 0 ? "−" : "";
  return `${sign}€${Math.abs(Math.round(n)).toLocaleString("fi-FI")}`;
}
function pct(n: number, dp = 1): string { return `${n.toFixed(dp)}%`; }

// ── Indicative-mode formatting ────────────────────────────────────────────────
// In Indicative Opportunity mode results are screening estimates from
// defaults/manual inputs. Headline financials are rounded and prefixed with
// "≈" so one-decimal precision is never mistaken for a bankable figure.
function roundSig(n: number, sig = 2): number {
  if (n === 0) return 0;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.abs(n))) - sig + 1);
  return Math.round(n / mag) * mag;
}
function eurApprox(n: number): string { return `≈ ${eur(roundSig(n, 2))}`; }
function pctApprox(n: number): string { return `≈ ${Math.round(n)}%`; }
function yearsApprox(n: number): string { return `~${Math.round(n)} yr`; }
function num(n: number, dp = 1): string { return n.toLocaleString("fi-FI", { minimumFractionDigits: dp, maximumFractionDigits: dp }); }

// ─── Sub-components ───────────────────────────────────────────────────────────

function FieldTip({ label, tip, unit }: { label: string; tip?: string; unit?: string }) {
  return (
    <div className="flex items-center gap-1 mb-1">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {tip && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help flex-shrink-0" />
          </TooltipTrigger>
          <TooltipContent className="max-w-xs text-xs leading-relaxed">{tip}</TooltipContent>
        </Tooltip>
      )}
      {unit && <span className="text-xs text-muted-foreground ml-auto">{unit}</span>}
    </div>
  );
}

function Num({
  label, value, onChange, min, max, step, unit, tip, hint, disabled,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min?: number; max?: number; step?: number; unit?: string; tip?: string; hint?: string; disabled?: boolean;
}) {
  return (
    <div className="space-y-1">
      <FieldTip label={label} tip={tip} unit={unit} />
      <Input
        type="number" value={value} min={min} max={max} step={step ?? 1} disabled={disabled}
        onChange={e => onChange(Number(e.target.value))}
        className="text-sm"
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function MetricCard({
  label, value, sub, color, note,
}: { label: string; value: string; sub?: string; color?: string; note?: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4 flex flex-col">
      <span className="text-xs text-muted-foreground uppercase tracking-widest mb-1">{label}</span>
      <span className={`text-2xl font-bold leading-tight ${color ?? "text-foreground"}`}>{value}</span>
      {sub && <span className="text-xs text-muted-foreground mt-0.5">{sub}</span>}
      {note && <span className="text-xs text-amber-600 mt-1">{note}</span>}
    </div>
  );
}

function ScenCard({ s, wacc, indicative }: { s: ScenarioOutput; wacc: number; indicative?: boolean }) {
  const [open, setOpen] = useState(false);
  const color =
    s.label === "Conservative"
      ? { border: "border-amber-200", bg: "bg-amber-50", txt: "text-amber-700", badge: "bg-amber-100 text-amber-800" }
      : s.label === "Base Case"
      ? { border: "border-primary/30", bg: "bg-primary/5", txt: "text-primary", badge: "bg-primary/10 text-primary" }
      : { border: "border-green-200", bg: "bg-green-50", txt: "text-green-700", badge: "bg-green-100 text-green-800" };
  const npvPos = s.npvEur >= 0;
  return (
    <div className={`border rounded-2xl p-5 flex flex-col ${color.border} ${color.bg}`}>
      <span className={`text-xs font-bold uppercase tracking-widest mb-2 ${color.txt}`}>{s.label}</span>
      <div className={`text-2xl font-bold leading-tight mb-0.5 ${color.txt}`}>
        {indicative ? eurApprox(s.annualNetBenefitEurY1) : eur(s.annualNetBenefitEurY1)}<span className="text-sm font-semibold ml-1 opacity-70">/yr Y1</span>
      </div>
      {indicative && (
        <span className="text-[11px] font-medium text-amber-700 bg-amber-100 border border-amber-200 rounded px-1.5 py-0.5 self-start mb-1">Screening estimate — not decision-grade</span>
      )}
      <div className="grid grid-cols-2 gap-2 mt-3 mb-3">
        {[
          ["CAPEX", indicative ? eurApprox(s.totalCapexEur) : eur(s.totalCapexEur), "text-foreground"],
          s.netInvestmentEur < s.totalCapexEur
            ? ["Net Invest.", indicative ? eurApprox(s.netInvestmentEur) : eur(s.netInvestmentEur), "text-blue-700"]
            : ["Net Invest.", "—", "text-muted-foreground"],
          ["NPV", indicative ? eurApprox(s.npvEur) : `${npvPos ? "+" : ""}${eur(s.npvEur)}`, npvPos ? "text-green-700" : "text-red-600"],
          ["IRR", s.irrPct !== null ? (indicative ? pctApprox(s.irrPct) : pct(s.irrPct)) : "—", s.irrPct !== null && s.irrPct >= wacc ? "text-green-700" : "text-red-600"],
          ["Payback", s.simplePaybackYears !== null ? (indicative ? yearsApprox(s.simplePaybackYears) : `${s.simplePaybackYears.toFixed(1)} yr`) : ">horizon", "text-foreground"],
          ["Disc. PB", s.discountedPaybackYears !== null ? (indicative ? yearsApprox(s.discountedPaybackYears) : `${s.discountedPaybackYears} yr`) : ">horizon", "text-foreground"],
          ["OPEX Y1", indicative ? eurApprox(s.annualOpexEurY1) : eur(s.annualOpexEurY1), "text-muted-foreground"],
        ].map(([l, v, c]) => (
          <div key={l as string} className="bg-background/60 rounded-lg p-2 text-center">
            <div className={`text-sm font-semibold ${c}`}>{v}</div>
            <div className="text-xs text-muted-foreground">{l}</div>
          </div>
        ))}
      </div>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mt-auto pt-2 border-t border-current/10"
      >
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {open ? "Hide" : "Show"} scenario assumptions
      </button>
      {open && (
        <ul className="mt-2 space-y-1">
          {s.scenarioAssumptions.map((a, i) => (
            <li key={i} className="text-xs text-muted-foreground flex gap-1">
              <span className="flex-shrink-0">•</span><span>{a}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RevChart({ rev }: { rev: ScenarioOutput["revenueY1"] }) {
  const data = [
    { name: "Spot Arbitrage", value: rev.arbitrageEur, cat: "market" },
    { name: "Demand Reduction", value: rev.peakReductionEur, cat: "deterministic" },
    // Grid capacity benefit is a one-time CAPEX offset (not annual revenue) — excluded from chart.
    { name: "Self-Consumption", value: rev.selfConsumptionEur, cat: "deterministic" },
    { name: "Curtailment", value: rev.curtailmentEur, cat: "market" },
    { name: "EV Energy Shifting", value: rev.evShiftEur, cat: "market" },
    { name: "EV Peak Buffering", value: rev.evBufferEur, cat: "deterministic" },
    { name: "Resilience (declared)", value: rev.resilienceEur, cat: "deterministic" },
    ...Object.entries(rev.reserveByProduct).map(([k, v]) => ({ name: k, value: v, cat: "reserve" })),
  ].filter(d => d.value > 0).sort((a, b) => b.value - a.value);
  const COLORS: Record<string, string> = { market: "#2563eb", deterministic: "#16a34a", reserve: "#7c3aed" };
  if (data.length === 0) return <p className="text-sm text-muted-foreground italic">No revenue streams enabled.</p>;
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 36)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 60, top: 4, bottom: 4 }}>
        <XAxis type="number" tickFormatter={v => eur(v)} tick={{ fontSize: 11 }} />
        <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 11 }} />
        <RTooltip formatter={(v: number) => [eurFull(v), "Annual (Year 1)"]} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
          {data.map((d, i) => <Cell key={i} fill={COLORS[d.cat] ?? "#6b7280"} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function CashFlowChart({ s }: { s: ScenarioOutput }) {
  const data = s.yearlyData.map(yd => ({
    year: `Y${yd.year}`,
    net: yd.netBenefitEur,
    cumulative: yd.cumulativeCashFlowEur,
    pv: yd.cumulativePVEur,
  }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <ComposedChart data={data} margin={{ left: 8, right: 8, top: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
        <XAxis dataKey="year" tick={{ fontSize: 10 }} />
        <YAxis yAxisId="l" tickFormatter={v => eur(v)} tick={{ fontSize: 10 }} width={60} />
        <YAxis yAxisId="r" orientation="right" tickFormatter={v => eur(v)} tick={{ fontSize: 10 }} width={60} />
        <RTooltip formatter={(v: number, n: string) => [eurFull(v), n]} />
        <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
        <ReferenceLine yAxisId="r" y={0} stroke="#888" strokeDasharray="4 4" />
        <Bar yAxisId="l" dataKey="net" name="Annual Net Benefit" maxBarSize={28}>
          {data.map((d, i) => <Cell key={i} fill={d.net >= 0 ? "#16a34a" : "#dc2626"} fillOpacity={0.8} />)}
        </Bar>
        <Line yAxisId="r" type="monotone" dataKey="cumulative" stroke="#1e40af" dot={false} name="Cumulative CF" strokeWidth={2} />
        <Line yAxisId="r" type="monotone" dataKey="pv" stroke="#7c3aed" dot={false} name="Cumulative NPV" strokeWidth={1.5} strokeDasharray="5 3" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function DegradationChart({ s }: { s: ScenarioOutput }) {
  const data = s.yearlyData.map(yd => ({
    year: `Y${yd.year}`,
    mwh: yd.capacityMWh,
    pct: (yd.capacityFraction * 100),
  }));
  return (
    <ResponsiveContainer width="100%" height={180}>
      <LineChart data={data} margin={{ left: 8, right: 8, top: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
        <XAxis dataKey="year" tick={{ fontSize: 10 }} />
        <YAxis yAxisId="l" tickFormatter={v => `${v.toFixed(1)} MWh`} tick={{ fontSize: 10 }} width={64} />
        <YAxis yAxisId="r" orientation="right" tickFormatter={v => `${v.toFixed(0)}%`} tick={{ fontSize: 10 }} width={40} />
        <RTooltip formatter={(v: number, n: string) => [n.includes("MWh") ? `${v.toFixed(2)} MWh` : `${v.toFixed(1)}%`, n]} />
        <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
        <Line yAxisId="l" type="monotone" dataKey="mwh" stroke="#2563eb" dot={false} name="Usable Capacity (MWh)" strokeWidth={2} />
        <Line yAxisId="r" type="monotone" dataKey="pct" stroke="#d97706" dot={false} name="Capacity %" strokeWidth={1.5} strokeDasharray="5 3" />
      </LineChart>
    </ResponsiveContainer>
  );
}

function BankabilityMeter({ b }: { b: ReturnType<typeof calculateIndustrial>["bankability"] }) {
  const gradeColor =
    b.grade === "A" ? "text-green-700 bg-green-50 border-green-200"
    : b.grade === "B" ? "text-blue-700 bg-blue-50 border-blue-200"
    : b.grade === "C" ? "text-amber-700 bg-amber-50 border-amber-200"
    : b.grade === "D" ? "text-orange-700 bg-orange-50 border-orange-200"
    : "text-red-700 bg-red-50 border-red-200";
  const barColor =
    b.grade === "A" ? "bg-green-500" : b.grade === "B" ? "bg-blue-500"
    : b.grade === "C" ? "bg-amber-500" : "bg-red-500";
  const components = [
    ["Revenue Diversification", b.components.revenueDiversification],
    ["Ancillary Market Exposure", b.components.ancillaryDependence],
    ["Financial Return vs WACC", b.components.financialReturn],
    ["Utilization & Cycling", b.components.utilization],
    ["Data Completeness", b.components.dataCompleteness],
    ["Grid & Site Certainty", b.components.gridSiteCertainty],
  ] as const;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className={`text-3xl font-black rounded-xl border-2 px-4 py-2 ${gradeColor}`}>{b.grade}</div>
        <div>
          <p className="font-semibold text-lg">{b.overall}/100</p>
          <p className="text-sm text-muted-foreground">{b.gradeLabel}</p>
        </div>
      </div>
      <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${b.overall}%` }} />
      </div>
      <div className="space-y-3">
        {components.map(([label, comp]) => (
          <div key={label} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium">{label}</span>
              <span className="text-muted-foreground">{comp.score}/{comp.max}</span>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary/60 rounded-full" style={{ width: `${(comp.score / comp.max) * 100}%` }} />
            </div>
            <p className="text-xs text-muted-foreground">{comp.note}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground italic border-t pt-2">
        Internal screening indicator only. Not a credit rating, investment-grade assessment, or recommendation.
        Scores reflect data entered and modeled assumptions — not independent due diligence.
      </p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type Def = typeof INDUSTRIAL_DEFAULTS;

export default function IndustrialCalculatorPage() {
  const { t } = useTranslation();

  // ── State ──────────────────────────────────────────────────────────────────
  const [site, setSite] = useState<SiteInputs>({ ...INDUSTRIAL_DEFAULTS.site });
  const [battery, setBattery] = useState<BatteryInputs>({ ...INDUSTRIAL_DEFAULTS.battery });
  const [capex, setCapex] = useState<CapexInputs>({ ...INDUSTRIAL_DEFAULTS.capex });
  const [opex, setOpex] = useState<OpexInputs>({ ...INDUSTRIAL_DEFAULTS.opex });
  const [financing, setFinancing] = useState<FinancingInputs>({ ...INDUSTRIAL_DEFAULTS.financing });
  const [revenue, setRevenue] = useState<RevenueInputs>({
    ...INDUSTRIAL_DEFAULTS.revenue,
    reserveServices: INDUSTRIAL_DEFAULTS.revenue.reserveServices.map(s => ({ ...s })),
  });

  const us = (u: Partial<SiteInputs>) => setSite(s => ({ ...s, ...u }));
  const ub = (u: Partial<BatteryInputs>) => setBattery(b => ({ ...b, ...u }));
  const uc = (u: Partial<CapexInputs>) => setCapex(c => ({ ...c, ...u }));
  const uo = (u: Partial<OpexInputs>) => setOpex(o => ({ ...o, ...u }));
  const uf = (u: Partial<FinancingInputs>) => setFinancing(f => ({ ...f, ...u }));
  const ur = (u: Partial<RevenueInputs>) => setRevenue(r => ({ ...r, ...u }));
  const usvc = (i: number, u: Partial<ReserveServiceInputs>) =>
    setRevenue(r => ({
      ...r,
      reserveServices: r.reserveServices.map((s, idx) => idx === i ? { ...s, ...u } : s),
    }));

  // UI state
  const [showYearly, setShowYearly] = useState(false);
  const [showRef, setShowRef] = useState(false);
  const [showMethodology, setShowMethodology] = useState(false);
  const [csvReport, setCsvReport] = useState<IntervalValidationReport | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvName, setCsvName] = useState<string | null>(null);
  const [tariffConfirmed, setTariffConfirmed] = useState(false);
  const [archetypeId, setArchetypeId] = useState<ArchetypeId | "none">("none");
  const [dataCentre, setDc] = useState<DataCentreInputs | undefined>(undefined);
  const udc = (u: Partial<DataCentreInputs>) => setDc(d => ({ ...(d ?? DEFAULT_DC), ...u }));
  const fileRef = useRef<HTMLInputElement>(null);

  // Apply an archetype's preliminary defaults to the current inputs.
  function applyArchetype(id: ArchetypeId) {
    setArchetypeId(id);
    const arch = getArchetype(id);
    const next = applyArchetypeDefaults(
      { site, battery, capex, opex, financing, revenue, dataCentre },
      arch,
    );
    setSite(next.site);
    setBattery(next.battery);
    setCapex(next.capex);
    setOpex(next.opex);
    setRevenue(next.revenue);
    setDc(next.dataCentre);
  }

  // ── Calculation ────────────────────────────────────────────────────────────
  const inputs: IndustrialInputs = useMemo(
    () => ({ site, battery, capex, opex, financing, revenue, dataCentre }),
    [site, battery, capex, opex, financing, revenue, dataCentre],
  );
  const intervalStatus: IntervalDataStatus | null = useMemo(
    () => csvReport
      ? {
          ok: csvReport.ok,
          resolution: csvReport.resolution,
          coverageMonths: csvReport.coverageMonths,
          completenessPct: csvReport.completenessPct,
          errorCount: csvReport.issues.filter(i => i.severity === "error").length,
          warningCount: csvReport.issues.filter(i => i.severity === "warning").length,
        }
      : null,
    [csvReport],
  );
  // Measured interval statistics count as the ACTIVE model inputs only while
  // the site fields exactly match the values derived from the validated
  // upload. Editing any of them by hand reverts the model to manual inputs —
  // and with it, investment-grade eligibility.
  const measuredDataApplied = useMemo(() => {
    if (!csvReport || !csvReport.ok) return false;
    return (
      site.annualConsumptionMWh === Math.round(csvReport.totalMWh * (365 / Math.max(1, csvReport.coverageDays))) &&
      site.peakDemandKw === Math.round(csvReport.peakKw) &&
      site.loadFactorPct === Math.round(csvReport.loadFactorPct)
    );
  }, [csvReport, site.annualConsumptionMWh, site.peakDemandKw, site.loadFactorPct]);
  const result = useMemo(
    () => calculateIndustrial(inputs, { intervalStatus, tariffConfirmed, measuredDataApplied }),
    [inputs, intervalStatus, tariffConfirmed, measuredDataApplied],
  );
  const indicative = result.confidence.level === "indicative";
  const base = result.scenarios[1];
  const totalCapex = result.totalCapexEur;
  const durationH = battery.ratedPowerMW > 0 ? battery.ratedEnergyMWh / battery.ratedPowerMW : 0;

  // Per-service computed revenue for display
  const svcRevenues = useMemo(
    () => revenue.reserveServices.map(svc => {
      if (!svc.enabled) return 0;
      const eligMW = svc.committedMW * (svc.eligibleCapacityPct / 100);
      const cap = eligMW * svc.capacityPriceEur_MW_h * svc.eligibleHoursPerYear * (1 - svc.aggregatorSharePct / 100);
      const act = svc.activationEnergyEnabled ? svc.activationEnergyMWhPerYear * svc.activationEnergyRevenueEur_MWh * (1 - svc.aggregatorSharePct / 100) : 0;
      return cap + act;
    }),
    [revenue.reserveServices],
  );

  // CSV upload handler — parses and validates the interval export
  function handleCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvName(file.name);
    setCsvReport(null);
    setCsvError(null);
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = parseIntervalCsv(ev.target?.result as string);
        if (parsed.points.length === 0) {
          setCsvError("Could not parse any timestamped rows. Expected a CSV with a timestamp column (ISO 8601, dd.mm.yyyy hh:mm, or epoch) and a numeric kW consumption column.");
        } else {
          setCsvReport(parsed.report);
        }
      } catch { setCsvError("File read error. Please check the format."); }
    };
    reader.readAsText(file);
  }

  // Apply measured statistics from validated interval data to the model inputs
  function applyMeasuredStats() {
    if (!csvReport) return;
    us({
      annualConsumptionMWh: Math.round(csvReport.totalMWh * (365 / Math.max(1, csvReport.coverageDays))),
      peakDemandKw: Math.round(csvReport.peakKw),
      loadFactorPct: Math.round(csvReport.loadFactorPct),
    });
  }

  // ── Reserve product short descriptions ────────────────────────────────────
  const SVC_DESC: Record<string, string> = {
    "FCR-N": "Normal operation, ±200mHz, ~50% SOC",
    "FCR-D-Up": "Disturbance upward, f<49.5Hz",
    "FCR-D-Down": "Disturbance downward, f>50.5Hz",
    "aFRR-Up": "Automatic secondary, fast upward",
    "aFRR-Down": "Automatic secondary, fast downward",
    "mFRR-Up": "Manual tertiary, energy-only upward",
    "mFRR-Down": "Manual tertiary, energy-only downward",
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <PublicLayout>
      <PageMeta title={t("meta.calculators.industrial.title")} description={t("meta.calculators.industrial.description")} />
      {/* Header */}
      <section className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="bg-white/20 p-2 rounded-lg"><Zap className="w-5 h-5" /></div>
            <span className="text-primary-foreground/80 text-sm font-medium">Industrial BESS Feasibility Engine</span>
            <Badge variant="outline" className="border-white/40 text-white/80 text-xs">≥1 MW projects</Badge>
            <Badge variant="outline" className="border-amber-400/60 text-amber-200 text-xs">Investment Screening — Not a Quotation</Badge>
          </div>
          <h1 className="text-3xl font-bold mb-2">Industrial BESS Feasibility Engine</h1>
          <p className="text-primary-foreground/80 max-w-3xl leading-relaxed">
            Full financial feasibility model for grid-scale battery energy storage projects above 1&nbsp;MW.
            Includes NPV, IRR, discounted payback, multi-scenario revenue stacking, degradation modelling,
            reserve market analysis and optimal sizing. For projects where precision matters.
          </p>
          <p className="text-primary-foreground/60 text-xs mt-3 max-w-2xl">
            All results are indicative screening estimates based on entered assumptions. 
            Actual project economics depend on market prices, network tariffs, reserve clearing, battery 
            performance, dispatch strategy, prequalification outcomes and regulatory changes. 
            Not engineering design or financial advice.
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-7xl px-4 md:px-8 py-8 space-y-8">

        {/* ── Archetype Selector (screening defaults only) ──────────────── */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h2 className="font-bold text-lg flex items-center gap-2"><Building2 className="w-5 h-5 text-primary" />Site Archetype (Preliminary Defaults)</h2>
            <Badge variant="outline" className="text-xs text-amber-700 border-amber-200">Screening only — replaced by your actual data</Badge>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            {ARCHETYPE_ASSUMPTIONS_NOTE} Assumption set <span className="font-mono">{ARCHETYPE_ASSUMPTIONS_VERSION}</span>.
            Selecting an archetype pre-fills typical load, tariff and revenue-stream defaults for an Indicative Opportunity screen —
            it never substitutes for actual interval data, which is required for a Procurement-Grade Assessment.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {SITE_ARCHETYPES.map(a => (
              <button
                key={a.id}
                onClick={() => applyArchetype(a.id)}
                className={`text-left border rounded-xl p-3 transition-colors ${archetypeId === a.id ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border hover:border-primary/40 hover:bg-primary/5"}`}
              >
                <p className="font-semibold text-sm leading-tight">{a.label}</p>
                <p className="text-xs text-muted-foreground mt-1 leading-snug">{a.description}</p>
              </button>
            ))}
          </div>
          {archetypeId !== "none" && (
            <div className="mt-4 bg-muted/40 border border-border rounded-xl p-4 text-xs space-y-2">
              <p className="font-semibold text-foreground">{getArchetype(archetypeId).label} — screening notes</p>
              <ul className="space-y-1 text-muted-foreground">
                {getArchetype(archetypeId).screeningNotes.map((n, i) => (
                  <li key={i} className="flex gap-1.5"><span className="flex-shrink-0">•</span><span>{n}</span></li>
                ))}
              </ul>
              <p className="text-amber-700">
                These defaults describe a typical site of this kind, not yours. Edit every value below to match your facility,
                and upload ~12 months of actual interval data before treating any result as decision-grade.
              </p>
            </div>
          )}
        </div>

        {/* ── Data Centre Engineering Inputs ─────────────────────────────── */}
        {archetypeId === "data_centre" && dataCentre && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="font-bold text-base flex items-center gap-2 text-amber-800">
                <Shield className="w-5 h-5" />Data Centre Engineering Inputs
              </h3>
              <Badge variant="outline" className="border-amber-300 text-amber-800 text-xs">Advanced / Engineering Review Required</Badge>
            </div>
            <p className="text-xs text-amber-700 mb-4">
              These inputs govern the hard ring-fencing of protected UPS/resilience capacity before any commercial dispatch claim.
              Protected kW and kWh are reserved at a hard boundary — never counted as commercial revenue.
              All values must be confirmed by a qualified power systems or critical-facilities engineer before any investment decision.
            </p>

            {/* Facility parameters */}
            <p className="text-xs font-semibold text-amber-800 mb-2">Facility Parameters</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-5">
              <Num label="IT load" value={dataCentre.itLoadKw} onChange={v => udc({ itLoadKw: v })} unit="kW" step={50} min={0}
                tip="IT equipment power demand at full draw (kW). The load the UPS system must sustain. Does not include cooling, lighting, or other facility loads." />
              <Num label="PUE" value={dataCentre.pue} onChange={v => udc({ pue: v })} unit="" step={0.05} min={1.0} max={3.0}
                tip="Power Usage Effectiveness = total facility power / IT power. PUE 1.0 = ideal. Typical modern DC: 1.3–1.6; legacy: 1.8–2.5."
                hint={`Total facility ≈ ${(dataCentre.itLoadKw * dataCentre.pue).toFixed(0)} kW`} />
              <Num label="Grid connection" value={dataCentre.gridConnectionKw} onChange={v => udc({ gridConnectionKw: v })} unit="kW" step={100} min={0}
                tip="Total contracted grid connection capacity at the facility (kW). Key constraint for expansion planning and grid-deferral sizing." />
              <Num label="Existing UPS capacity" value={dataCentre.existingUpsCapacityKwh} onChange={v => udc({ existingUpsCapacityKwh: v })} unit="kWh" step={50} min={0}
                tip="Total UPS battery capacity already installed (kWh) BEFORE adding the new BESS. The new BESS extends or supplements this." />
              <Num label="Backup generator" value={dataCentre.backupGeneratorKw} onChange={v => udc({ backupGeneratorKw: v })} unit="kW" step={100} min={0}
                tip="On-site backup generator capacity (kW). 0 = no generator. A generator covering the full IT load allows shorter bridge-time and more commercial headroom."
                hint={dataCentre.backupGeneratorKw >= dataCentre.itLoadKw * dataCentre.pue ? "Covers full facility" : dataCentre.backupGeneratorKw > 0 ? "Partial coverage" : "No generator"} />
            </div>

            {/* Ring-fencing parameters */}
            <div className="border-t border-amber-200 pt-4">
              <p className="text-xs font-semibold text-amber-800 mb-2">Ring-Fencing Parameters — Protected from Commercial Dispatch</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
                <div>
                  <FieldTip label="UPS topology" tip="Redundancy architecture: 2N = fully redundant (two independent UPS feeds); N+1 = one redundant module; N = no redundancy; none = no UPS (BESS is the primary backup). Affects available commercial headroom." />
                  <Select value={dataCentre.upsTopology} onValueChange={(v: DataCentreInputs["upsTopology"]) => udc({ upsTopology: v })}>
                    <SelectTrigger className="text-sm mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2N">2N — Fully Redundant</SelectItem>
                      <SelectItem value="N+1">N+1 — Module Redundant</SelectItem>
                      <SelectItem value="N">N — No Redundancy</SelectItem>
                      <SelectItem value="none">None — No UPS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Num label="Critical load (ring-fenced)" value={dataCentre.criticalLoadKw} onChange={v => udc({ criticalLoadKw: v })} unit="kW" step={50} min={0}
                  tip="Protected load the new BESS must sustain during a grid outage (kW). Hard ring-fenced from commercial dispatch — never counted as commercial revenue. Typically = IT load for full protection; may be a subset when the generator covers the rest after bridge time."
                  hint={`Ring-fences ${Math.min(dataCentre.criticalLoadKw, battery.ratedPowerMW * 1000).toFixed(0)} of ${(battery.ratedPowerMW * 1000).toFixed(0)} kW rated`} />
                <Num label="Min resilience duration" value={dataCentre.minResilienceDurationMin} onChange={v => udc({ minResilienceDurationMin: v })} unit="min" step={5} min={1}
                  tip="Minimum runtime the ring-fenced capacity must sustain the critical load (minutes). Ring-fenced energy = criticalLoadKw × minutes / 60 kWh. Typical UPS bridge-time to generator: 10–20 min."
                  hint={`Ring-fenced: ${(dataCentre.criticalLoadKw * dataCentre.minResilienceDurationMin / 60).toFixed(1)} kWh`} />
                <Num label="Commercial dispatch %" value={dataCentre.commercialDispatchFraction * 100} onChange={v => udc({ commercialDispatchFraction: Math.max(0, Math.min(100, v)) / 100 })} unit="%" step={5} min={0} max={100}
                  tip="Fraction of remaining gross capacity (after resilience block) committed to commercial dispatch. The rest is held as SOC headroom / additional resilience margin."
                  hint={`Commercial: ${(Math.max(0, battery.ratedEnergyMWh * 1000 - dataCentre.criticalLoadKw * dataCentre.minResilienceDurationMin / 60) * dataCentre.commercialDispatchFraction).toFixed(0)} kWh`} />
                <Num label="Planned IT expansion" value={dataCentre.plannedExpansionKw} onChange={v => udc({ plannedExpansionKw: v })} unit="kW" step={50} min={0}
                  tip="Planned IT load growth within the project horizon (kW). Used for sizing guidance and grid-deferral evaluation. Does not affect BESS revenue calculations directly." />
              </div>

              {/* Computed ring-fencing summary */}
              {result.allocation.dataCentreRingfencing && (() => {
                const rf = result.allocation.dataCentreRingfencing;
                const topologyCapped = rf.effectiveFraction < (dataCentre?.commercialDispatchFraction ?? 1);
                const hasExistingOffset = rf.existingUpsOffsetMWh > 0;
                return (
                  <div className="bg-white/70 border border-amber-200 rounded-xl p-3 text-xs">
                    <p className="font-semibold text-amber-800 mb-2">Computed Ring-Fencing</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <div className="text-amber-700 font-medium">Gross battery</div>
                        <div className="font-mono font-semibold">{(battery.ratedEnergyMWh * 1000).toFixed(0)} kWh / {(battery.ratedPowerMW * 1000).toFixed(0)} kW</div>
                      </div>
                      <div>
                        <div className="text-amber-700 font-medium">Reserved (resilience)</div>
                        <div className="font-mono font-semibold">{(rf.resilienceEnergyMWh * 1000).toFixed(0)} kWh / {rf.resiliencePowerKw.toFixed(0)} kW</div>
                        {hasExistingOffset && (
                          <div className="text-amber-600 mt-0.5">{(rf.existingUpsOffsetMWh * 1000).toFixed(0)} kWh covered by existing UPS</div>
                        )}
                      </div>
                      <div>
                        <div className="text-amber-700 font-medium">Available commercial</div>
                        <div className="font-mono font-semibold">{(rf.effectiveEnergyMWh * 1000).toFixed(0)} kWh / {rf.effectivePowerKw.toFixed(0)} kW</div>
                      </div>
                      <div>
                        <div className="text-amber-700 font-medium">Effective dispatch fraction</div>
                        <div className="font-mono font-semibold">{(rf.effectiveFraction * 100).toFixed(0)}% of remaining</div>
                        {topologyCapped && (
                          <div className="text-amber-600 mt-0.5">{dataCentre?.upsTopology} topology cap ({(rf.topologyCapFraction * 100).toFixed(0)}% max)</div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ── Input Panel ───────────────────────────────────────────────── */}
        <Tabs defaultValue="site">
          <TabsList className="flex flex-wrap h-auto gap-1 p-1 mb-0">
            {(["site", "battery", "costs", "financing", "revenue"] as const).map(t => (
              <TabsTrigger key={t} value={t} className="capitalize text-sm">
                {t === "site" ? "Site & Load" : t === "battery" ? "Battery System" : t === "costs" ? "Project Costs" : t === "financing" ? "Financing" : "Revenue Stack"}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ── Site & Load ── */}
          <TabsContent value="site" className="mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 bg-card border border-border rounded-2xl p-6">
              <div>
                <FieldTip label="Facility type" tip="Influences default load profile assumptions. Does not affect calculation results directly." />
                <Select value={site.facilityType} onValueChange={v => us({ facilityType: v })}>
                  <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[["industrial","Industrial / Manufacturing"],["commercial","Commercial / Office"],["data_centre","Data Centre"],["logistics","Logistics / Warehouse"],["port","Port / Marine Terminal"],["renewable","Renewable Energy Site"],["public","Public / Utility"],["other","Other"]].map(([v, l]) => (
                      <SelectItem key={v} value={v}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Num label="Annual consumption" value={site.annualConsumptionMWh} onChange={v => us({ annualConsumptionMWh: v })} unit="MWh/yr" min={0} tip="Total annual site electricity consumption in MWh. 1,000 MWh = 1 GWh." hint={`≈ ${(site.annualConsumptionMWh / 1000).toFixed(1)} GWh/yr`} />
              <Num label="Site peak demand" value={site.peakDemandKw} onChange={v => us({ peakDemandKw: v })} unit="kW" min={0} tip="Maximum instantaneous demand observed at the site meter, in kW. Used for demand charge and grid constraint calculations." hint={`${(site.peakDemandKw / 1000).toFixed(2)} MW`} />
              <Num label="Contracted grid capacity" value={site.contractedCapacityKw} onChange={v => us({ contractedCapacityKw: v })} unit="kW" min={0} tip="Current contracted grid connection capacity (kW). If site peak demand exceeds this, battery can defer grid reinforcement. Also constrains reserve market participation." hint={`${(site.contractedCapacityKw / 1000).toFixed(2)} MW`} />
              <Num label="Operating hours" value={site.operatingHoursPerYear} onChange={v => us({ operatingHoursPerYear: v })} unit="h/yr" min={100} max={8760} tip="Confirmed annual operating hours. 8,760 = always-on; typical industrial: 4,000–7,000 h/yr." />
              <Num label="Load factor" value={site.loadFactorPct} onChange={v => us({ loadFactorPct: v })} unit="%" min={0} max={100} tip="Average demand as a percentage of peak demand. loadFactor = avgKw / peakKw × 100." />
              <Num label="Energy tariff" value={site.energyTariffEur_kWh} onChange={v => us({ energyTariffEur_kWh: v })} unit="€/kWh" step={0.001} min={0} tip="All-in average energy cost including distribution, taxes and levies. Used for self-consumption savings calculations." />
              <Num label="Network demand charge" value={site.networkDemandChargeEur_kW_month} onChange={v => us({ networkDemandChargeEur_kW_month: v })} unit="€/kW/month" step={0.1} min={0} tip="DSO power/demand charge rate (tehomaksu). Enter your actual tariff. Finnish industrial DSOs: typically €5–€15/kW/month depending on voltage level and region." />
              <Num label="Peak energy premium" value={site.peakEnergyPremiumEur_kWh} onChange={v => us({ peakEnergyPremiumEur_kWh: v })} unit="€/kWh" step={0.001} min={0} tip="Extra energy cost during peak hours (if on a time-of-use tariff). Used in arbitrage savings calculations." />
              <div className="sm:col-span-2 lg:col-span-3 border-t pt-4">
                <p className="text-sm font-semibold mb-3 text-muted-foreground">Renewables on-site (optional)</p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <Num label="Solar capacity" value={site.solarCapacityKwp} onChange={v => us({ solarCapacityKwp: v })} unit="kWp" min={0} tip="Peak solar PV capacity installed on site." />
                  <Num label="Solar generation" value={site.solarAnnualMWh} onChange={v => us({ solarAnnualMWh: v })} unit="MWh/yr" min={0} tip="Annual solar generation. Used for self-consumption and curtailment calculations." />
                  <Num label="Wind capacity" value={site.windCapacityKw} onChange={v => us({ windCapacityKw: v })} unit="kW" min={0} tip="On-site wind turbine capacity (kW)." />
                  <Num label="Wind generation" value={site.windAnnualMWh} onChange={v => us({ windAnnualMWh: v })} unit="MWh/yr" min={0} tip="Annual wind generation on-site." />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ── Battery System ── */}
          <TabsContent value="battery" className="mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 bg-card border border-border rounded-2xl p-6">
              <Num label="Rated power" value={battery.ratedPowerMW} onChange={v => ub({ ratedPowerMW: v })} unit="MW" step={0.5} min={0.1} tip="Battery PCS / inverter rated AC power output (MW). This constrains FCR/reserve commitment and peak shaving capacity." />
              <Num label="Rated energy" value={battery.ratedEnergyMWh} onChange={v => ub({ ratedEnergyMWh: v })} unit="MWh" step={0.5} min={0.1} tip="Nameplate energy capacity (MWh). Duration = MWh ÷ MW." hint={`Duration: ${durationH.toFixed(2)}h`} />
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                <p className="text-xs text-muted-foreground mb-1">System summary</p>
                <p className="font-bold text-primary">{battery.ratedPowerMW} MW / {battery.ratedEnergyMWh} MWh</p>
                <p className="text-xs text-muted-foreground">{durationH.toFixed(2)}h duration · {(battery.ratedEnergyMWh * battery.usableDoDPct / 100).toFixed(1)} MWh usable</p>
              </div>
              <Num label="Usable DoD" value={battery.usableDoDPct} onChange={v => ub({ usableDoDPct: v })} unit="%" min={50} max={100} tip="Usable Depth of Discharge — what percentage of nameplate capacity is accessible. LFP typically 85–95%. Lower values protect longevity." />
              <Num label="Round-trip efficiency" value={battery.roundTripEfficiencyPct} onChange={v => ub({ roundTripEfficiencyPct: v })} unit="%" min={70} max={98} tip="AC-to-AC round-trip efficiency: energy out ÷ energy in × 100. LFP typically 85–92%. Losses affect arbitrage revenue directly." />
              <Num label="Availability" value={battery.availabilityPct} onChange={v => ub({ availabilityPct: v })} unit="%" min={70} max={100} tip="Annual availability accounting for planned maintenance, forced outages and grid curtailment. Typical grid-scale BESS: 95–98%." />
              <Num label="Calendar degradation" value={battery.calendarDegradationPctPerYear} onChange={v => ub({ calendarDegradationPctPerYear: v })} unit="%/yr" step={0.1} min={0} max={10} tip="Annual capacity fade from calendar ageing (not cycling). LFP: typically 2–3%/yr under Finnish ambient conditions. Applied compound annually." />
              <Num label="Maximum cycles/year" value={battery.maxCyclesPerYear} onChange={v => ub({ maxCyclesPerYear: v })} unit="cycles/yr" min={1} tip="Warranty or design maximum equivalent full cycles per year. 365 = 1 cycle/day. Used for cycling warning checks only." />
              <Num label="End-of-life capacity" value={battery.endOfLifeCapacityPct} onChange={v => ub({ endOfLifeCapacityPct: v })} unit="%" min={50} max={100} tip="Minimum retained usable capacity at end of project life / warranty, as % of initial. LFP: typically 70–80% at year 10–15. Sets the degradation floor." />
              <Num label="Project life" value={battery.projectLifeYears} onChange={v => ub({ projectLifeYears: v })} unit="years" min={1} max={30} tip="Battery warranty / expected operational life before replacement. LFP: typically 15 years. Revenue is modeled over project horizon (set in Financing)." />
              <div className="sm:col-span-2 border-t pt-4">
                <div className="flex items-center gap-3 mb-3">
                  <Switch checked={battery.augmentationEnabled} onCheckedChange={v => ub({ augmentationEnabled: v })} />
                  <span className="text-sm font-medium">Battery augmentation at mid-life</span>
                  <Tooltip>
                    <TooltipTrigger asChild><Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" /></TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">Augmentation adds replacement cells to restore capacity. Models a one-time capacity restoration at the specified year, with cost deducted from that year's cash flow.</TooltipContent>
                  </Tooltip>
                </div>
                {battery.augmentationEnabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <Num label="Augmentation year" value={battery.augmentationYear} onChange={v => ub({ augmentationYear: v })} unit="year" min={1} max={battery.projectLifeYears} />
                    <Num label="Augmentation cost" value={battery.augmentationCostEur} onChange={v => ub({ augmentationCostEur: v })} unit="€" step={50000} min={0} />
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ── Project Costs ── */}
          <TabsContent value="costs" className="mt-4">
            <div className="space-y-5">
              {/* CAPEX */}
              <div className="bg-card border border-border rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-lg">Capital Expenditure (CAPEX)</h3>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Itemized</span>
                    <Switch checked={capex.useAllInOverride} onCheckedChange={v => uc({ useAllInOverride: v })} />
                    <span className="font-medium">All-in override</span>
                  </div>
                </div>
                {capex.useAllInOverride ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Num
                      label={capex.capexScenarioRates ? "Total all-in CAPEX (Base scenario)" : "Total all-in CAPEX"}
                      value={capex.allInCapexEur}
                      onChange={v => uc({ allInCapexEur: v, capexScenarioRates: null })}
                      unit="€" step={50000} min={0}
                      tip="Total installed cost including battery, PCS, EPC, civil works, grid connection and all other costs. Editing this field overrides any archetype scenario rates and applies one CAPEX figure to all scenarios."
                      hint={`€${(capex.allInCapexEur / (battery.ratedEnergyMWh * 1000)).toFixed(0)}/kWh installed`}
                    />
                    {capex.capexScenarioRates ? (
                      <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 text-sm space-y-2">
                        <p className="font-medium text-primary text-xs">Scenario CAPEX rates active (archetype)</p>
                        <div className="space-y-1 text-xs">
                          {([
                            ["Conservative", capex.capexScenarioRates.conservative, result.scenarios[0].totalCapexEur],
                            ["Base Case",    capex.capexScenarioRates.base,         result.scenarios[1].totalCapexEur],
                            ["Upside",       capex.capexScenarioRates.upside,       result.scenarios[2].totalCapexEur],
                          ] as [string, number, number][]).map(([lbl, rate, capexVal]) => (
                            <div key={lbl} className="flex justify-between items-center">
                              <span className="text-muted-foreground">{lbl}</span>
                              <span className="font-medium">€{rate}/kWh → {eurFull(capexVal)}</span>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">Edit the CAPEX field above to override these rates for all scenarios.</p>
                      </div>
                    ) : (
                      <div className="bg-muted/40 rounded-xl p-3 text-sm space-y-1">
                        <p className="font-medium text-muted-foreground">Industry benchmarks (FI 2024–25)</p>
                        <p>1–10 MW: <span className="font-medium">€600–€900/kWh</span></p>
                        <p>10–50 MW: <span className="font-medium">€500–€750/kWh</span></p>
                        <p>50+ MW: <span className="font-medium">€400–€650/kWh</span></p>
                        <p className="text-xs text-muted-foreground mt-1">Indicative. Use itemized mode for detailed analysis.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {([
                        ["Battery cells / modules", "batteryEur"] as const,
                        ["PCS / inverter", "pcsEur"] as const,
                        ["EPC / installation", "epcEur"] as const,
                        ["BOS / enclosure", "bosEur"] as const,
                        ["Grid connection", "gridConnectionEur"] as const,
                        ["Engineering & design", "engineeringEur"] as const,
                        ["Fire protection", "fireProtectionEur"] as const,
                        ["Other CAPEX", "otherCapexEur"] as const,
                      ] as [string, keyof CapexInputs][]).map(([lbl, key]) => (
                        <Num key={key} label={lbl} value={capex[key] as number} onChange={v => uc({ [key]: v } as Partial<CapexInputs>)} unit="€" step={10000} min={0} />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t pt-4">
                      <Num label="Contingency" value={capex.contingencyPct} onChange={v => uc({ contingencyPct: v })} unit="%" step={0.5} min={0} max={30} tip="Applied to the sum of itemized costs. Typical: 3–10%." />
                      <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                        <p className="text-xs text-muted-foreground mb-1">Total CAPEX (with contingency)</p>
                        <p className="text-xl font-bold text-primary">{eurFull(totalCapex)}</p>
                        <p className="text-xs text-muted-foreground">{`€${(totalCapex / (battery.ratedEnergyMWh * 1000)).toFixed(0)}/kWh`}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* OPEX */}
              <div className="bg-card border border-border rounded-2xl p-6">
                <h3 className="font-semibold text-lg mb-1">Operating Expenditure (OPEX)</h3>
                <p className="text-xs text-muted-foreground mb-4">
                  OPEX rates are applied engine-side per scenario using research-backed benchmarks.
                  Each scenario carries distinct assumptions — Conservative reflects a higher cost burden,
                  Base a mid-market benchmark, Upside an efficient-operator assumption.
                </p>
                {/* Scenario OPEX rates table — read-only display */}
                <div className="overflow-x-auto mb-5">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b text-muted-foreground text-xs">
                        <th className="text-left pb-2 pr-4 font-medium">Component</th>
                        <th className="text-right pb-2 px-3 font-medium text-amber-700">Conservative</th>
                        <th className="text-right pb-2 px-3 font-medium text-primary">Base Case</th>
                        <th className="text-right pb-2 pl-3 font-medium text-green-700">Upside</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["Fixed O&M (% CAPEX/yr)",    "1.25%", "0.75%", "0.50%"],
                        ["Insurance (% CAPEX/yr)",     "0.50%", "0.35%", "0.30%"],
                        ["EMS / Software (% CAPEX/yr)","0.25%", "0.17%", "0.10%"],
                        ["Variable O&M (€/MWh)",       "€1.50", "€1.00", "€0.50"],
                      ].map(([component, cons, base, upside]) => (
                        <tr key={component} className="border-b last:border-0">
                          <td className="py-1.5 pr-4 text-foreground">{component}</td>
                          <td className="py-1.5 px-3 text-right font-mono text-amber-700">{cons}</td>
                          <td className="py-1.5 px-3 text-right font-mono text-primary">{base}</td>
                          <td className="py-1.5 pl-3 text-right font-mono text-green-700">{upside}</td>
                        </tr>
                      ))}
                      {result && (
                        <tr className="bg-muted/30">
                          <td className="py-1.5 pr-4 text-xs text-muted-foreground italic">OPEX total Y1 at {(battery.ratedEnergyMWh * 1000).toFixed(0)} kWh / {eurFull(totalCapex)} CAPEX</td>
                          <td className="py-1.5 px-3 text-right text-xs font-mono text-amber-700">{eurFull(result.scenarios[0].annualOpexEurY1)}</td>
                          <td className="py-1.5 px-3 text-right text-xs font-mono text-primary">{eurFull(result.scenarios[1].annualOpexEurY1)}</td>
                          <td className="py-1.5 pl-3 text-right text-xs font-mono text-green-700">{eurFull(result.scenarios[2].annualOpexEurY1)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-muted-foreground mb-5 border-l-2 border-muted pl-3">
                  <strong>VPP / aggregator fees</strong> (where applicable) are modeled as revenue
                  deductions under Revenue → Reserve Services — they are separate from the OPEX
                  rates above and are not double-counted here.{" "}
                  <strong>Battery augmentation</strong> costs (if enabled) are tracked separately
                  at the specified augmentation year.
                </p>
                {/* Terminal adjustments — project-specific, remain user-editable */}
                <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">Terminal Adjustments (project-specific)</h4>
                <div className="grid grid-cols-2 gap-5">
                  <Num label="Decommissioning cost" value={opex.decommissioningEur} onChange={v => uo({ decommissioningEur: v })} unit="€" step={10000} min={0} tip="Expected cost of decommissioning at end of project life (dismantling, disposal, site restoration). Deducted from final year cash flow." />
                  <Num label="Residual / salvage value" value={opex.residualValueEur} onChange={v => uo({ residualValueEur: v })} unit="€" step={10000} min={0} tip="Expected salvage value or secondary market value of battery cells/equipment at end of project. Added to final year cash flow." />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ── Financing ── */}
          <TabsContent value="financing" className="mt-4">
            <div className="bg-card border border-border rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <Num label="Equity share" value={financing.equityPct} onChange={v => uf({ equityPct: Math.min(100, v) })} unit="%" min={0} max={100} tip="Percentage of CAPEX financed from equity. Debt = 100% − equity. For screening purposes, NPV and IRR are calculated on an unlevered (total project) basis using the WACC as the discount rate." hint={`Debt: ${(100 - financing.equityPct).toFixed(0)}% (€${(totalCapex * (100 - financing.equityPct) / 100 / 1e6).toFixed(2)}M)`} />
              <Num label="Debt interest rate" value={financing.interestRatePct} onChange={v => uf({ interestRatePct: v })} unit="%" step={0.1} min={0} tip="Senior debt interest rate per annum. Used in WACC calculation and for reference in debt service estimation." />
              <Num label="Debt term" value={financing.debtTermYears} onChange={v => uf({ debtTermYears: v })} unit="years" min={1} tip="Debt repayment period in years. For reference only in this screening model." />
              <Num label="Discount rate (WACC)" value={financing.discountRatePct} onChange={v => uf({ discountRatePct: v })} unit="%" step={0.1} min={0} tip="Weighted Average Cost of Capital — the rate used to discount future cash flows to present value. NPV = positive when project IRR > WACC. Typical BESS project WACC: 7–12% depending on capital structure and market." />
              <Num label="Corporate tax rate" value={financing.corporateTaxRatePct} onChange={v => uf({ corporateTaxRatePct: v })} unit="%" min={0} max={60} tip="Corporate income tax rate (%). Finnish corporate tax: 20%. Set to 0 if tax effects are handled outside this model or for pre-tax analysis. Note: this screening model does not compute tax shields on depreciation — use full financial model for post-tax IRR." />
              <Num label="Project horizon" value={financing.projectHorizonYears} onChange={v => uf({ projectHorizonYears: v })} unit="years" min={1} max={30} tip="Number of years over which to model cash flows. Should typically equal battery project life. If longer, battery may need augmentation or replacement." />
            </div>
          </TabsContent>

          {/* ── Revenue Stack ── */}
          <TabsContent value="revenue" className="mt-4 space-y-5">
            {/* BTM / energy services */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <h3 className="font-semibold text-lg">Behind-the-Meter & Energy Services</h3>
              {/* Arbitrage */}
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Switch checked={revenue.arbitrageEnabled} onCheckedChange={v => ur({ arbitrageEnabled: v })} />
                  <span className="font-medium text-sm">Spot Price Arbitrage</span>
                  <Badge variant="outline" className="text-xs text-amber-700 border-amber-200">Market-facing</Badge>
                </div>
                {revenue.arbitrageEnabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <Num label="Peak–offpeak spread" value={revenue.arbitrageDiffEur_kWh} onChange={v => ur({ arbitrageDiffEur_kWh: v })} unit="€/kWh" step={0.001} min={0} tip="Expected buy–sell price differential per kWh. Finnish Nord Pool FI area 2024 average peak-offpeak spread: ~€0.025–€0.055/kWh. This is a market assumption subject to scenario variation." />
                    <Num label="Cycles per year" value={revenue.arbitrageCyclesPerYear} onChange={v => ur({ arbitrageCyclesPerYear: v })} unit="cycles/yr" min={0} tip="Expected number of full charge-discharge cycles per year dedicated to arbitrage. Consider FCR-N SOC constraint if FCR-N is also enabled." />
                  </div>
                )}
              </div>

              {/* Peak reduction */}
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Switch checked={revenue.peakReductionEnabled} onCheckedChange={v => ur({ peakReductionEnabled: v })} />
                  <span className="font-medium text-sm">Peak Demand / Capacity Charge Reduction</span>
                  <Badge variant="outline" className="text-xs text-green-700 border-green-200">Deterministic</Badge>
                </div>
                {revenue.peakReductionEnabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <Num label="Reducible peak demand" value={revenue.reduciblePeakKw} onChange={v => ur({ reduciblePeakKw: v })} unit="kW" min={0} max={site.peakDemandKw} tip="How much of site peak demand the battery can reliably reduce. Cannot exceed battery rated power or site peak demand. Conservative estimate recommended." hint={`Battery power: ${(battery.ratedPowerMW * 1000).toFixed(0)} kW`} />
                    <Num label="Demand charge rate" value={revenue.demandChargeEur_kW_month} onChange={v => ur({ demandChargeEur_kW_month: v })} unit="€/kW/month" step={0.1} min={0} tip="Your actual DSO demand charge (tehomaksu). Enter from your electricity contract. Finnish industrial: typically €5–€15/kW/month. This is deterministic — not varied by scenario." hint={`Annual saving: ${eurFull(revenue.reduciblePeakKw * revenue.demandChargeEur_kW_month * 12)}/yr`} />
                  </div>
                )}
              </div>

              {/* Grid capacity economics — one-time capital offset */}
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="font-medium text-sm">Grid Capacity Economics</span>
                  <Badge variant="outline" className="text-xs text-blue-700 border-blue-200">Capital Offset</Badge>
                </div>
                <div className="space-y-1">
                  <FieldTip label="Treatment" tip="How the battery's grid-connection capacity benefit enters project economics. All treatments create a one-time CAPEX offset at Year 0 — they do not appear as recurring annual revenue. Simple payback is calculated on the net economic investment (CAPEX − benefit)." />
                  <Select
                    value={revenue.gridCapacityTreatment}
                    onValueChange={v => ur({ gridCapacityTreatment: v as GridCapacityTreatment })}
                  >
                    <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None — no grid capacity benefit</SelectItem>
                      <SelectItem value="avoided_permanently">Permanently avoided — full upgrade cost saved</SelectItem>
                      <SelectItem value="deferred_n_years">Deferred N years — PV of future spend at WACC</SelectItem>
                      <SelectItem value="scope_reduced">Scope reduced — original minus reduced scope cost</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {revenue.gridCapacityTreatment !== "none" && (
                  <div className="grid grid-cols-2 gap-4">
                    <Num
                      label="Grid upgrade cost (original)"
                      value={revenue.deferredUpgradeCostEur}
                      onChange={v => ur({ deferredUpgradeCostEur: v })}
                      unit="€" step={50_000} min={0}
                      tip="Total cost of the grid capacity upgrade from your DSO quote. Used as the basis for all treatment types."
                    />
                    {revenue.gridCapacityTreatment === "deferred_n_years" && (
                      <Num
                        label="Deferral period"
                        value={revenue.deferralYears}
                        onChange={v => ur({ deferralYears: v })}
                        unit="years" min={1}
                        tip="Number of years the upgrade can be deferred. Capital benefit = cost × (1 − 1/(1+WACC)^N) — the PV of spending that money in N years instead of today."
                        hint={`Benefit: ${eurFull(Math.round(revenue.deferredUpgradeCostEur * (1 - 1 / Math.pow(1 + financing.discountRatePct / 100, Math.max(1, revenue.deferralYears)))))}`}
                      />
                    )}
                    {revenue.gridCapacityTreatment === "scope_reduced" && (
                      <Num
                        label="Reduced scope cost"
                        value={revenue.reducedUpgradeCostEur}
                        onChange={v => ur({ reducedUpgradeCostEur: v })}
                        unit="€" step={50_000} min={0}
                        tip="Cost of the reduced-scope upgrade the site still needs with the battery. Benefit = original cost − reduced scope cost."
                        hint={`Benefit: ${eurFull(Math.max(0, revenue.deferredUpgradeCostEur - revenue.reducedUpgradeCostEur))}`}
                      />
                    )}
                  </div>
                )}
                {revenue.gridCapacityTreatment !== "none" && (() => {
                  const benefit = computeGridCapitalBenefit(revenue, financing.discountRatePct);
                  return (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800 space-y-1">
                      <p className="font-semibold">One-time capital benefit: {eurFull(benefit)}</p>
                      <p>
                        {revenue.gridCapacityTreatment === "avoided_permanently" && "Full upgrade cost avoided permanently — recognised as a CAPEX offset at Year 0."}
                        {revenue.gridCapacityTreatment === "deferred_n_years" && `Deferring ${eurFull(revenue.deferredUpgradeCostEur)} by ${revenue.deferralYears} yr at ${financing.discountRatePct}% WACC saves ${eurFull(benefit)} in present value. Recognised as a CAPEX offset at Year 0.`}
                        {revenue.gridCapacityTreatment === "scope_reduced" && `Scope reduction saves ${eurFull(benefit)} (original ${eurFull(revenue.deferredUpgradeCostEur)} − reduced ${eurFull(revenue.reducedUpgradeCostEur)}). Recognised as a CAPEX offset at Year 0.`}
                      </p>
                      <p className="text-blue-700">Simple payback is calculated on the net economic investment (CAPEX − grid benefit), not gross CAPEX.</p>
                    </div>
                  );
                })()}
              </div>

              {/* Self-consumption */}
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Switch checked={revenue.selfConsumptionEnabled} onCheckedChange={v => ur({ selfConsumptionEnabled: v })} />
                  <span className="font-medium text-sm">Solar / Wind Self-Consumption Improvement</span>
                  <Badge variant="outline" className="text-xs text-green-700 border-green-200">Deterministic</Badge>
                </div>
                {revenue.selfConsumptionEnabled && (
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    <Num label="Self-consumption improvement" value={revenue.selfConsumptionImprovementPct} onChange={v => ur({ selfConsumptionImprovementPct: v })} unit="%" min={0} max={100} tip="Additional percentage of on-site renewable generation that can be self-consumed with battery (vs. without battery). Set from energy simulation or engineering estimate." />
                    <Num label="Grid purchase price" value={revenue.gridPurchasePriceEur_kWh} onChange={v => ur({ gridPurchasePriceEur_kWh: v })} unit="€/kWh" step={0.001} min={0} tip="All-in price of grid electricity you avoid by self-consuming." />
                    <Num label="Export rate" value={revenue.exportRateEur_kWh} onChange={v => ur({ exportRateEur_kWh: v })} unit="€/kWh" step={0.001} min={0} tip="Rate received for exporting surplus generation to grid. Saving = purchase price − export rate." />
                  </div>
                )}
              </div>

              {/* Curtailment */}
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Switch checked={revenue.curtailmentEnabled} onCheckedChange={v => ur({ curtailmentEnabled: v })} />
                  <span className="font-medium text-sm">Renewable Curtailment Reduction</span>
                  <Badge variant="outline" className="text-xs text-amber-700 border-amber-200">Market-facing</Badge>
                </div>
                {revenue.curtailmentEnabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <Num label="Curtailment recoverable" value={revenue.curtailmentMWhPerYear} onChange={v => ur({ curtailmentMWhPerYear: v })} unit="MWh/yr" min={0} tip="Annual renewable generation currently curtailed that can be captured with battery storage. Requires grid study or curtailment data." />
                    <Num label="Curtailment value" value={revenue.curtailmentValueEur_MWh} onChange={v => ur({ curtailmentValueEur_MWh: v })} unit="€/MWh" step={1} min={0} tip="Value of each MWh of curtailment avoided (e.g. generation subsidy foregone, PPA shortfall, or market price avoided)." />
                  </div>
                )}
              </div>

              {/* EV charging optimisation */}
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Switch checked={revenue.evChargingEnabled} onCheckedChange={v => ur({ evChargingEnabled: v })} />
                  <span className="font-medium text-sm">EV Charging Optimisation</span>
                  <Badge variant="outline" className="text-xs text-amber-700 border-amber-200">Market-facing (shift) + Deterministic (buffer)</Badge>
                </div>
                {revenue.evChargingEnabled && (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <Num label="Charger capacity" value={revenue.evChargerCapacityKw} onChange={v => ur({ evChargerCapacityKw: v })} unit="kW" min={0} tip="Total installed EV charger capacity on site (sum of charger nameplate kW)." />
                      <Num label="Annual charging energy" value={revenue.evAnnualChargingMWh} onChange={v => ur({ evAnnualChargingMWh: v })} unit="MWh/yr" min={0} tip="Total annual energy delivered to EVs. From charger management system data or estimate." />
                      <Num label="Shiftable share" value={revenue.evShiftableSharePct} onChange={v => ur({ evShiftableSharePct: v })} unit="%" min={0} max={100} tip="Share of charging energy that can be time-shifted to cheap hours via the battery (depot/overnight charging is highly shiftable; public fast charging is not)." />
                      <Num label="Peak buffer" value={revenue.evPeakBufferKw} onChange={v => ur({ evPeakBufferKw: v })} unit="kW" min={0} max={revenue.evChargerCapacityKw} tip="Charger peak kW the battery buffers away from the grid connection, valued at your demand charge. Shares the battery's power budget with peak shaving and reserves — the engine derates automatically if oversubscribed." hint={`Battery power: ${(battery.ratedPowerMW * 1000).toFixed(0)} kW`} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Shifted energy is valued at the arbitrage spread net of round-trip losses and shares the annual cycle budget;
                      buffered kW is valued at the demand charge and shares the power budget. No double counting with peak shaving or arbitrage.
                    </p>
                  </>
                )}
              </div>

              {/* Resilience (customer-declared) */}
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Switch checked={revenue.resilienceEnabled} onCheckedChange={v => ur({ resilienceEnabled: v })} />
                  <span className="font-medium text-sm">Resilience / Backup Value (optional)</span>
                  <Badge variant="outline" className="text-xs text-blue-700 border-blue-200">Customer-declared</Badge>
                </div>
                {revenue.resilienceEnabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <Num label="Declared annual value" value={revenue.resilienceValueEur_year} onChange={v => ur({ resilienceValueEur_year: v })} unit="€/yr" step={1000} min={0} tip="YOUR estimate of the annual value of outage protection (avoided downtime cost × expected outage hours). The engine never invents this figure — it is passed through exactly as you declare it and is excluded from market-scenario variation." />
                    <p className="text-xs text-muted-foreground self-end pb-1">
                      Only enter a value you can defend from your own downtime cost data. Left at zero, resilience contributes nothing to the business case.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Reserve markets */}
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="font-semibold text-lg">Reserve Market Services</h3>
                <Badge variant="outline" className="text-xs text-amber-700 border-amber-200">Market-facing — scenario-varied</Badge>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                All reserve assumptions are user-entered. Reference prices shown are from Fingrid yearly-market results (historical).
                Capacity prices are EUR/MW,h of committed capacity — revenue = eligible MW × price × hours × (1−aggregator share).
                Total committed MW must not exceed battery rated power ({battery.ratedPowerMW} MW).
                <button onClick={() => setShowRef(v => !v)} className="ml-2 text-primary underline text-xs">
                  {showRef ? "Hide" : "View"} Fingrid reference prices →
                </button>
              </p>
              {/* Reserve total committed indicator */}
              {result.totalCommittedReserveMW > 0 && (
                <div className={`mb-3 flex items-center gap-2 text-xs px-3 py-2 rounded-lg ${result.totalCommittedReserveMW > battery.ratedPowerMW ? "bg-red-50 border border-red-200 text-red-700" : "bg-blue-50 border border-blue-200 text-blue-700"}`}>
                  {result.totalCommittedReserveMW > battery.ratedPowerMW ? <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" /> : <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />}
                  Total committed: {result.totalCommittedReserveMW.toFixed(1)} MW of {battery.ratedPowerMW} MW rated power
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-muted-foreground border-b">
                      <th className="text-left pb-2 pr-3 font-medium">Product</th>
                      <th className="text-center pb-2 px-2 font-medium">Enable</th>
                      <th className="text-right pb-2 px-2 font-medium">MW</th>
                      <th className="text-right pb-2 px-2 font-medium">Eligible %</th>
                      <th className="text-right pb-2 px-2 font-medium">€/MW,h</th>
                      <th className="text-right pb-2 px-2 font-medium">Hours/yr</th>
                      <th className="text-right pb-2 px-2 font-medium">Agg. %</th>
                      <th className="text-right pb-2 pl-2 font-medium">Annual Rev.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {revenue.reserveServices.map((svc, i) => (
                      <tr key={svc.product} className={`border-b last:border-0 ${svc.enabled ? "" : "opacity-50"}`}>
                        <td className="py-2 pr-3">
                          <p className="font-medium text-xs leading-tight">{svc.product}</p>
                          <p className="text-xs text-muted-foreground leading-tight">{SVC_DESC[svc.product]}</p>
                        </td>
                        <td className="py-2 px-2 text-center">
                          <Switch checked={svc.enabled} onCheckedChange={v => usvc(i, { enabled: v })} />
                        </td>
                        <td className="py-2 px-2">
                          <Input type="number" value={svc.committedMW} min={0} step={0.1} disabled={!svc.enabled}
                            onChange={e => usvc(i, { committedMW: +e.target.value })} className="w-20 text-right text-xs h-8" />
                        </td>
                        <td className="py-2 px-2">
                          <Input type="number" value={svc.eligibleCapacityPct} min={0} max={100} step={1} disabled={!svc.enabled}
                            onChange={e => usvc(i, { eligibleCapacityPct: +e.target.value })} className="w-16 text-right text-xs h-8" />
                        </td>
                        <td className="py-2 px-2">
                          <Input type="number" value={svc.capacityPriceEur_MW_h} min={0} step={0.1} disabled={!svc.enabled}
                            onChange={e => usvc(i, { capacityPriceEur_MW_h: +e.target.value })} className="w-20 text-right text-xs h-8" />
                        </td>
                        <td className="py-2 px-2">
                          <Input type="number" value={svc.eligibleHoursPerYear} min={0} max={8760} step={100} disabled={!svc.enabled}
                            onChange={e => usvc(i, { eligibleHoursPerYear: +e.target.value })} className="w-20 text-right text-xs h-8" />
                        </td>
                        <td className="py-2 px-2">
                          <Input type="number" value={svc.aggregatorSharePct} min={0} max={100} step={1} disabled={!svc.enabled}
                            onChange={e => usvc(i, { aggregatorSharePct: +e.target.value })} className="w-16 text-right text-xs h-8" />
                        </td>
                        <td className="py-2 pl-2 text-right">
                          <span className={`text-xs font-semibold ${svc.enabled && svcRevenues[i] > 0 ? "text-primary" : "text-muted-foreground"}`}>
                            {svc.enabled ? eur(svcRevenues[i]) : "—"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* FCR-N 2026 market-structure warning — shown when FCR-N is enabled */}
              {revenue.reserveServices.some(s => s.product === "FCR-N" && s.enabled) && (
                <div className="mt-3 flex items-start gap-2.5 bg-amber-50 border border-amber-300 dark:bg-amber-950/30 dark:border-amber-700 rounded-lg px-4 py-3">
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-0.5">
                      FCR-N 2026 market-structure change
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                      Fingrid conducted <strong>no yearly-market tender for FCR-N in 2026</strong>. FCR-N capacity is
                      currently procured via the hourly market and through imports — not via the annual capacity
                      auction used in prior years. Historical annual-market prices (2025 and earlier) should{" "}
                      <strong>not</strong> be assumed as guaranteed forward revenue without first confirming current
                      Fingrid procurement volumes and clearing prices.{" "}
                      <a
                        href="https://www.fingrid.fi/en/electricity-market/grid-services/frequency-containment-reserves/"
                        target="_blank" rel="noopener noreferrer"
                        className="underline hover:text-amber-900 dark:hover:text-amber-200"
                      >
                        Fingrid FCR documentation →
                      </a>
                    </p>
                  </div>
                </div>
              )}

              {/* Activation energy for enabled services */}
              {revenue.reserveServices.filter(s => s.enabled).length > 0 && (
                <div className="mt-4 border-t pt-4">
                  <p className="text-xs font-medium text-muted-foreground mb-3">Activation Energy (optional, for enabled services)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {revenue.reserveServices.map((svc, i) => !svc.enabled ? null : (
                      <div key={svc.product} className="border border-border rounded-lg p-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <Switch checked={svc.activationEnergyEnabled} onCheckedChange={v => usvc(i, { activationEnergyEnabled: v })} />
                          <span className="text-xs font-medium">{svc.product} activation</span>
                        </div>
                        {svc.activationEnergyEnabled && (
                          <div className="grid grid-cols-2 gap-2">
                            <Num label="MWh/yr" value={svc.activationEnergyMWhPerYear} onChange={v => usvc(i, { activationEnergyMWhPerYear: v })} unit="MWh" step={10} min={0} tip="Expected annual activation energy for this reserve product." />
                            <Num label="€/MWh" value={svc.activationEnergyRevenueEur_MWh} onChange={v => usvc(i, { activationEnergyRevenueEur_MWh: v })} unit="€/MWh" step={1} min={0} tip="Revenue per MWh of activation energy dispatched." />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* ── Advanced / Engineering Review Required ───────────────────────── */}
        {result.requiresAdvancedEngineering && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-amber-700" />
              <h2 className="font-bold text-lg text-amber-800">Advanced / Engineering Review Required</h2>
              <Badge variant="outline" className="border-amber-400 text-amber-800 text-xs font-medium">Data Centre</Badge>
            </div>
            <p className="text-sm text-amber-800 mb-3">{result.advancedEngineeringNote}</p>
            <ul className="text-xs text-amber-700 space-y-1">
              {[
                "Ring-fenced power/energy values are derived from user-declared inputs — not a validated site engineering study.",
                "UPS topology interactions (2N / N+1 / N) and generator tie-in auto-transfer logic must be confirmed by a critical-facilities engineer.",
                "Financial results on this page are Indicative Opportunity screens only — regardless of interval data quality.",
                "Do not make procurement or investment decisions on the basis of these results without specialist engineering review.",
              ].map((w, i) => (
                <li key={i} className="flex gap-1.5"><span className="flex-shrink-0">→</span><span>{w}</span></li>
              ))}
            </ul>
          </div>
        )}

        {/* ── Confidence Level ─────────────────────────────────────────────── */}
        <div className={`border rounded-2xl p-5 ${result.confidence.level === "investment_grade" ? "bg-green-50 border-green-200" : result.confidence.level === "detailed" ? "bg-blue-50 border-blue-200" : "bg-amber-50 border-amber-200"}`}>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Shield className={`w-5 h-5 ${result.confidence.level === "investment_grade" ? "text-green-700" : result.confidence.level === "detailed" ? "text-blue-700" : "text-amber-700"}`} />
            <h2 className="font-bold text-lg">Result Confidence: {result.confidence.label}</h2>
            <Badge variant="outline" className="text-xs font-mono">{result.assumptionsVersion}</Badge>
          </div>
          {result.confidence.notes.map((n, i) => (
            <p key={i} className="text-sm text-foreground/80 mb-1">{n}</p>
          ))}
          {result.confidence.missingForNextLevel.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-semibold text-foreground/70 mb-1">
                To reach {result.confidence.level === "indicative" ? "Site-Specific Assessment / Procurement-Grade Assessment" : "Procurement-Grade Assessment"}, provide:
              </p>
              <ul className="space-y-1">
                {result.confidence.missingForNextLevel.map((m, i) => (
                  <li key={i} className="text-xs text-foreground/70 flex gap-1.5"><span className="flex-shrink-0">→</span><span>{m}</span></li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* ── Funnel tier upsell ───────────────────────────────────────────── */}
        {result.confidence.level === "indicative" && (
          <div className="border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 rounded-2xl p-5">
            <div className="flex items-start gap-3">
              <ChevronRight className="w-5 h-5 text-amber-700 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-amber-900 dark:text-amber-200 mb-1">Unlock Site-Specific Assessment</p>
                <p className="text-sm text-amber-800 dark:text-amber-300 mb-3">
                  These results use archetype defaults. Upload 12 months of real metered interval data and confirm your tariff details to run the model on your actual site profile — typically improving accuracy from ±30–50% to ±15–20%.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="border-amber-700 text-amber-800 hover:bg-amber-100 dark:text-amber-300 dark:border-amber-600"
                    onClick={() => document.getElementById("interval-upload")?.scrollIntoView({ behavior: "smooth" })}>
                    Upload Interval Data ↓
                  </Button>
                  <Button size="sm" variant="ghost" asChild className="text-amber-700 dark:text-amber-300 hover:bg-amber-100/50">
                    <Link href={`${BASE}/feasibility/report`}>See what a Professional Report adds →</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
        {result.confidence.level === "detailed" && (
          <div className="border border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800 rounded-2xl p-5">
            <div className="flex items-start gap-3">
              <ChevronRight className="w-5 h-5 text-blue-700 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-blue-900 dark:text-blue-200 mb-1">Ready for a Professional Feasibility Report?</p>
                <p className="text-sm text-blue-800 dark:text-blue-300 mb-3">
                  Your site-specific data is loaded. Commission a Professional Report to document the full analysis — measured load profile, Conservative/Base/Upside revenue stack, NPV/IRR/payback, data-quality score, and procurement specification — in a format suitable for internal investment review.
                </p>
                <Button size="sm" asChild>
                  <Link href={`${BASE}/feasibility/report`}>See Professional Report →</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
        {result.confidence.level === "investment_grade" && (
          <div className="border border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800 rounded-2xl p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-700 dark:text-green-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-green-900 dark:text-green-200 mb-1">Procurement-Grade — Ready for Competitive Tendering?</p>
                <p className="text-sm text-green-800 dark:text-green-300 mb-3">
                  Your analysis is based on validated site data. Submit your project for competitive sealed procurement, or document the analysis in a Professional Report first.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" asChild>
                    <Link href={`${BASE}/feasibility/report`}>Professional Report →</Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`${BASE}/quote-request?type=commercial`}>Start Procurement →</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Key Metrics Bar ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <MetricCard label="Total CAPEX" value={indicative ? eurApprox(totalCapex) : eur(totalCapex)} sub={indicative ? "screening estimate" : `€${(totalCapex / (battery.ratedEnergyMWh * 1000)).toFixed(0)}/kWh`} color="text-foreground" />
          <MetricCard label="Year-1 Net (Base)" value={indicative ? eurApprox(base.annualNetBenefitEurY1) : eur(base.annualNetBenefitEurY1)} sub={indicative ? "screening estimate" : "revenue − opex"} color={base.annualNetBenefitEurY1 >= 0 ? "text-green-700" : "text-red-600"} />
          <MetricCard label="NPV (Base)" value={indicative ? eurApprox(base.npvEur) : eur(base.npvEur)} sub={indicative ? "screening estimate" : `at ${financing.discountRatePct}% WACC`} color={base.npvEur >= 0 ? "text-green-700" : "text-red-600"} />
          <MetricCard label="Project IRR" value={base.irrPct !== null ? (indicative ? pctApprox(base.irrPct) : pct(base.irrPct)) : "—"} sub={indicative ? "screening estimate" : base.irrPct !== null ? (base.irrPct >= financing.discountRatePct ? `+${(base.irrPct - financing.discountRatePct).toFixed(1)}pp vs WACC` : `−${(financing.discountRatePct - (base.irrPct ?? 0)).toFixed(1)}pp vs WACC`) : "Not computable"} color={base.irrPct !== null && base.irrPct >= financing.discountRatePct ? "text-green-700" : "text-red-600"} />
          <MetricCard label="Simple Payback" value={base.simplePaybackYears !== null ? (indicative ? yearsApprox(base.simplePaybackYears) : `${base.simplePaybackYears.toFixed(1)} yr`) : ">horizon"} sub={indicative ? "screening estimate" : result.gridCapitalBenefitEur > 0 ? "on net investment" : "Base case"} color="text-foreground" />
          <MetricCard label="Disc. Payback" value={base.discountedPaybackYears !== null ? (indicative ? yearsApprox(base.discountedPaybackYears) : `${base.discountedPaybackYears} yr`) : ">horizon"} sub={indicative ? "screening estimate" : `at ${financing.discountRatePct}% WACC`} color="text-foreground" />
        </div>

        {/* ── Scenario Comparison ──────────────────────────────────────────── */}
        <div>
          <h2 className="font-bold text-xl mb-3 flex items-center gap-2"><BarChart2 className="w-5 h-5 text-primary" />Scenario Comparison</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {result.scenarios.map(s => <ScenCard key={s.label} s={s} wacc={financing.discountRatePct} indicative={indicative} />)}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Conservative/Upside scenarios vary market-facing assumptions (arbitrage spread, reserve prices/hours, curtailment).
            Deterministic savings (demand reduction, self-consumption) are unchanged across scenarios.
            {capex.capexScenarioRates
              ? " CAPEX varies by scenario (Conservative/Base/Upside EUR/kWh rates — EV hub archetype)."
              : " Project costs are identical across all three scenarios."}
            {" "}Grid capacity benefit is a one-time capital offset at Year 0 — not recurring revenue — and is the same across all scenarios.
          </p>
        </div>

        {/* ── Revenue Breakdown ────────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-1 flex items-center gap-2"><DollarSign className="w-5 h-5 text-primary" />Revenue Breakdown — Year 1 (Base Case)</h2>
          <p className="text-xs text-muted-foreground mb-4">
            <span className="inline-block w-3 h-2.5 rounded-sm bg-blue-600 mr-1" />Market-facing (scenario-varied) &nbsp;
            <span className="inline-block w-3 h-2.5 rounded-sm bg-green-600 mr-1" />Deterministic (not varied) &nbsp;
            <span className="inline-block w-3 h-2.5 rounded-sm bg-violet-600 mr-1" />Reserve markets (market-facing)
          </p>
          <RevChart rev={base.revenueY1} />
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-xs text-muted-foreground border-b"><th className="text-left pb-1">Revenue stream</th><th className="text-right pb-1">Annual Y1</th><th className="text-right pb-1">% of total</th><th className="text-right pb-1">Type</th></tr></thead>
              <tbody>
                {[
                  ["Spot Arbitrage", base.revenueY1.arbitrageEur, "Market"],
                  ["Demand Charge Reduction", base.revenueY1.peakReductionEur, "Deterministic"],
                  // Grid capacity benefit is a one-time CAPEX offset — not annual revenue. See Capital Economics below.
                  ["Self-Consumption", base.revenueY1.selfConsumptionEur, "Deterministic"],
                  ["Curtailment Reduction", base.revenueY1.curtailmentEur, "Market"],
                  ["EV Charging — Energy Shifting", base.revenueY1.evShiftEur, "Market"],
                  ["EV Charging — Peak Buffering", base.revenueY1.evBufferEur, "Deterministic"],
                  ["Resilience (customer-declared)", base.revenueY1.resilienceEur, "Deterministic"],
                  ...Object.entries(base.revenueY1.reserveByProduct).map(([k, v]) => [k, v, "Reserve"]),
                ].filter(([, v]) => (v as number) > 0).map(([label, value, type]) => (
                  <tr key={label as string} className="border-b last:border-0">
                    <td className="py-1.5 pr-4">{label as string}</td>
                    <td className="py-1.5 text-right font-medium">{eurFull(value as number)}</td>
                    <td className="py-1.5 text-right text-muted-foreground">{base.revenueY1.totalEur > 0 ? pct((value as number) / base.revenueY1.totalEur * 100) : "—"}</td>
                    <td className="py-1.5 text-right"><Badge variant="outline" className={`text-xs ${(type as string) === "Market" ? "border-blue-200 text-blue-700" : (type as string) === "Reserve" ? "border-violet-200 text-violet-700" : "border-green-200 text-green-700"}`}>{type as string}</Badge></td>
                  </tr>
                ))}
                <tr className="font-semibold border-t-2">
                  <td className="pt-2">Total Annual Revenue Y1</td>
                  <td className="pt-2 text-right text-primary">{eurFull(base.revenueY1.totalEur)}</td>
                  <td></td><td></td>
                </tr>
                <tr className="text-muted-foreground">
                  <td className="py-1">Annual OPEX Y1</td>
                  <td className="py-1 text-right">−{eurFull(base.annualOpexEurY1)}</td>
                  <td></td><td></td>
                </tr>
                <tr className="font-bold text-base border-t">
                  <td className="pt-2">Annual Net Benefit Y1</td>
                  <td className={`pt-2 text-right ${base.annualNetBenefitEurY1 >= 0 ? "text-green-700" : "text-red-600"}`}>{eurFull(base.annualNetBenefitEurY1)}</td>
                  <td></td><td></td>
                </tr>
                {result.gridCapitalBenefitEur > 0 && (
                  <>
                    <tr>
                      <td colSpan={4} className="pt-3 pb-1 text-xs font-semibold text-blue-800 border-t-2">Capital Economics — Year 0 Offset</td>
                    </tr>
                    <tr>
                      <td className="py-1">
                        Grid Capital Benefit
                        <span className="ml-1.5 text-xs text-muted-foreground">
                          ({result.gridCapacityTreatment === "avoided_permanently" ? "permanently avoided" : result.gridCapacityTreatment === "deferred_n_years" ? `deferred ${revenue.deferralYears} yr` : "scope reduced"})
                        </span>
                      </td>
                      <td className="py-1 text-right font-medium text-blue-700">+{eurFull(result.gridCapitalBenefitEur)}</td>
                      <td colSpan={2} className="py-1 text-right text-xs text-muted-foreground">CAPEX offset</td>
                    </tr>
                    <tr className="font-semibold border-t">
                      <td className="pt-1.5">Net Economic Investment</td>
                      <td className="pt-1.5 text-right">{eurFull(base.netInvestmentEur)}</td>
                      <td colSpan={2} className="pt-1.5 text-right text-xs text-muted-foreground">Gross CAPEX − grid benefit</td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Cash Flow ────────────────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary" />Cash Flow — Base Case ({financing.projectHorizonYears}-Year Horizon)</h2>
          <CashFlowChart s={base} />
          <p className="text-xs text-muted-foreground mt-2">Bars: annual net benefit (green = positive / red = negative). Lines: cumulative cash flow (blue) and cumulative NPV at {financing.discountRatePct}% WACC (purple dashed). Year 0: −{eur(totalCapex)} CAPEX{result.gridCapitalBenefitEur > 0 ? ` + ${eur(result.gridCapitalBenefitEur)} grid capital benefit = ${eur(base.netInvestmentEur)} net investment` : ""} (not shown on bars; both lines start from Year 0).</p>
          <button onClick={() => setShowYearly(v => !v)} className="flex items-center gap-1.5 text-sm text-primary hover:underline mt-4">
            {showYearly ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {showYearly ? "Hide" : "Show"} year-by-year table
          </button>
          {showYearly && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="text-muted-foreground border-b">{["Year","Capacity MWh","Rev. €","OPEX €","Net €","CF €","Cum. CF €","Cum. PV €","Cycles"].map(h=><th key={h} className="text-right pb-1 px-2 first:text-left font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {base.yearlyData.map(yd => (
                    <tr key={yd.year} className={`border-b last:border-0 ${yd.year % 2 === 0 ? "bg-muted/20" : ""}`}>
                      <td className="py-1 px-2 font-medium">{yd.year}</td>
                      <td className="py-1 px-2 text-right">{yd.capacityMWh.toFixed(1)}</td>
                      <td className="py-1 px-2 text-right">{eur(yd.grossRevenueEur)}</td>
                      <td className="py-1 px-2 text-right text-muted-foreground">{eur(yd.opexEur)}</td>
                      <td className={`py-1 px-2 text-right font-medium ${yd.netBenefitEur >= 0 ? "text-green-700" : "text-red-600"}`}>{eur(yd.netBenefitEur)}</td>
                      <td className={`py-1 px-2 text-right ${yd.cashFlowEur >= 0 ? "text-green-700" : "text-red-600"}`}>{eur(yd.cashFlowEur)}</td>
                      <td className={`py-1 px-2 text-right ${yd.cumulativeCashFlowEur >= 0 ? "text-green-700" : "text-red-600"}`}>{eur(yd.cumulativeCashFlowEur)}</td>
                      <td className={`py-1 px-2 text-right ${yd.cumulativePVEur >= 0 ? "text-green-700" : "text-red-600"}`}>{eur(yd.cumulativePVEur)}</td>
                      <td className={`py-1 px-2 text-right ${yd.equivalentFullCycles > battery.maxCyclesPerYear ? "text-red-600 font-semibold" : ""}`}>{yd.equivalentFullCycles.toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-muted-foreground mt-1">Cumulative PV discounted at {financing.discountRatePct}% WACC from Year 0. Cycles = equivalent full cycles from arbitrage throughput. Year 0: −{eurFull(totalCapex)} CAPEX.</p>
            </div>
          )}
        </div>

        {/* ── Degradation ──────────────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-3 flex items-center gap-2"><Zap className="w-5 h-5 text-primary" />Degradation Trajectory</h2>
          <DegradationChart s={base} />
          <div className="grid grid-cols-3 gap-4 mt-4 text-sm">
            <div className="text-center"><p className="text-muted-foreground text-xs">Initial usable</p><p className="font-bold">{(battery.ratedEnergyMWh * battery.usableDoDPct / 100).toFixed(1)} MWh</p></div>
            <div className="text-center"><p className="text-muted-foreground text-xs">Year {financing.projectHorizonYears} usable</p><p className="font-bold">{base.yearlyData[base.yearlyData.length - 1]?.capacityMWh.toFixed(1) ?? "—"} MWh</p></div>
            <div className="text-center"><p className="text-muted-foreground text-xs">Retention at Y{financing.projectHorizonYears}</p><p className="font-bold">{base.yearlyData.length > 0 ? pct(base.yearlyData[base.yearlyData.length - 1].capacityFraction * 100) : "—"}</p></div>
          </div>
          {battery.augmentationEnabled && <p className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 mt-3">Augmentation modeled at Year {battery.augmentationYear}: capacity resets; cost of {eurFull(battery.augmentationCostEur)} deducted from Year {battery.augmentationYear} cash flow.</p>}
        </div>

        {/* ── Reserve Allocation ───────────────────────────────────────────── */}
        {result.totalCommittedReserveMW > 0 && (
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="font-bold text-lg mb-3 flex items-center gap-2"><Shield className="w-5 h-5 text-primary" />Reserve Market Allocation</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-xs text-muted-foreground border-b">{["Product","Committed MW","Eligible MW","Price €/MW,h","Hours/yr","Agg. %","Annual Revenue"].map(h=><th key={h} className="text-right first:text-left pb-1 px-2 font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {revenue.reserveServices.filter(s => s.enabled).map((svc, i) => (
                    <tr key={svc.product} className="border-b last:border-0">
                      <td className="py-1.5 px-2 font-medium">{svc.product}</td>
                      <td className="py-1.5 px-2 text-right">{svc.committedMW.toFixed(1)} MW</td>
                      <td className="py-1.5 px-2 text-right">{(svc.committedMW * svc.eligibleCapacityPct / 100).toFixed(2)} MW</td>
                      <td className="py-1.5 px-2 text-right">€{svc.capacityPriceEur_MW_h.toFixed(2)}</td>
                      <td className="py-1.5 px-2 text-right">{svc.eligibleHoursPerYear.toLocaleString()}</td>
                      <td className="py-1.5 px-2 text-right">{svc.aggregatorSharePct}%</td>
                      <td className="py-1.5 px-2 text-right font-semibold text-primary">{eurFull(svcRevenues[revenue.reserveServices.indexOf(svc)])}/yr</td>
                    </tr>
                  ))}
                  <tr className="font-semibold border-t-2">
                    <td className="pt-2 px-2">Total</td>
                    <td className={`pt-2 px-2 text-right ${result.totalCommittedReserveMW > battery.ratedPowerMW ? "text-red-600 font-bold" : ""}`}>{result.totalCommittedReserveMW.toFixed(1)} / {battery.ratedPowerMW} MW</td>
                    <td colSpan={4}></td>
                    <td className="pt-2 px-2 text-right text-primary">{eurFull(base.revenueY1.reserveTotalEur)}/yr</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Modeled Year-1 equivalent full cycles from arbitrage: {result.annualEquivCyclesY1.toFixed(0)}/yr
              {result.annualEquivCyclesY1 > battery.maxCyclesPerYear && <span className="text-red-600 font-medium"> — exceeds limit of {battery.maxCyclesPerYear}/yr</span>}.
            </p>
          </div>
        )}

        {/* ── Optimal Sizing ───────────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-1 flex items-center gap-2"><Calculator className="w-5 h-5 text-primary" />Optimal Sizing Comparison</h2>
          <p className="text-xs text-muted-foreground mb-4">
            Economic screening across candidate sizes (0.5×–2× of entered MW, constant {durationH.toFixed(2)}h duration ratio). CAPEX scaled linearly.
            {" "}{result.sizingRecommendation.criterion}
            <strong> This is economic screening only — not electrical, grid or network engineering validation.</strong>
            {" "}Obtain grid connection confirmation for final sizing.
          </p>
          {result.sizingRecommendation.notRecommended ? (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-sm font-bold text-red-700 flex items-center gap-2"><AlertTriangle className="w-4 h-4" />BESS not currently recommended</p>
              <p className="text-xs text-red-700/90 mt-1">{result.sizingRecommendation.reason}</p>
            </div>
          ) : result.sizingRecommendation.recommended && (
            <div className="mb-4 bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-sm font-bold text-green-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Recommended size: {(result.sizingRecommendation.recommended.powerMW * 1000).toFixed(0)} kW / {(result.sizingRecommendation.recommended.energyMWh * 1000).toFixed(0)} kWh
              </p>
              <p className="text-xs text-green-800/90 mt-1">{result.sizingRecommendation.reason}</p>
              <p className="text-xs text-green-800/70 mt-1">
                CAPEX {eurFull(result.sizingRecommendation.recommended.capexEur)} · Y1 net benefit {eurFull(result.sizingRecommendation.recommended.annualNetBenefitEurY1)} ·
                NPV {eurFull(result.sizingRecommendation.recommended.npvEur)} · IRR {result.sizingRecommendation.recommended.irrPct !== null ? pct(result.sizingRecommendation.recommended.irrPct) : "—"} ·
                Payback {result.sizingRecommendation.recommended.simplePaybackYears !== null ? `${result.sizingRecommendation.recommended.simplePaybackYears.toFixed(1)} yr` : ">horizon"}
              </p>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-xs text-muted-foreground border-b">{["Size","MW / MWh","Duration","CAPEX","Y1 Net Benefit","NPV","IRR","Payback","Notes"].map(h=><th key={h} className="text-right first:text-left pb-1.5 px-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {result.sizingCandidates.map((c, i) => (
                  <tr key={i} className={`border-b last:border-0 ${c.isBaseCase ? "bg-primary/5 font-semibold" : ""}`}>
                    <td className="py-2 px-2">
                      {c.isBaseCase ? <Badge className="text-xs">Base</Badge> : <span className="text-muted-foreground text-xs">{[`−50%`, `−25%`, "Base", "+25%", "+50%", "+100%"][i]}</span>}
                    </td>
                    <td className="py-2 px-2 text-right">{c.powerMW.toFixed(1)} / {c.energyMWh.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right">{c.durationH.toFixed(2)}h</td>
                    <td className="py-2 px-2 text-right">{eur(c.capexEur)}</td>
                    <td className={`py-2 px-2 text-right ${c.annualNetBenefitEurY1 >= 0 ? "text-green-700" : "text-red-600"}`}>{eur(c.annualNetBenefitEurY1)}</td>
                    <td className={`py-2 px-2 text-right ${c.npvEur >= 0 ? "text-green-700" : "text-red-600"}`}>{eur(c.npvEur)}</td>
                    <td className={`py-2 px-2 text-right ${c.irrPct !== null && c.irrPct >= financing.discountRatePct ? "text-green-700" : "text-red-600"}`}>{c.irrPct !== null ? pct(c.irrPct) : "—"}</td>
                    <td className="py-2 px-2 text-right">{c.simplePaybackYears !== null ? `${c.simplePaybackYears.toFixed(1)}y` : "—"}</td>
                    <td className="py-2 px-2 text-right text-xs">
                      {c.conflictsWithGrid && <span className="text-amber-600 font-medium">⚠ Grid</span>}
                      {c.gridBenefitSuppressed && <span className="text-orange-600 font-medium ml-1" title={c.gridEligibilityNote}>⚠ No grid benefit</span>}
                      {!c.conflictsWithGrid && !c.gridBenefitSuppressed && <span className="text-muted-foreground">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.sizingCandidates.some(c => c.conflictsWithGrid) && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
              ⚠ One or more candidate sizes may exceed contracted grid capacity ({(site.contractedCapacityKw / 1000).toFixed(1)} MW). Grid reinforcement or DSO approval may be required.
            </p>
          )}
          {result.sizingCandidates.some(c => c.gridBenefitSuppressed) && (
            <p className="text-xs text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 mt-2">
              ⚠ <strong>Grid-capacity benefit eligibility:</strong> one or more candidate sizes cannot deliver sufficient peak reduction to keep the site below the contracted connection ({(site.contractedCapacityKw / 1000).toFixed(2)} MW). The grid-capacity capital benefit has been set to €0 for those candidates. Only candidates that can shave enough peak to support the contracted connection receive the grid-capital benefit.
            </p>
          )}
        </div>

        {/* ── Capacity & Cycle Allocation ──────────────────────────────────── */}
        {(result.allocation.powerClaimedKw > 0 || result.allocation.cyclesClaimed > 0) && (
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="font-bold text-lg mb-1 flex items-center gap-2"><Zap className="w-5 h-5 text-primary" />Capacity & Cycle Allocation (No Double Counting)</h2>
            <p className="text-xs text-muted-foreground mb-4">
              The same MW and the same stored MWh can only be sold once. Power-based streams share the inverter rating;
              energy-based streams share the annual cycle budget. If claims exceed a budget, all claimants are derated proportionally.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`border rounded-xl p-4 ${result.allocation.powerOversubscribed ? "border-amber-300 bg-amber-50" : "border-border"}`}>
                <p className="text-sm font-semibold mb-2">Power budget — {(result.allocation.ratedPowerMW * 1000).toFixed(0)} kW rated</p>
                <ul className="text-xs space-y-1">
                  <li className="flex justify-between"><span>Peak shaving</span><span className="font-medium">{result.allocation.peakShavingKw.toFixed(0)} kW</span></li>
                  <li className="flex justify-between"><span>EV peak buffering</span><span className="font-medium">{result.allocation.evBufferKw.toFixed(0)} kW</span></li>
                  <li className="flex justify-between"><span>Reserve commitments</span><span className="font-medium">{result.allocation.reserveCommittedKw.toFixed(0)} kW</span></li>
                  <li className={`flex justify-between border-t pt-1 font-semibold ${result.allocation.powerOversubscribed ? "text-amber-700" : ""}`}>
                    <span>Total claimed</span><span>{result.allocation.powerClaimedKw.toFixed(0)} kW {result.allocation.powerOversubscribed && `(derated ×${result.allocation.powerDerateFactor.toFixed(2)})`}</span>
                  </li>
                  <li className={`flex justify-between pt-1 ${result.allocation.demandChargeOversubscribed ? "text-amber-700 font-semibold" : "text-muted-foreground"}`}>
                    <span>Demand-charge kW claimed (peak shaving + EV buffer)</span>
                    <span>{result.allocation.demandChargeClaimedKw.toFixed(0)} / {result.allocation.demandChargeCapKw.toFixed(0)} kW {result.allocation.demandChargeOversubscribed && `(derated ×${result.allocation.demandChargeDerateFactor.toFixed(2)})`}</span>
                  </li>
                </ul>
              </div>
              <div className={`border rounded-xl p-4 ${result.allocation.cyclesOversubscribed ? "border-amber-300 bg-amber-50" : "border-border"}`}>
                <p className="text-sm font-semibold mb-2">Cycle budget — {result.allocation.cycleBudgetPerYear} cycles/yr</p>
                <ul className="text-xs space-y-1">
                  <li className="flex justify-between"><span>Spot arbitrage</span><span className="font-medium">{result.allocation.arbitrageCyclesClaimed.toFixed(0)} cycles</span></li>
                  <li className="flex justify-between"><span>Self-consumption shifting</span><span className="font-medium">{result.allocation.selfConsumptionCyclesClaimed.toFixed(1)} cycles</span></li>
                  <li className="flex justify-between"><span>EV energy shifting</span><span className="font-medium">{result.allocation.evShiftCyclesClaimed.toFixed(1)} cycles</span></li>
                  <li className="flex justify-between"><span>Curtailment absorption</span><span className="font-medium">{result.allocation.curtailmentCyclesClaimed.toFixed(1)} cycles</span></li>
                  <li className="flex justify-between"><span>Reserve activation energy</span><span className="font-medium">{result.allocation.reserveActivationCyclesClaimed.toFixed(1)} cycles</span></li>
                  {result.allocation.reserveOverlapFraction > 0 && (
                    <li className="flex justify-between text-muted-foreground"><span>Battery-hours committed to reserves (SOC held)</span><span className="font-medium">{(result.allocation.reserveOverlapFraction * 100).toFixed(0)}% — market budget {Math.round(result.allocation.marketCycleBudgetPerYear)} cycles</span></li>
                  )}
                  <li className={`flex justify-between border-t pt-1 font-semibold ${result.allocation.cyclesOversubscribed ? "text-amber-700" : ""}`}>
                    <span>Total claimed</span><span>{result.allocation.cyclesClaimed.toFixed(0)} cycles {result.allocation.cyclesOversubscribed && `(derated ×${result.allocation.energyDerateFactor.toFixed(2)})`}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* ── Bankability Score ────────────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><Shield className="w-5 h-5 text-primary" />Project Bankability & Risk Screening</h2>
          <BankabilityMeter b={result.bankability} />
        </div>

        {/* ── Fingrid Reference Panel ──────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <button onClick={() => setShowRef(v => !v)} className="w-full flex items-center justify-between gap-2 text-left">
            <h2 className="font-bold text-lg flex items-center gap-2"><ExternalLink className="w-5 h-5 text-primary" />Fingrid Reserve Market Reference Prices</h2>
            {showRef ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
          </button>
          {showRef && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant="outline" className="border-green-200 text-green-700">Historical Actual</Badge>
                <span className="text-muted-foreground">Fingrid Yearly Reserve Market Tender Results · CC-BY 4.0 · <a href="https://avoin.fingrid.fi/" target="_blank" rel="noopener noreferrer" className="text-primary underline">avoin.fingrid.fi</a></span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-muted-foreground border-b">
                      <th className="text-left pb-2 pr-4 font-medium">Product</th>
                      <th className="text-right pb-2 px-3 font-medium">2025 Price (€/MW,h)</th>
                      <th className="text-right pb-2 px-3 font-medium">2025 Procured MW</th>
                      <th className="text-right pb-2 px-3 font-medium">2026 Price (€/MW,h)</th>
                      <th className="text-right pb-2 px-3 font-medium">2026 Procured MW</th>
                      <th className="text-left pb-2 pl-3 font-medium">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { p: "FCR-N", p25: "€25.30", mw25: "52.5 MW", p26: "No yearly market", mw26: "0 MW", note: "No 2026 yearly-market tender conducted", warn: true },
                      { p: "FCR-D Up", p25: "€4.00", mw25: "292.4 MW", p26: "€3.50", mw26: "237 MW", note: null, warn: false },
                      { p: "FCR-D Down", p25: "€8.66", mw25: "202.6 MW", p26: "€6.00", mw26: "163 MW", note: null, warn: false },
                      { p: "aFRR Up/Down", p25: "—", mw25: "—", p26: "—", mw26: "—", note: "Consult Fingrid Open Data API for aFRR capacity market prices", warn: false },
                      { p: "mFRR Up/Down", p25: "—", mw25: "—", p26: "—", mw26: "—", note: "Energy-only market — no capacity price published", warn: false },
                    ].map(r => (
                      <tr key={r.p} className="border-b last:border-0">
                        <td className="py-2 pr-4 font-medium">{r.p}</td>
                        <td className="py-2 px-3 text-right">{r.p25}</td>
                        <td className="py-2 px-3 text-right text-muted-foreground">{r.mw25}</td>
                        <td className={`py-2 px-3 text-right ${r.warn ? "text-amber-600 font-medium" : ""}`}>{r.p26}</td>
                        <td className="py-2 px-3 text-right text-muted-foreground">{r.mw26}</td>
                        <td className="py-2 pl-3 text-xs text-muted-foreground">{r.note ?? ""}{r.warn && <span className="ml-1 text-amber-600">⚠</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 space-y-1.5">
                <p className="font-semibold">Important: How to interpret these prices</p>
                <p>• Prices are from <strong>yearly-market tenders only</strong>. Hourly, weekly and daily markets set separate (and often higher or lower) clearing prices.</p>
                <p>• FCR capacity prices are <strong>EUR per MW per hour of committed availability</strong> — not per MWh of energy dispatched.</p>
                <p>• FCR-N 2026: <strong>Fingrid conducted no yearly-market tender</strong>. FCR-N may be procured through shorter-term markets; do not assume yearly-market prices for forward planning without confirming current Fingrid strategy.</p>
                <p>• <strong>These are not forecasts</strong>. Past clearing prices do not predict future prices. Hourly markets are separate and can differ materially.</p>
                <p>• All assets must complete <strong>Fingrid product-specific prequalification</strong> before market participation.</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Warnings ─────────────────────────────────────────────────────── */}
        {result.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <h2 className="font-bold text-lg mb-3 flex items-center gap-2 text-amber-800"><AlertTriangle className="w-5 h-5" />Model Warnings ({result.warnings.length})</h2>
            <ul className="space-y-2">
              {result.warnings.map((w, i) => (
                <li key={i} className="flex gap-2 text-sm text-amber-800">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* ── Interval Data Upload & Validation ─────────────────────────────── */}
        <div id="interval-upload" className="bg-card border border-border rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-1 flex items-center gap-2"><Upload className="w-5 h-5 text-primary" />Actual Interval Data — Required for Site-Specific and Procurement-Grade Assessment</h2>
          <p className="text-xs text-muted-foreground mb-4">
            Upload ~12 months of actual metered consumption. 15-minute resolution preferred;
            hourly accepted as a lower-resolution preliminary input. The file is validated for coverage, completeness,
            duplicates, gaps, DST handling and implausible values. Without validated interval data, results above remain
            an <strong>Indicative Screening</strong> based on archetype/manual estimates.
          </p>
          <div
            className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm font-medium">{csvName ?? "Click to upload CSV"}</p>
            <p className="text-xs text-muted-foreground mt-1">CSV · timestamp + consumption/load/power column (kW) · 15-min or hourly · comma or semicolon delimiter · ISO 8601 / dd.mm.yyyy / epoch timestamps. Multi-column exports from SCADA, BMS or simulation tools are supported — the load column is identified automatically from its header. Extra columns such as spot price, SOC, battery power or grid export are ignored.</p>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsv} />
          </div>
          {csvError && <p className="text-sm text-red-600 mt-2 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{csvError}</p>}
          {csvReport && (
            <div className={`mt-4 border rounded-xl p-4 ${csvReport.ok ? "bg-green-50 border-green-200" : "bg-amber-50 border-amber-200"}`}>
              <p className={`text-sm font-semibold mb-2 flex items-center gap-1 ${csvReport.ok ? "text-green-800" : "text-amber-800"}`}>
                {csvReport.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                {csvReport.ok
                  ? `Validation passed — ${csvReport.resolution === "15min" ? "15-minute" : "hourly"} data, Procurement-Grade Assessment eligible`
                  : "Validation issues found — data usable for Detailed Feasibility only"}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
                {[
                  ["Points", csvReport.points.toLocaleString()],
                  ["Coverage", `${csvReport.coverageDays} days`],
                  ["Complete", `${csvReport.completenessPct.toFixed(1)}%`],
                  ["Resolution", csvReport.resolution === "15min" ? "15 min" : csvReport.resolution],
                  ["Peak", `${csvReport.peakKw.toFixed(0)} kW`],
                  ["Average", `${csvReport.averageKw.toFixed(0)} kW`],
                  ["Energy", `${csvReport.totalMWh.toFixed(1)} MWh`],
                  ["Load factor", pct(csvReport.loadFactorPct)],
                ].map(([l, v]) => (
                  <div key={l as string} className="text-center"><p className="text-muted-foreground">{l}</p><p className="font-semibold">{v}</p></div>
                ))}
              </div>
              {csvReport.issues.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-current/10 pt-3">
                  {csvReport.issues.map((iss, i) => (
                    <li key={i} className={`text-xs flex gap-1.5 ${iss.severity === "error" ? "text-red-700" : iss.severity === "warning" ? "text-amber-700" : "text-muted-foreground"}`}>
                      {iss.severity === "error" ? <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" /> : <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />}
                      <span>{iss.message}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {measuredDataApplied ? (
                  <Badge className="bg-green-100 text-green-800 border-green-200">Measured data is the active model input</Badge>
                ) : (
                  <Button size="sm" variant="outline" onClick={applyMeasuredStats}>
                    Apply measured consumption, peak & load factor to inputs
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">
                  {measuredDataApplied
                    ? "The financial model is running on the measured statistics. Editing consumption, peak or load factor by hand reverts to manual inputs and removes Procurement-Grade Assessment eligibility."
                    : "Measured data replaces archetype/manual estimates in the Site & Load tab. Procurement-Grade Assessment requires the measured statistics to be the active model inputs."}
                </p>
              </div>
            </div>
          )}
          {/* Tariff confirmation gate for investment grade */}
          <div className="mt-4 flex items-start gap-3 border-t pt-4">
            <Switch checked={tariffConfirmed} onCheckedChange={setTariffConfirmed} />
            <div>
              <p className="text-sm font-medium">Tariff & project assumptions confirmed</p>
              <p className="text-xs text-muted-foreground">
                Confirm that the energy tariff, demand charge, CAPEX and OPEX entered above are taken from actual bills,
                contracts or supplier quotes — not estimates. Required (together with validated interval data) for an
                Investment-Grade Analysis label.
              </p>
            </div>
          </div>
        </div>

        {/* ── Accuracy & Methodology ───────────────────────────────────────── */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <button onClick={() => setShowMethodology(v => !v)} className="w-full flex items-center justify-between gap-2 text-left">
            <h2 className="font-bold text-lg flex items-center gap-2"><Info className="w-5 h-5 text-primary" />Accuracy & Methodology</h2>
            {showMethodology ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
          </button>
          {showMethodology && (
            <div className="mt-4 space-y-5">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-xs text-muted-foreground border-b"><th className="text-left pb-2 font-medium">Assumption / Input</th><th className="text-left pb-2 font-medium">Classification</th><th className="text-left pb-2 font-medium">Source / Basis</th></tr></thead>
                  <tbody className="text-xs">
                    {[
                      ["FCR-N, FCR-D prices (2025, 2026)", "Historical Actual", "Fingrid yearly-market tender results — CC-BY 4.0"],
                      ["Reserve market capacity prices (user-entered)", "Current Assumption", "User-entered; reference from Fingrid historical data"],
                      ["Forward reserve market prices (project years 2–15+)", "Not modeled", "Do NOT extrapolate 2025 prices across project life; use scenario sensitivity"],
                      ["Arbitrage spread", "Current Assumption / Modeled Scenario", "User-entered; varied ±20%–30% across scenarios"],
                      ["Demand charge savings", "Deterministic", "User-entered actual tariff rate; not varied by scenario"],
                      ["Grid capacity benefit", "Capital Offset (Year 0)", "User-entered cost + treatment type; one-time CAPEX offset at Year 0, not recurring revenue; confirm upgrade cost with DSO"],
                      ["Self-consumption improvement", "Deterministic / Engineering Estimate", "User-entered; verify with renewable energy simulation"],
                      ["Battery degradation", "Modeled", "Compound calendar model at user-entered %/yr; no cycle degradation (conservative)"],
                      ["CAPEX", "User Estimate", "Itemized or all-in; confirm with EPC contractor tender"],
                      ["OPEX", "Scenario-Specific Rates", "Conservative: fixed O&M 1.25% + insurance 0.50% + EMS 0.25%/CAPEX + €1.50/MWh. Base: 0.75% + 0.35% + 0.17% + €1.00/MWh. Upside: 0.50% + 0.30% + 0.10% + €0.50/MWh. VPP/aggregator fees are separate revenue deductions under Reserve Services."],
                      ["IRR / NPV / Payback", "Modeled", "Unlevered (project-level) pre-financing. No tax-shield modelling."],
                      ["Bankability score", "Internal Screening Indicator", "Not a credit rating. Not comparable across projects without consistent inputs."],
                    ].map(([a, c, s]) => (
                      <tr key={a} className="border-b last:border-0">
                        <td className="py-2 pr-4">{a}</td>
                        <td className="py-2 pr-4"><Badge variant="outline" className={`text-xs ${c.includes("Historical") ? "border-green-200 text-green-700" : c.includes("Not modeled") ? "border-red-200 text-red-700" : c.includes("Deterministic") ? "border-blue-200 text-blue-700" : "border-amber-200 text-amber-700"}`}>{c}</Badge></td>
                        <td className="py-2 text-muted-foreground">{s}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-muted/40 border border-border rounded-xl p-4 text-xs text-muted-foreground space-y-2">
                <p className="font-semibold text-foreground">Full disclaimer</p>
                <p>This tool is an indicative feasibility screening model for internal planning purposes. Results are based entirely on assumptions entered by the user and do not constitute financial advice, investment recommendations, engineering validation, or a guarantee of future performance.</p>
                <p>Actual project outcomes will differ from modeled results depending on: spot market price evolution, reserve market procurement volumes and clearing prices, DSO and Fingrid prequalification outcomes, actual battery chemistry performance and degradation, dispatch strategy and EMS optimisation, financing terms, grid connection costs and timelines, and regulatory or market structure changes.</p>
                <p>Forward reserve market prices are NOT extrapolated. Historical 2025 Fingrid yearly-market prices are provided for reference only. Revenue projections in years 2–15+ use user-entered assumptions.</p>
                <p>For a Procurement-Grade Assessment or independent bankability study, commission, independent technical assessment and financial model from qualified professionals.</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Professional Report upsell ───────────────────────────────────── */}
        {result.confidence.level !== "investment_grade" && (
          <div className="border border-primary/30 bg-primary/5 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <FileText className="w-4 h-4 text-primary" />
                <span className="text-xs font-semibold uppercase tracking-widest text-primary">Professional Assessment</span>
              </div>
              <p className="font-semibold text-base mb-1">Get a Professional Feasibility Report</p>
              <p className="text-sm text-muted-foreground">
                A structured, documented report based on your actual site data — measured load profile, Conservative/Base/Upside revenue stack, NPV/IRR/payback, data-quality score, and procurement specification.
                {result.confidence.level === "indicative" && (
                  <span className="text-amber-700 dark:text-amber-400"> Upload your interval data first to enable site-specific accuracy.</span>
                )}
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1.5">Indicative €199–€249 · Provisional pricing — subject to final validation before activation.</p>
            </div>
            <div className="flex-shrink-0">
              <Button asChild size="sm" variant="outline">
                <Link href={`${BASE}/feasibility/report`}>See What's Included →</Link>
              </Button>
            </div>
          </div>
        )}

        {/* ── CTA ──────────────────────────────────────────────────────────── */}
        <div className="bg-primary text-primary-foreground rounded-2xl p-8 text-center">
          <Building2 className="w-10 h-10 mx-auto mb-3 opacity-80" />
          <h2 className="text-2xl font-bold mb-2">Ready for a Project-Specific Proposal?</h2>

          {/* Session-derived context — safe public fields only; no benchmark/internal data */}
          {(archetypeId !== "none" || battery.ratedPowerMW > 0) && (
            <div className="inline-flex flex-wrap justify-center gap-x-6 gap-y-1 bg-primary-foreground/10 border border-primary-foreground/20 rounded-xl px-5 py-3 mb-5 text-sm text-primary-foreground/90">
              {archetypeId !== "none" && (
                <span>Site type: <strong className="text-primary-foreground">{getArchetype(archetypeId).label}</strong></span>
              )}
              {battery.ratedPowerMW > 0 && (
                <span>System: <strong className="text-primary-foreground">{battery.ratedPowerMW} MW / {battery.ratedEnergyMWh} MWh</strong></span>
              )}
              {base.npvEur !== 0 && (
                <span>Indicative NPV: <strong className={base.npvEur >= 0 ? "text-green-300" : "text-red-300"}>{eurApprox(base.npvEur)}</strong></span>
              )}
            </div>
          )}

          <p className="text-primary-foreground/80 max-w-lg mx-auto mb-6">
            Request a competitive industrial BESS tender through Procura ESS. Individually verified installers
            and EPC contractors submit sealed proposals against your specification — so you receive comparable,
            competitive pricing without bidders seeing each other's figures.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 font-semibold">
              <Link href={`${BASE}/quote-request?type=commercial${archetypeId !== "none" ? `&archetype=${encodeURIComponent(archetypeId)}` : ""}${battery.ratedPowerMW > 0 ? `&kw=${Math.round(battery.ratedPowerMW * 1000)}&kwh=${Math.round(battery.ratedEnergyMWh * 1000)}` : ""}${base.npvEur !== 0 ? `&npv=${Math.round(base.npvEur)}` : ""}`}>
                Request Industrial BESS Proposal
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-white/40 text-white hover:bg-white/10 font-semibold">
              <Link href={`${BASE}/feasibility/report`}>Professional Report</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-white/40 text-white hover:bg-white/10 font-semibold">
              <Link href={`${BASE}/calculators/commercial`}>Commercial Calculator (≤1 MW)</Link>
            </Button>
          </div>
          <p className="text-xs text-primary-foreground/50 mt-4">
            Industrial and large-commercial projects: contact us directly for a custom scoping session.
          </p>
        </div>

      </div>
    </PublicLayout>
  );
}
