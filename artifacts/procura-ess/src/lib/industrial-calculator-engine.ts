/**
 * Industrial BESS Feasibility Engine — Calculation Logic
 *
 * Standalone module. Does NOT inherit from ResidentialInputs/CommercialInputs.
 * All arithmetic is pure / side-effect-free.
 *
 * Units convention throughout this module:
 *   Power   → MW
 *   Energy  → MWh
 *   Money   → EUR
 *   Prices  → EUR/kWh  (energy)  |  EUR/MW,h  (capacity)
 *   Time    → hours or years as noted
 */

/**
 * Versioned assumption set. Bump whenever scenario factors, allocation rules
 * or stream formulas change, so stored results are traceable. Values are
 * planning assumptions until actual supplier/RFQ data replaces them.
 */
export const ENGINE_ASSUMPTIONS_VERSION = "2026.08-i8";

// ─── Grid Capacity Treatment ──────────────────────────────────────────────────
/**
 * How the battery's grid-connection / capacity benefit enters project economics.
 *
 *   none               — no grid-capacity benefit modelled.
 *   avoided_permanently — the full upgrade cost is permanently avoided (one-time
 *                         capital benefit = deferredUpgradeCostEur at Year 0).
 *   deferred_n_years   — the upgrade is deferred N years; one-time PV benefit =
 *                         cost × (1 − 1/(1+r)^N) using the project WACC.
 *                         The benefit is recognised at Year 0 as a capital offset,
 *                         NOT as recurring annual revenue.
 *   scope_reduced       — only the original scope minus the reduced scope cost is
 *                         saved (one-time benefit = deferredUpgradeCostEur −
 *                         reducedUpgradeCostEur).
 *
 * All treatments feed into the Year-0 cash flow; none appear in the annual
 * revenue stack.  Simple payback is computed on the net economic investment
 * (CAPEX − gridCapitalBenefitEur) rather than gross CAPEX.
 */
export type GridCapacityTreatment =
  | "none"
  | "avoided_permanently"
  | "deferred_n_years"
  | "scope_reduced";

// ─── Input Types ──────────────────────────────────────────────────────────────

export interface SiteInputs {
  annualConsumptionMWh: number;
  peakDemandKw: number;
  contractedCapacityKw: number;
  facilityType: string;
  operatingHoursPerYear: number;
  loadFactorPct: number;
  solarCapacityKwp: number;
  solarAnnualMWh: number;
  windCapacityKw: number;
  windAnnualMWh: number;
  energyTariffEur_kWh: number;
  networkDemandChargeEur_kW_month: number;
  peakEnergyPremiumEur_kWh: number;
}

export interface BatteryInputs {
  ratedPowerMW: number;
  ratedEnergyMWh: number;
  usableDoDPct: number;
  roundTripEfficiencyPct: number;
  availabilityPct: number;
  calendarDegradationPctPerYear: number;
  maxCyclesPerYear: number;
  projectLifeYears: number;
  endOfLifeCapacityPct: number;
  augmentationEnabled: boolean;
  augmentationYear: number;
  augmentationCostEur: number;
}

export interface CapexInputs {
  useAllInOverride: boolean;
  allInCapexEur: number;
  batteryEur: number;
  pcsEur: number;
  epcEur: number;
  bosEur: number;
  gridConnectionEur: number;
  engineeringEur: number;
  fireProtectionEur: number;
  otherCapexEur: number;
  contingencyPct: number;
  /**
   * When non-null, the engine derives per-scenario CAPEX as
   * ratedEnergyMWh × 1000 × rate (EUR/kWh) for each scenario.
   * Populated by the EV hub archetype; null for all other archetypes
   * and when the user has manually entered allInCapexEur.
   * Only applied when useAllInOverride is true.
   */
  capexScenarioRates: { conservative: number; base: number; upside: number } | null;
}

export interface OpexInputs {
  fixedOMEur_year: number;
  variableOMEur_MWh: number;
  emsSoftwareEur_year: number;
  insurancePctOfCapex: number;
  decommissioningEur: number;
  residualValueEur: number;
}

/**
 * Data Centre-specific engineering inputs.
 *
 * Present only when the data_centre archetype is active. These inputs govern
 * the ring-fencing of protected UPS/resilience capacity BEFORE any commercial
 * dispatch claim (peak shaving, arbitrage, reserve, VPP) is evaluated. The
 * same MW/MWh is never counted as both resilience reserve and commercial
 * revenue.
 *
 * MUST be confirmed by a qualified power systems or critical facilities
 * engineer before any investment-grade conclusion is drawn.
 */
export interface DataCentreInputs {
  /** IT load at full draw (kW) — the load served by the UPS system. */
  itLoadKw: number;
  /** Power Usage Effectiveness — total facility power / IT power (≥ 1.0). */
  pue: number;
  /** Total grid connection capacity at the facility (kW). */
  gridConnectionKw: number;
  /** UPS system topology — determines redundancy level and available commercial headroom. */
  upsTopology: "2N" | "N+1" | "N" | "none";
  /** Existing UPS battery capacity already installed (kWh), before adding new BESS. */
  existingUpsCapacityKwh: number;
  /** On-site backup generator capacity (kW). 0 = no generator. */
  backupGeneratorKw: number;
  /**
   * Critical / protected load the new BESS must sustain during an outage (kW).
   * Ring-fenced from commercial dispatch. Typically = itLoadKw for full IT
   * protection; may be a subset when the generator covers the rest after
   * bridging time.
   */
  criticalLoadKw: number;
  /**
   * Minimum runtime the ring-fenced capacity must sustain the critical load
   * (minutes). Sets the ring-fenced energy: criticalLoadKw × duration / 60 / 1000 MWh.
   */
  minResilienceDurationMin: number;
  /** Planned IT expansion load within the project horizon (kW). Used for sizing guidance. */
  plannedExpansionKw: number;
  /**
   * Fraction of the remaining gross battery capacity (after the resilience
   * block is ring-fenced) the operator commits to commercial dispatch (0–1).
   * The remainder is held as additional SOC buffer / resilience margin.
   * Example: 0.50 means half of the non-ring-fenced capacity is offered
   * to commercial streams; the other half stays as headroom.
   */
  commercialDispatchFraction: number;
  /**
   * Scenario-specific spot-market arbitrage spread for Data Centre dispatch (EUR/kWh).
   * Replaces the global `revenue.arbitrageDiffEur_kWh` for DC projects, reflecting
   * reliability-first operations where the tradeable fraction and price exposure
   * differ from standard C&I assumptions.
   * ScenarioFactors arbitrage multipliers (0.70 / 1.00 / 1.20) still apply on top.
   * Omit to fall back to the global `revenue.arbitrageDiffEur_kWh` input.
   */
  arbitrageScenarioRates?: { conservative: number; base: number; upside: number };
}

export interface FinancingInputs {
  equityPct: number;
  interestRatePct: number;
  debtTermYears: number;
  discountRatePct: number;
  corporateTaxRatePct: number;
  projectHorizonYears: number;
}

export type ReserveProduct =
  | "FCR-N"
  | "FCR-D-Up"
  | "FCR-D-Down"
  | "aFRR-Up"
  | "aFRR-Down"
  | "mFRR-Up"
  | "mFRR-Down";

export interface ReserveServiceInputs {
  product: ReserveProduct;
  enabled: boolean;
  committedMW: number;
  eligibleCapacityPct: number;
  capacityPriceEur_MW_h: number;
  eligibleHoursPerYear: number;
  aggregatorSharePct: number;
  activationEnergyEnabled: boolean;
  activationEnergyRevenueEur_MWh: number;
  activationEnergyMWhPerYear: number;
}

export interface RevenueInputs {
  arbitrageEnabled: boolean;
  arbitrageDiffEur_kWh: number;
  arbitrageCyclesPerYear: number;
  peakReductionEnabled: boolean;
  reduciblePeakKw: number;
  demandChargeEur_kW_month: number;
  /**
   * How the grid-capacity benefit is recognised in project economics.
   * See GridCapacityTreatment for the four options.
   * Replaces the former boolean gridUpgradeDeferralEnabled.
   */
  gridCapacityTreatment: GridCapacityTreatment;
  deferredUpgradeCostEur: number;
  deferralYears: number;
  /** Cost of the reduced-scope upgrade (used only when treatment = "scope_reduced"). */
  reducedUpgradeCostEur: number;
  selfConsumptionEnabled: boolean;
  selfConsumptionImprovementPct: number;
  gridPurchasePriceEur_kWh: number;
  exportRateEur_kWh: number;
  curtailmentEnabled: boolean;
  curtailmentMWhPerYear: number;
  curtailmentValueEur_MWh: number;
  /** EV charging optimisation — buffering charger peaks + shifting charging energy to cheap hours. */
  evChargingEnabled: boolean;
  evChargerCapacityKw: number;         // installed charger capacity at the site
  evAnnualChargingMWh: number;         // annual EV charging energy
  evShiftableSharePct: number;         // % of charging energy that can be time-shifted
  evPeakBufferKw: number;              // charger peak the battery buffers (kW)
  /** Resilience — OPTIONAL, customer-declared value only. Never estimated by the engine. */
  resilienceEnabled: boolean;
  resilienceValueEur_year: number;     // customer-declared avoided-outage value €/yr
  reserveServices: ReserveServiceInputs[];
}

export interface IndustrialInputs {
  site: SiteInputs;
  battery: BatteryInputs;
  capex: CapexInputs;
  opex: OpexInputs;
  financing: FinancingInputs;
  revenue: RevenueInputs;
  /**
   * Data Centre-specific engineering parameters. Present only when the
   * data_centre archetype is active. Triggers ring-fencing of protected
   * UPS/resilience capacity before any commercial dispatch is computed.
   */
  dataCentre?: DataCentreInputs;
}

// ─── Output Types ─────────────────────────────────────────────────────────────

export interface RevenueBreakdown {
  arbitrageEur: number;
  peakReductionEur: number;
  gridUpgradeDeferralEur: number;
  selfConsumptionEur: number;
  curtailmentEur: number;
  /** EV energy shifting (cycle-budget, scales with usable capacity). */
  evShiftEur: number;
  /** EV peak buffering (power-budget, demand-charge based, flat). */
  evBufferEur: number;
  /** Sum of evShiftEur + evBufferEur, kept for display totals. */
  evChargingEur: number;
  resilienceEur: number;
  reserveByProduct: Record<string, number>;
  reserveTotalEur: number;
  totalEur: number;
}

/**
 * Shared-resource allocation: one battery has one power rating and one daily
 * cycle budget. Competing streams are derated so the same MW / MWh is never
 * sold twice. The allocation is reported transparently.
 */
export interface CapacityAllocation {
  ratedPowerMW: number;
  /** kW-budget claims (power-based streams). */
  peakShavingKw: number;
  evBufferKw: number;
  reserveCommittedKw: number;
  powerClaimedKw: number;
  powerOversubscribed: boolean;
  /** Derate applied to all power-based streams when oversubscribed (claims scaled to fit). */
  powerDerateFactor: number;
  /**
   * Demand-charge budget: peak shaving and EV buffering both monetise a
   * reduction of the SAME site-meter peak. Their combined monetisable kW is
   * capped at the site peak demand; both streams share this derate.
   */
  demandChargeClaimedKw: number;
  demandChargeCapKw: number;
  demandChargeOversubscribed: boolean;
  demandChargeDerateFactor: number;
  /** Cycle-budget claims (energy-based streams), equivalent full cycles/yr. */
  cycleBudgetPerYear: number;
  arbitrageCyclesClaimed: number;
  selfConsumptionCyclesClaimed: number;
  evShiftCyclesClaimed: number;
  curtailmentCyclesClaimed: number;
  reserveActivationCyclesClaimed: number;
  /**
   * Fraction of battery-hours committed to reserve products (SOC headroom
   * held, not tradeable). Market cycling only has access to the remainder —
   * enforced via marketCycleBudgetPerYear, not warning-only.
   */
  reserveOverlapFraction: number;
  marketCycleBudgetPerYear: number;
  /** Derate applied to reserve activation energy revenue if it alone exceeds the cycle budget. */
  activationDerateFactor: number;
  cyclesClaimed: number;
  cyclesOversubscribed: boolean;
  /** Derate applied to all energy-based streams when cycle budget exceeded. */
  energyDerateFactor: number;
  /**
   * Data Centre ring-fencing summary. Present only when `inputs.dataCentre`
   * is defined. Protected UPS/resilience power and energy are subtracted from
   * the physical battery rating BEFORE any commercial claim is evaluated;
   * the same MW/MWh is never monetised as both resilience reserve and
   * commercial revenue.
   */
  dataCentreRingfencing?: {
    /** kW ring-fenced for critical load UPS output (never available to commercial streams). */
    resiliencePowerKw: number;
    /** Raw target ring-fenced energy before existing-UPS offset (criticalLoadKw × duration). */
    targetResilienceEnergyMWh: number;
    /** MWh of target covered by the already-installed UPS battery (gap formula). */
    existingUpsOffsetMWh: number;
    /** MWh actually ring-fenced on the new BESS (target − existing offset, ≥ 0). */
    resilienceEnergyMWh: number;
    /** Maximum commercial fraction imposed by UPS topology (2N→0.40, N+1→0.70, N/none→1.0). */
    topologyCapFraction: number;
    /** Effective commercial fraction: min(declared, topologyCap). */
    effectiveFraction: number;
    /** Alias of effectiveFraction for UI compatibility. */
    commercialDispatchFraction: number;
    /** kW actually available for commercial peak-shaving, reserve etc. after ring-fencing. */
    effectivePowerKw: number;
    /** MWh actually available for commercial cycling after ring-fencing. */
    effectiveEnergyMWh: number;
  };
  notes: string[];
}

export interface YearlyData {
  year: number;
  capacityMWh: number;
  capacityFraction: number;
  grossRevenueEur: number;
  opexEur: number;
  netBenefitEur: number;
  cashFlowEur: number;
  cumulativeCashFlowEur: number;
  cumulativePVEur: number;
  annualThroughputMWh: number;
  equivalentFullCycles: number;
}

export interface ScenarioOutput {
  label: "Conservative" | "Base Case" | "Upside";
  totalCapexEur: number;
  /** One-time PV benefit from the grid-capacity treatment (Year 0 capital offset). */
  gridCapitalBenefitEur: number;
  /** Net economic investment = totalCapexEur − gridCapitalBenefitEur. */
  netInvestmentEur: number;
  revenueY1: RevenueBreakdown;
  annualOpexEurY1: number;
  annualNetBenefitEurY1: number;
  /** Simple payback on net economic investment (not gross CAPEX). */
  simplePaybackYears: number | null;
  discountedPaybackYears: number | null;
  npvEur: number;
  irrPct: number | null;
  yearlyData: YearlyData[];
  scenarioAssumptions: string[];
  /**
   * Research-backed OPEX rates applied in this scenario (% of CAPEX/yr or €/MWh)
   * and their computed absolute values at Year 1.
   * VPP/aggregator fees are a separate revenue deduction under Reserve Services.
   */
  opexRates: {
    fixedOMPctOfCapex: number;
    insurancePctOfCapex: number;
    emsSoftwarePctOfCapex: number;
    variableOMEur_MWh: number;
    fixedOMEurY1: number;
    insuranceEurY1: number;
    emsSoftwareEurY1: number;
    variableOMEurY1: number;
  };
}

export interface BankabilityComponent {
  score: number;
  max: number;
  note: string;
}

export interface BankabilityScore {
  overall: number;
  grade: "A" | "B" | "C" | "D" | "F";
  gradeLabel: string;
  components: {
    revenueDiversification: BankabilityComponent;
    ancillaryDependence: BankabilityComponent;
    financialReturn: BankabilityComponent;
    utilization: BankabilityComponent;
    dataCompleteness: BankabilityComponent;
    gridSiteCertainty: BankabilityComponent;
  };
}

export interface SizingCandidate {
  powerMW: number;
  energyMWh: number;
  durationH: number;
  capexEur: number;
  npvEur: number;
  irrPct: number | null;
  simplePaybackYears: number | null;
  annualNetBenefitEurY1: number;
  isBaseCase: boolean;
  conflictsWithGrid: boolean;
  conflictNote: string;
  /** Grid-capital benefit actually applied to this candidate after eligibility gate (€). */
  gridCapitalBenefitEur: number;
  /** True when grid-capacity benefit was withheld because this candidate cannot
   *  deliver the required peak reduction to support the contracted connection. */
  gridBenefitSuppressed: boolean;
  /** Human-readable explanation of why the grid benefit was suppressed (empty string when not suppressed). */
  gridEligibilityNote: string;
}

// ─── Confidence / Result Levels ──────────────────────────────────────────────

export type ConfidenceLevel = "indicative" | "detailed" | "investment_grade";

/** Minimal shape of an interval-data validation report the engine needs (see interval-data.ts). */
export interface IntervalDataStatus {
  ok: boolean;                 // passed validation (investment-grade eligible)
  resolution: "15min" | "hourly" | "unknown";
  coverageMonths: number;
  completenessPct: number;
  errorCount: number;
  warningCount: number;
}

export interface ConfidenceAssessment {
  level: ConfidenceLevel;
  label: string;
  /** What is still missing to reach the next level (empty at investment grade). */
  missingForNextLevel: string[];
  notes: string[];
}

export interface SizingRecommendation {
  /** null when no candidate clears the investment threshold. */
  recommended: SizingCandidate | null;
  /** true → "BESS not currently recommended" outcome. */
  notRecommended: boolean;
  reason: string;
  /** Ranking criterion, stated explicitly. */
  criterion: string;
}

export interface IndustrialResult {
  assumptionsVersion: string;
  totalCapexEur: number;
  /** One-time grid-capacity capital benefit (same for all scenarios; treatment is deterministic). */
  gridCapitalBenefitEur: number;
  /** Active grid-capacity treatment so the UI can display the right explanation. */
  gridCapacityTreatment: GridCapacityTreatment;
  scenarios: [ScenarioOutput, ScenarioOutput, ScenarioOutput];
  sizingCandidates: SizingCandidate[];
  sizingRecommendation: SizingRecommendation;
  allocation: CapacityAllocation;
  confidence: ConfidenceAssessment;
  bankability: BankabilityScore;
  warnings: string[];
  totalCommittedReserveMW: number;
  annualEquivCyclesY1: number;
  /**
   * True when the Data Centre archetype is active. Automated results are
   * screening estimates only — not investment-grade until a qualified power
   * systems / critical-facilities engineer has verified the ring-fencing
   * assumptions, UPS topology, generator tie-in, and DC grid-code requirements.
   */
  requiresAdvancedEngineering: boolean;
  /** Human-readable explanation of what specialist review covers (empty string when false). */
  advancedEngineeringNote: string;
}

// ─── Scenario Factor Tables ───────────────────────────────────────────────────

interface ScenarioFactors {
  label: "Conservative" | "Base Case" | "Upside";
  // Revenue multipliers (market-facing streams only; deterministic streams always 1.0)
  arbitrage: number;
  reservePrice: number;
  reserveHours: number;
  curtailment: number;
  selfConsumption: number;    // deterministic → always 1.0
  demandReduction: number;    // deterministic → always 1.0
  gridUpgrade: number;        // deterministic → always 1.0
  /**
   * Research-backed OPEX rates for this scenario (% of CAPEX per year or €/MWh).
   * Applied engine-side so each scenario carries distinct cost assumptions.
   * VPP/aggregator fees are modeled as revenue deductions under Reserve Services —
   * they are NOT included in these OPEX rates.
   * Battery augmentation is tracked separately (inputs.battery.augmentationCostEur)
   * and never double-counted here.
   */
  fixedOMPctOfCapex: number;      // % of scenario CAPEX per year
  insurancePctOfCapex: number;    // % of scenario CAPEX per year
  emsSoftwarePctOfCapex: number;  // % of scenario CAPEX per year (SCADA, remote monitoring)
  variableOMEur_MWh: number;      // €/MWh of energy throughput (wear-related maintenance)
}

const SCENARIO_FACTORS: ScenarioFactors[] = [
  {
    label: "Conservative",
    // Revenue multipliers
    arbitrage: 0.70,
    reservePrice: 0.65,
    reserveHours: 0.80,
    curtailment: 0.75,
    selfConsumption: 1.00,
    demandReduction: 1.00,
    gridUpgrade: 1.00,
    // OPEX rates — higher cost burden (conservative operator efficiency)
    fixedOMPctOfCapex:     1.25,
    insurancePctOfCapex:   0.50,
    emsSoftwarePctOfCapex: 0.25,
    variableOMEur_MWh:     1.50,
  },
  {
    label: "Base Case",
    // Revenue multipliers
    arbitrage: 1.00,
    reservePrice: 1.00,
    reserveHours: 1.00,
    curtailment: 1.00,
    selfConsumption: 1.00,
    demandReduction: 1.00,
    gridUpgrade: 1.00,
    // OPEX rates — mid-market research benchmark
    fixedOMPctOfCapex:     0.75,
    insurancePctOfCapex:   0.35,
    emsSoftwarePctOfCapex: 0.17,
    variableOMEur_MWh:     1.00,
  },
  {
    label: "Upside",
    // Revenue multipliers
    arbitrage: 1.20,
    reservePrice: 1.25,
    reserveHours: 1.05,
    curtailment: 1.15,
    selfConsumption: 1.00,
    demandReduction: 1.00,
    gridUpgrade: 1.00,
    // OPEX rates — efficient-operator assumption
    fixedOMPctOfCapex:     0.50,
    insurancePctOfCapex:   0.30,
    emsSoftwarePctOfCapex: 0.10,
    variableOMEur_MWh:     0.50,
  },
];

const SCENARIO_ASSUMPTION_TEXT: Record<string, string[]> = {
  Conservative: [
    "Arbitrage spread at 70% of entered value (lower price differentials)",
    "Reserve capacity prices at 65% of entered values (softer market conditions)",
    "Reserve eligible hours at 80% of entered values (less frequent procurement)",
    "Curtailment revenue at 75% of entered value",
    "Demand reduction and self-consumption savings unchanged (deterministic)",
    "CAPEX at Conservative rate (EUR/kWh) where scenario rates are active",
    "Grid capacity benefit unchanged — one-time capital offset, not varied across scenarios",
    "OPEX: fixed O&M 1.25%/yr · insurance 0.50%/yr · EMS/software 0.25%/yr · variable O&M €1.50/MWh (higher cost burden)",
    "VPP/aggregator fees are separate revenue deductions under Reserve Services — not in OPEX rates",
    "Battery augmentation costs (if enabled) are separate and not double-counted in OPEX",
  ],
  "Base Case": [
    "All revenue assumptions as entered by the user",
    "No market scenario adjustment applied",
    "CAPEX at Base rate (EUR/kWh) where scenario rates are active",
    "Grid capacity benefit at full PV calculation using project WACC",
    "OPEX: fixed O&M 0.75%/yr · insurance 0.35%/yr · EMS/software 0.17%/yr · variable O&M €1.00/MWh (mid-market benchmark)",
    "VPP/aggregator fees are separate revenue deductions under Reserve Services — not in OPEX rates",
    "Battery augmentation costs (if enabled) are separate and not double-counted in OPEX",
  ],
  Upside: [
    "Arbitrage spread at 120% of entered value (wider price differentials)",
    "Reserve capacity prices at 125% of entered values (stronger market conditions)",
    "Reserve eligible hours at 105% of entered values",
    "Curtailment revenue at 115% of entered value",
    "Demand reduction and self-consumption savings unchanged (deterministic)",
    "CAPEX at Upside rate (EUR/kWh) where scenario rates are active",
    "Grid capacity benefit unchanged — one-time capital offset, not varied across scenarios",
    "OPEX: fixed O&M 0.50%/yr · insurance 0.30%/yr · EMS/software 0.10%/yr · variable O&M €0.50/MWh (efficient-operator assumption)",
    "VPP/aggregator fees are separate revenue deductions under Reserve Services — not in OPEX rates",
    "Battery augmentation costs (if enabled) are separate and not double-counted in OPEX",
  ],
};

// ─── Internal Helpers ─────────────────────────────────────────────────────────

function safeDiv(n: number, d: number, fallback = 0): number {
  return d === 0 || !isFinite(d) ? fallback : n / d;
}

export function computeCapex(inputs: CapexInputs): number {
  if (inputs.useAllInOverride) return Math.max(0, inputs.allInCapexEur);
  const itemised =
    inputs.batteryEur +
    inputs.pcsEur +
    inputs.epcEur +
    inputs.bosEur +
    inputs.gridConnectionEur +
    inputs.engineeringEur +
    inputs.fireProtectionEur +
    inputs.otherCapexEur;
  return Math.max(0, itemised * (1 + inputs.contingencyPct / 100));
}

function computeUsableMWh(battery: BatteryInputs): number {
  return battery.ratedEnergyMWh * (battery.usableDoDPct / 100);
}

/** Capacity fraction at year t (compound calendar degradation with optional augmentation). */
function capacityFraction(battery: BatteryInputs, year: number): number {
  const floor = battery.endOfLifeCapacityPct / 100;
  const deg = battery.calendarDegradationPctPerYear / 100;
  if (battery.augmentationEnabled && year > battery.augmentationYear) {
    const yrs = year - battery.augmentationYear;
    return Math.max(floor, Math.pow(1 - deg, yrs));
  }
  return Math.max(floor, Math.pow(1 - deg, year));
}

/**
 * Annual throughput in MWh from battery-cycling energy streams: arbitrage,
 * self-consumption shifting, and EV energy shifting. Reserve activation
 * energy is added separately via reserveActivationThroughput at every call
 * site — it is NOT included here, to avoid double counting.
 * Kept consistent with the cycle-budget claims in computeAllocation.
 */
function arbitrageThroughput(inputs: IndustrialInputs, capFraction: number, dcEffectiveUsableMWh?: number): number {
  const { battery, revenue, site } = inputs;
  // For Data Centre: use post-ring-fencing commercially available energy.
  // Protected UPS/resilience energy must never enter arbitrage throughput.
  const usable = (dcEffectiveUsableMWh !== undefined ? dcEffectiveUsableMWh : computeUsableMWh(battery)) * capFraction;
  const rte = battery.roundTripEfficiencyPct / 100;
  const avail = battery.availabilityPct / 100;
  const arbCycles = revenue.arbitrageEnabled ? revenue.arbitrageCyclesPerYear : 0;
  const evShiftMWh = revenue.evChargingEnabled
    ? revenue.evAnnualChargingMWh * (revenue.evShiftableSharePct / 100)
    : 0;
  const scShiftMWh = revenue.selfConsumptionEnabled
    ? (site.solarAnnualMWh + site.windAnnualMWh) * (revenue.selfConsumptionImprovementPct / 100)
    : 0;
  const curtailMWh = revenue.curtailmentEnabled ? revenue.curtailmentMWhPerYear : 0;
  const extraCycles = usable > 0 ? (evShiftMWh + scShiftMWh + curtailMWh) / usable : 0;
  // Each cycle: charge usable/rte MWh in + discharge usable MWh out
  // throughput = (usable/rte + usable) × cycles × avail  [conservative total throughput]
  return usable * (1 + 1 / (rte > 0 ? rte : 1)) * (arbCycles + extraCycles) * avail;
}

function reserveActivationThroughput(revenue: RevenueInputs): number {
  return revenue.reserveServices
    .filter(s => s.enabled && s.activationEnergyEnabled)
    .reduce((sum, s) => sum + s.activationEnergyMWhPerYear, 0);
}

/**
 * Compute the shared-resource allocation for the entered configuration.
 * Power-based streams (peak shaving, EV buffering, reserve commitments) share
 * the rated MW; energy-based streams (arbitrage, self-consumption shifting,
 * EV energy shifting) share the annual cycle budget. When claims exceed the
 * budget, ALL claimants in that budget are scaled down proportionally and the
 * derate factor is reported — the same MW/MWh is never monetised twice.
 */
export function computeAllocation(inputs: IndustrialInputs): CapacityAllocation {
  const { battery, revenue, site } = inputs;
  const notes: string[] = [];
  const ratedKw = battery.ratedPowerMW * 1_000;
  const usable = computeUsableMWh(battery);

  // ── Data Centre ring-fencing (pre-commercial, hard boundary) ─────────────
  // Protected UPS/resilience energy and power are ring-fenced BEFORE any
  // commercial claim (peak shaving, arbitrage, reserve, VPP) is evaluated.
  // effectiveRatedKw and effectiveUsable are the battery ratings available
  // exclusively for commercial dispatch — the same MW/MWh cannot be counted
  // as both resilience reserve and commercial revenue.
  let effectiveRatedKw = ratedKw;
  let effectiveUsable = usable;
  let dataCentreRingfencing: CapacityAllocation["dataCentreRingfencing"];

  if (inputs.dataCentre) {
    const dc = inputs.dataCentre;

    // ── Topology cap ──────────────────────────────────────────────────────────
    // 2N (fully redundant) dedicates ~50% of capacity to the redundant path —
    // that capacity is never simultaneously available for commercial dispatch.
    // N+1 carries smaller overhead. N / none impose no topology-based reduction.
    const TOPOLOGY_CAP: Record<DataCentreInputs["upsTopology"], number> = {
      "2N": 0.40, "N+1": 0.70, "N": 1.0, "none": 1.0,
    };
    const topologyCapFraction = TOPOLOGY_CAP[dc.upsTopology];
    const declaredFraction = Math.max(0, Math.min(1, dc.commercialDispatchFraction));
    const effectiveFraction = Math.min(declaredFraction, topologyCapFraction);

    // ── Power ring-fence ──────────────────────────────────────────────────────
    // Hard power floor: ring-fence up to criticalLoadKw from the physical rating.
    const resiliencePowerKw = Math.min(dc.criticalLoadKw, ratedKw);

    // ── Energy ring-fence with existing-UPS offset (gap formula) ─────────────
    // Target: kW × minutes / 60 → kWh → /1000 → MWh.
    const targetResilienceEnergyMWh =
      (dc.criticalLoadKw * dc.minResilienceDurationMin) / 60 / 1_000;
    // Existing UPS battery already installed offsets part of the required energy.
    // Only the INCREMENTAL gap must be ring-fenced on the new BESS.
    // Power ring-fencing is unchanged — existing UPS provides runtime, not power rating.
    const existingUpsOffsetMWh = Math.min(
      dc.existingUpsCapacityKwh / 1_000,
      targetResilienceEnergyMWh,
    );
    const resilienceEnergyMWh = Math.max(0, targetResilienceEnergyMWh - existingUpsOffsetMWh);

    // ── Commercial capacity (post ring-fence, post topology cap) ──────────────
    effectiveRatedKw = Math.max(0, (ratedKw - resiliencePowerKw) * effectiveFraction);
    effectiveUsable  = Math.max(0, (usable - resilienceEnergyMWh) * effectiveFraction);

    dataCentreRingfencing = {
      resiliencePowerKw,
      targetResilienceEnergyMWh,
      existingUpsOffsetMWh,
      resilienceEnergyMWh,
      topologyCapFraction,
      effectiveFraction,
      commercialDispatchFraction: effectiveFraction,
      effectivePowerKw: effectiveRatedKw,
      effectiveEnergyMWh: effectiveUsable,
    };

    // ── Ring-fencing summary note ─────────────────────────────────────────────
    const offsetNote = existingUpsOffsetMWh > 0
      ? ` (${(targetResilienceEnergyMWh * 1_000).toFixed(0)} kWh target minus ${(existingUpsOffsetMWh * 1_000).toFixed(0)} kWh covered by existing UPS)`
      : "";
    notes.push(
      `Data Centre ring-fencing: ${resiliencePowerKw.toFixed(0)} kW / ${(resilienceEnergyMWh * 1_000).toFixed(0)} kWh protected${offsetNote}. ` +
      `${(effectiveFraction * 100).toFixed(0)}% of remaining ${(ratedKw - resiliencePowerKw).toFixed(0)} kW / ${((usable - resilienceEnergyMWh) * 1_000).toFixed(0)} kWh = ` +
      `${effectiveRatedKw.toFixed(0)} kW / ${(effectiveUsable * 1_000).toFixed(0)} kWh available for commercial dispatch. Protected capacity is never counted as commercial revenue.`,
    );

    // ── Topology cap note (when topology tightens the user-declared fraction) ─
    if (effectiveFraction < declaredFraction) {
      notes.push(
        `UPS topology ${dc.upsTopology}: commercial dispatch fraction capped at ${(topologyCapFraction * 100).toFixed(0)}% ` +
        `(you declared ${(declaredFraction * 100).toFixed(0)}%). The ${dc.upsTopology} redundancy architecture ` +
        `reserves capacity that cannot be simultaneously dispatched commercially.`,
      );
    }

    // ── Backup generator bridge-duration plausibility ─────────────────────────
    const generatorCoversLoad   = dc.backupGeneratorKw >= dc.criticalLoadKw;
    const generatorPartialCover = dc.backupGeneratorKw > 0 && dc.backupGeneratorKw < dc.criticalLoadKw;
    if (dc.backupGeneratorKw === 0 && dc.minResilienceDurationMin < 30) {
      notes.push(
        `WARNING — No backup generator declared (0 kW). Without a generator the BESS bridge must sustain ` +
        `the critical load until the grid is restored, which may take hours. ` +
        `A bridge of ${dc.minResilienceDurationMin} min is likely insufficient for a no-generator site — ` +
        `increase minResilienceDurationMin or confirm a guaranteed grid-restoration time.`,
      );
    } else if (generatorCoversLoad && dc.minResilienceDurationMin > 2) {
      notes.push(
        `Generator (${dc.backupGeneratorKw.toFixed(0)} kW) covers the full critical load (${dc.criticalLoadKw.toFixed(0)} kW). ` +
        `Auto-transfer is typically 10–30 s; a declared bridge of ${dc.minResilienceDurationMin} min is conservative ` +
        `and increases ring-fenced energy (reducing commercial headroom). ` +
        `Consider whether this is intentional or can be shortened.`,
      );
    } else if (generatorPartialCover) {
      notes.push(
        `Generator (${dc.backupGeneratorKw.toFixed(0)} kW) partially covers the critical load (${dc.criticalLoadKw.toFixed(0)} kW). ` +
        `Ring-fencing is applied to the full declared critical load — verify that the ring-fenced power ` +
        `(${resiliencePowerKw.toFixed(0)} kW) correctly reflects the load the generator cannot supply.`,
      );
    }
  }

  // ── Power budget ──
  // Grid-capacity treatment is a one-time capital benefit at Year 0, not a
  // recurring annual revenue that claims battery power. Only demand-charge
  // peak-reduction contributes to the power budget; grid capacity is excluded.
  // For Data Centre: uses effectiveRatedKw (commercial dispatch rating only).
  const peakShaveNeeded = revenue.peakReductionEnabled;
  const peakShavingKw = peakShaveNeeded
    ? Math.min(revenue.reduciblePeakKw, effectiveRatedKw)
    : 0;
  const evBufferKw = revenue.evChargingEnabled
    ? Math.min(revenue.evPeakBufferKw, effectiveRatedKw)
    : 0;
  const reserveCommittedKw =
    revenue.reserveServices.filter(s => s.enabled).reduce((s, x) => s + x.committedMW, 0) * 1_000;
  const powerClaimedKw = peakShavingKw + evBufferKw + reserveCommittedKw;
  const powerOversubscribed = powerClaimedKw > effectiveRatedKw;
  const powerDerateFactor = powerOversubscribed ? effectiveRatedKw / powerClaimedKw : 1.0;
  if (powerOversubscribed) {
    notes.push(
      `Power-based streams claim ${Math.round(powerClaimedKw)} kW against a ${Math.round(effectiveRatedKw)} kW commercial capacity — all power-based revenues derated ×${powerDerateFactor.toFixed(2)} to prevent double-counting the same inverter capacity.`,
    );
  }

  // ── Demand-charge budget ──
  // Peak shaving and EV buffering both monetise a reduction of the SAME
  // site-meter peak at the same demand charge. Combined monetisable kW cannot
  // exceed the site peak demand itself.
  const demandChargeCapKw = site.peakDemandKw;
  const demandChargeClaimedKw = peakShavingKw + evBufferKw;
  const demandChargeOversubscribed = demandChargeClaimedKw > demandChargeCapKw;
  const demandChargeDerateFactor = demandChargeOversubscribed
    ? demandChargeCapKw / Math.max(1e-9, demandChargeClaimedKw)
    : 1.0;
  if (demandChargeOversubscribed) {
    notes.push(
      `Peak shaving (${Math.round(peakShavingKw)} kW) and EV buffering (${Math.round(evBufferKw)} kW) together claim more demand-charge reduction than the site's ${Math.round(demandChargeCapKw)} kW metered peak — both derated ×${demandChargeDerateFactor.toFixed(2)}; the same avoided kW is never paid twice.`,
    );
  }

  // ── Cycle budget ──
  // For Data Centre: cycle claims use effectiveUsable (commercial MWh only).
  // Ring-fenced resilience energy is never in the cycle budget.
  const cycleBudgetPerYear = battery.maxCyclesPerYear;
  const arbitrageCyclesClaimed = revenue.arbitrageEnabled ? revenue.arbitrageCyclesPerYear : 0;
  const totalRenewableMWh = site.solarAnnualMWh + site.windAnnualMWh;
  const scShiftMWh = revenue.selfConsumptionEnabled
    ? totalRenewableMWh * (revenue.selfConsumptionImprovementPct / 100)
    : 0;
  const selfConsumptionCyclesClaimed = effectiveUsable > 0 ? scShiftMWh / effectiveUsable : 0;
  const evShiftMWh = revenue.evChargingEnabled
    ? revenue.evAnnualChargingMWh * (revenue.evShiftableSharePct / 100)
    : 0;
  const evShiftCyclesClaimed = effectiveUsable > 0 ? evShiftMWh / effectiveUsable : 0;
  const curtailmentCyclesClaimed =
    revenue.curtailmentEnabled && effectiveUsable > 0 ? revenue.curtailmentMWhPerYear / effectiveUsable : 0;
  const reserveActivationMWh = revenue.reserveServices
    .filter(s => s.enabled && s.activationEnergyEnabled)
    .reduce((s, x) => s + x.activationEnergyMWhPerYear, 0);
  const reserveActivationCyclesClaimed = effectiveUsable > 0 ? reserveActivationMWh / effectiveUsable : 0;

  // ── Reserve/market time-partition (enforced, not warning-only) ──
  // While capacity is committed to a reserve product it must hold SOC headroom
  // and cannot cycle for market streams. The fraction of battery-hours
  // committed is: Σ (committed MW / effective commercial MW) × (eligible hours / 8760).
  // Market cycling (arbitrage, self-consumption, EV shift, curtailment) only
  // has access to the remaining, non-committed cycle budget.
  const reserveOverlapFraction = Math.min(1, revenue.reserveServices
    .filter(s => s.enabled)
    .reduce((sum, s) =>
      sum + Math.min(1, (s.committedMW * 1_000) / Math.max(1e-9, effectiveRatedKw)) * (s.eligibleHoursPerYear / 8760), 0));

  const marketCyclesClaimed =
    arbitrageCyclesClaimed + selfConsumptionCyclesClaimed + evShiftCyclesClaimed + curtailmentCyclesClaimed;
  const activationDerateFactor =
    reserveActivationCyclesClaimed > cycleBudgetPerYear
      ? cycleBudgetPerYear / reserveActivationCyclesClaimed
      : 1.0;
  const marketCycleBudgetPerYear = Math.max(
    0,
    Math.min(
      cycleBudgetPerYear * (1 - reserveOverlapFraction),
      cycleBudgetPerYear - Math.min(reserveActivationCyclesClaimed, cycleBudgetPerYear),
    ),
  );
  const energyDerateFactor =
    marketCyclesClaimed > marketCycleBudgetPerYear
      ? marketCycleBudgetPerYear / Math.max(1e-9, marketCyclesClaimed)
      : 1.0;
  const cyclesClaimed = marketCyclesClaimed + reserveActivationCyclesClaimed;
  const cyclesOversubscribed = energyDerateFactor < 1 || activationDerateFactor < 1;
  if (reserveOverlapFraction > 0 && energyDerateFactor < 1) {
    notes.push(
      `Reserve commitments occupy ${(reserveOverlapFraction * 100).toFixed(0)}% of battery-hours (SOC held for activation, not tradeable) — market cycling budget reduced to ${Math.round(marketCycleBudgetPerYear)} of ${cycleBudgetPerYear} cycles/yr. This is enforced in the revenue model, not just warned about.`,
    );
  }
  if (cyclesOversubscribed) {
    notes.push(
      `Energy-based streams claim ${Math.round(marketCyclesClaimed)} equivalent cycles/yr against an available market budget of ${Math.round(marketCycleBudgetPerYear)} cycles — all energy-based revenues derated ×${energyDerateFactor.toFixed(2)}; the same stored MWh is never sold to two streams.`,
    );
  }

  return {
    ratedPowerMW: battery.ratedPowerMW,
    peakShavingKw, evBufferKw, reserveCommittedKw,
    powerClaimedKw, powerOversubscribed, powerDerateFactor,
    demandChargeClaimedKw, demandChargeCapKw, demandChargeOversubscribed, demandChargeDerateFactor,
    cycleBudgetPerYear, arbitrageCyclesClaimed, selfConsumptionCyclesClaimed,
    evShiftCyclesClaimed, curtailmentCyclesClaimed, reserveActivationCyclesClaimed,
    reserveOverlapFraction, marketCycleBudgetPerYear, activationDerateFactor,
    cyclesClaimed, cyclesOversubscribed, energyDerateFactor,
    dataCentreRingfencing,
    notes,
  };
}

/** Revenue breakdown for Year 1 at a given set of scenario factors. */
function computeRevenueY1(
  inputs: IndustrialInputs,
  factors: ScenarioFactors,
  capFraction = 1.0,
  allocation?: CapacityAllocation,
): RevenueBreakdown {
  const { battery, revenue, site } = inputs;
  const alloc = allocation ?? computeAllocation(inputs);
  const pDerate = alloc.powerDerateFactor;
  const eDerate = alloc.energyDerateFactor;
  const dDerate = alloc.demandChargeDerateFactor;

  // For Data Centre: use post-ring-fencing commercially available energy (effectiveEnergyMWh).
  // Protected UPS/resilience energy must never enter arbitrage or throughput calculations.
  const dcRingfencing = alloc.dataCentreRingfencing;
  const usable = (dcRingfencing ? dcRingfencing.effectiveEnergyMWh : computeUsableMWh(battery)) * capFraction;
  const rte = battery.roundTripEfficiencyPct / 100;
  const avail = battery.availabilityPct / 100;

  // For Data Centre: use scenario-specific arbitrage spread when configured.
  // Conservative/Base/Upside multipliers from ScenarioFactors still apply on top.
  // Non-DC archetypes always use the global revenue.arbitrageDiffEur_kWh input.
  const dcScenarioRates = inputs.dataCentre?.arbitrageScenarioRates;
  const arbitrageDiff = dcScenarioRates
    ? (factors.label === "Conservative" ? dcScenarioRates.conservative
      : factors.label === "Upside" ? dcScenarioRates.upside
      : dcScenarioRates.base)
    : revenue.arbitrageDiffEur_kWh;

  // 1. Arbitrage — market-facing, scales with usable energy; shares the cycle budget
  const arbitrageEur = revenue.arbitrageEnabled
    ? usable * rte * revenue.arbitrageCyclesPerYear * arbitrageDiff * 1_000 * avail * factors.arbitrage * eDerate
    : 0;

  // 2. Peak demand reduction — deterministic, power-based (kW × EUR/kW/month × 12); shares the power budget
  const peakReductionEur = revenue.peakReductionEnabled
    ? Math.min(revenue.reduciblePeakKw, battery.ratedPowerMW * 1_000) *
      revenue.demandChargeEur_kW_month *
      12 *
      factors.demandReduction *
      pDerate *
      dDerate
    : 0;

  // 3. Grid capacity benefit — one-time capital offset at Year 0.
  // This is NOT annual revenue; computeGridCapitalBenefit() handles the PV
  // calculation. We keep the field in RevenueBreakdown for transparency
  // (the UI shows it in the economics bridge) but set it to zero here so
  // it never enters the annual revenue stack or the payback numerator.
  const gridUpgradeDeferralEur = 0;

  // 4. Solar/wind self-consumption — deterministic (generation is predictable);
  //    stored energy passes through the battery, so RTE losses apply, and the
  //    stream shares the cycle budget with arbitrage / EV shifting.
  const totalRenewableMWh = site.solarAnnualMWh + site.windAnnualMWh;
  const selfConsumptionEur =
    revenue.selfConsumptionEnabled && totalRenewableMWh > 0
      ? totalRenewableMWh *
        (revenue.selfConsumptionImprovementPct / 100) *
        rte * // round-trip loss on stored energy
        1_000 * // MWh → kWh
        Math.max(0, revenue.gridPurchasePriceEur_kWh - revenue.exportRateEur_kWh) *
        avail *
        factors.selfConsumption *
        eDerate
      : 0;

  // 5. Curtailment reduction — market/site dependent
  const curtailmentEur = revenue.curtailmentEnabled
    // Absorbing curtailed energy cycles the battery: shares the cycle-budget derate.
    ? revenue.curtailmentMWhPerYear * revenue.curtailmentValueEur_MWh * avail * factors.curtailment * eDerate
    : 0;

  // 5b. EV charging optimisation — two components, each tied to a shared budget:
  //     (a) energy shifting: shiftable charging MWh moved to cheap hours at the
  //         arbitrage spread, net of RTE (cycle budget, market-facing);
  //     (b) peak buffering: buffered charger kW valued at the demand charge
  //         (power budget, deterministic) — only when peak shaving is NOT
  //         already claiming the same kW reduction value stream.
  const evShiftMWh = revenue.evChargingEnabled
    ? revenue.evAnnualChargingMWh * (revenue.evShiftableSharePct / 100)
    : 0;
  const evShiftEur = revenue.evChargingEnabled
    ? evShiftMWh * rte * revenue.arbitrageDiffEur_kWh * 1_000 * avail * factors.arbitrage * eDerate
    : 0;
  const evBufferEur = revenue.evChargingEnabled
    ? Math.min(revenue.evPeakBufferKw, battery.ratedPowerMW * 1_000) *
      revenue.demandChargeEur_kW_month * 12 * pDerate * dDerate
    : 0;
  const evChargingEur = evShiftEur + evBufferEur;

  // 5c. Resilience — OPTIONAL customer-declared value, passed through verbatim.
  //     The engine never invents an outage value; it is excluded from
  //     market-scenario scaling (it is not a market revenue).
  const resilienceEur = revenue.resilienceEnabled
    ? Math.max(0, revenue.resilienceValueEur_year)
    : 0;

  // 6. Reserve services — capacity price-based (EUR/MW,h × eligible hours)
  const reserveByProduct: Record<string, number> = {};
  let reserveTotalEur = 0;
  for (const svc of revenue.reserveServices) {
    if (!svc.enabled) continue;
    const eligMW = svc.committedMW * (svc.eligibleCapacityPct / 100);
    const adjPrice = svc.capacityPriceEur_MW_h * factors.reservePrice;
    const adjHours = svc.eligibleHoursPerYear * factors.reserveHours;
    const netShare = 1 - svc.aggregatorSharePct / 100;
    // Reserve commitments share the power budget with peak shaving / EV buffering.
    const capacityRev = eligMW * adjPrice * adjHours * netShare * pDerate;
    const activationRev =
      svc.activationEnergyEnabled
        // Activation energy cycles the battery, so it is capped by the cycle budget.
        ? svc.activationEnergyMWhPerYear * svc.activationEnergyRevenueEur_MWh * netShare * alloc.activationDerateFactor
        : 0;
    const total = capacityRev + activationRev;
    reserveByProduct[svc.product] = total;
    reserveTotalEur += total;
  }

  const totalEur =
    arbitrageEur +
    peakReductionEur +
    gridUpgradeDeferralEur +
    selfConsumptionEur +
    curtailmentEur +
    evChargingEur +
    resilienceEur +
    reserveTotalEur;

  return {
    arbitrageEur,
    peakReductionEur,
    gridUpgradeDeferralEur,
    selfConsumptionEur,
    curtailmentEur,
    evShiftEur,
    evBufferEur,
    evChargingEur,
    resilienceEur,
    reserveByProduct,
    reserveTotalEur,
    totalEur,
  };
}

/**
 * Compute annual operating expenditure for one scenario year using the
 * research-backed rates embedded in ScenarioFactors.
 *
 * Excludes:
 *  - Battery augmentation  (inputs.battery.augmentationCostEur, applied at augmentationYear)
 *  - Decommissioning / residual value (inputs.opex.*, applied at project end)
 *  - VPP/aggregator fees (revenue deduction under Reserve Services, not an OPEX line)
 */
function computeOpex(
  totalCapex: number,
  throughputMWh: number,
  factors: ScenarioFactors,
): number {
  const fixedOM   = (factors.fixedOMPctOfCapex   / 100) * totalCapex;
  const insurance = (factors.insurancePctOfCapex / 100) * totalCapex;
  const ems       = (factors.emsSoftwarePctOfCapex / 100) * totalCapex;
  return fixedOM + factors.variableOMEur_MWh * throughputMWh + ems + insurance;
}

/**
 * Compute the one-time grid-capacity capital benefit that offsets CAPEX.
 *
 *   none               → 0
 *   avoided_permanently → full deferredUpgradeCostEur
 *   deferred_n_years   → cost × (1 − 1/(1+r)^N)   [PV of future spend at WACC]
 *   scope_reduced       → max(0, deferredUpgradeCostEur − reducedUpgradeCostEur)
 *
 * No power-derate is applied: the benefit is binary (the grid upgrade cost is
 * either avoided/reduced/deferred or it is not), not proportional to battery
 * dispatch. This matches financial benchmark practice exactly.
 */
export function computeGridCapitalBenefit(
  revenue: RevenueInputs,
  discountRatePct: number,
): number {
  const cost = Math.max(0, revenue.deferredUpgradeCostEur);
  const r = discountRatePct / 100;
  switch (revenue.gridCapacityTreatment) {
    case "none":
      return 0;
    case "avoided_permanently":
      return cost;
    case "deferred_n_years": {
      const N = Math.max(1, revenue.deferralYears);
      return cost * (1 - 1 / Math.pow(1 + r, N));
    }
    case "scope_reduced":
      return Math.max(0, cost - Math.max(0, revenue.reducedUpgradeCostEur));
    default:
      return 0;
  }
}

/**
 * Derive per-scenario CAPEX from scenario rates when present.
 * Returns [conservativeCapex, baseCapex, upsideCapex].
 * Falls back to [base, base, base] when no scenario rates are configured.
 */
function computeScenarioCapex(inputs: IndustrialInputs): [number, number, number] {
  const base = computeCapex(inputs.capex);
  const rates = inputs.capex.capexScenarioRates;
  if (!rates) return [base, base, base];
  const mwh = inputs.battery.ratedEnergyMWh;
  const cons = Math.round(mwh * 1_000 * rates.conservative);
  const bse  = Math.round(mwh * 1_000 * rates.base);
  const upsd = Math.round(mwh * 1_000 * rates.upside);
  return [cons, bse, upsd];
}

/** Unlevered project IRR via bisection (200 iterations, convergence to €1). */
function computeIRR(cashFlows: number[]): number | null {
  if (!cashFlows.some(cf => cf < 0) || !cashFlows.some(cf => cf > 0)) return null;
  const npvAt = (rate: number) =>
    cashFlows.reduce((s, cf, t) => s + cf / Math.pow(1 + rate, t), 0);
  // Search in two ranges; try wider if sign change not found in first
  const ranges: [number, number][] = [[-0.99, 3.0], [-0.99, 10.0]];
  for (const [lo0, hi0] of ranges) {
    let lo = lo0, hi = hi0;
    if (npvAt(lo) * npvAt(hi) > 0) continue;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      const nm = npvAt(mid);
      if (Math.abs(nm) < 1 || hi - lo < 1e-8) return mid;
      npvAt(lo) * nm < 0 ? (hi = mid) : (lo = mid);
    }
    return (lo + hi) / 2;
  }
  return null;
}

function computeNPV(cashFlows: number[], rate: number): number {
  const r = rate / 100;
  if (Math.abs(r) < 1e-9) return cashFlows.reduce((a, b) => a + b, 0);
  return cashFlows.reduce((s, cf, t) => s + cf / Math.pow(1 + r, t), 0);
}

function computeSimplePayback(capex: number, annualNet: number): number | null {
  return annualNet > 0 ? safeDiv(capex, annualNet) : null;
}

function computeDiscountedPayback(yearlyData: YearlyData[]): number | null {
  for (const yd of yearlyData) {
    if (yd.cumulativePVEur >= 0) return yd.year;
  }
  return null;
}

/** Build full year-by-year financial model for one scenario. */
function buildYearlyData(
  inputs: IndustrialInputs,
  totalCapex: number,
  factors: ScenarioFactors,
  allocation: CapacityAllocation,
  gridCapitalBenefitEur: number,
): YearlyData[] {
  const horizon = Math.max(1, inputs.financing.projectHorizonYears);
  const wacc = inputs.financing.discountRatePct / 100;
  const data: YearlyData[] = [];

  // Year 1 base metrics (for energy-scaling)
  const revenueY1 = computeRevenueY1(inputs, factors, 1.0, allocation);
  // For Data Centre: throughput uses post-ring-fencing effective energy only.
  const dcEffectiveUsableMWh = allocation.dataCentreRingfencing?.effectiveEnergyMWh;
  const throughputY1 =
    arbitrageThroughput(inputs, 1.0, dcEffectiveUsableMWh) +
    reserveActivationThroughput(inputs.revenue);
  const opexY1 = computeOpex(totalCapex, throughputY1, factors);
  const usableY1 = computeUsableMWh(inputs.battery);

  // Year-0 starting point includes the one-time grid capital benefit as an
  // offset to CAPEX (recognised at t=0, same as the capital outlay).
  let cumCashFlow = -totalCapex + gridCapitalBenefitEur;
  let cumPV = -totalCapex + gridCapitalBenefitEur;

  for (let yr = 1; yr <= horizon; yr++) {
    const capFrac = capacityFraction(inputs.battery, yr);
    const usable = usableY1 * capFrac;

    // Scale energy-dependent revenues by capacity fraction
    // Power-dependent (demand reduction, reserve markets) are NOT scaled
    const scaledRev: RevenueBreakdown = {
      arbitrageEur: revenueY1.arbitrageEur * capFrac,
      peakReductionEur: revenueY1.peakReductionEur,       // power-based
      gridUpgradeDeferralEur: revenueY1.gridUpgradeDeferralEur, // amortised fixed
      selfConsumptionEur: revenueY1.selfConsumptionEur * capFrac,
      curtailmentEur: revenueY1.curtailmentEur * capFrac, // cycles the battery → scales with usable capacity
      evShiftEur: revenueY1.evShiftEur * capFrac,         // energy-based, scales with usable capacity
      evBufferEur: revenueY1.evBufferEur,                 // power/demand-charge-based, flat
      evChargingEur: revenueY1.evShiftEur * capFrac + revenueY1.evBufferEur,
      resilienceEur: revenueY1.resilienceEur,             // customer-declared, fixed
      reserveByProduct: Object.fromEntries(
        Object.entries(revenueY1.reserveByProduct).map(([k, v]) => [k, v]), // power-based
      ),
      reserveTotalEur: revenueY1.reserveTotalEur,         // power-based
      totalEur: 0,
    };
    scaledRev.totalEur =
      scaledRev.arbitrageEur +
      scaledRev.peakReductionEur +
      scaledRev.gridUpgradeDeferralEur +
      scaledRev.selfConsumptionEur +
      scaledRev.curtailmentEur +
      scaledRev.evChargingEur +
      scaledRev.resilienceEur +
      scaledRev.reserveTotalEur;

    const throughput =
      arbitrageThroughput(inputs, capFrac, dcEffectiveUsableMWh) +
      reserveActivationThroughput(inputs.revenue);
    const opex = computeOpex(totalCapex, throughput, factors);
    const net = scaledRev.totalEur - opex;

    let cf = net;
    // Augmentation cost in year T
    if (inputs.battery.augmentationEnabled && yr === inputs.battery.augmentationYear) {
      cf -= inputs.battery.augmentationCostEur;
    }
    // Terminal adjustments in final year
    if (yr === horizon) {
      cf += inputs.opex.residualValueEur - inputs.opex.decommissioningEur;
    }

    cumCashFlow += cf;
    cumPV += cf / Math.pow(1 + wacc, yr);

    const equivCycles = usable > 0 ? safeDiv(throughput / 2, usable) : 0;

    data.push({
      year: yr,
      capacityMWh: usable,
      capacityFraction: capFrac,
      grossRevenueEur: scaledRev.totalEur,
      opexEur: opex,
      netBenefitEur: net,
      cashFlowEur: cf,
      cumulativeCashFlowEur: cumCashFlow,
      cumulativePVEur: cumPV,
      annualThroughputMWh: throughput,
      equivalentFullCycles: equivCycles,
    });
  }
  return data;
}

function buildScenario(
  inputs: IndustrialInputs,
  totalCapex: number,
  factors: ScenarioFactors,
  allocation: CapacityAllocation,
  gridCapitalBenefitEur: number,
): ScenarioOutput {
  const yearlyData = buildYearlyData(inputs, totalCapex, factors, allocation, gridCapitalBenefitEur);

  // IRR cash flow series: Year 0 = net of CAPEX and one-time grid capital
  // benefit (recognised at t=0 as a capital offset, not annual revenue).
  const cfSeries = [-totalCapex + gridCapitalBenefitEur, ...yearlyData.map(yd => yd.cashFlowEur)];
  const npvEur = computeNPV(cfSeries, inputs.financing.discountRatePct);
  const irrRaw = computeIRR(cfSeries);
  const irrPct = irrRaw !== null ? irrRaw * 100 : null;

  const revenueY1 = computeRevenueY1(inputs, factors, 1.0, allocation);
  const dcEffUsableMWh = allocation.dataCentreRingfencing?.effectiveEnergyMWh;
  const throughputY1 =
    arbitrageThroughput(inputs, 1.0, dcEffUsableMWh) +
    reserveActivationThroughput(inputs.revenue);
  const opexY1 = computeOpex(totalCapex, throughputY1, factors);
  const netY1 = revenueY1.totalEur - opexY1;

  // Net economic investment = CAPEX minus one-time grid capital benefit.
  // Simple payback is on net investment (benchmark-standard practice).
  const netInvestmentEur = Math.max(0, totalCapex - gridCapitalBenefitEur);

  // Expose the individual OPEX components for UI display and transparency.
  const fixedOMEurY1   = (factors.fixedOMPctOfCapex   / 100) * totalCapex;
  const insuranceEurY1 = (factors.insurancePctOfCapex / 100) * totalCapex;
  const emsEurY1       = (factors.emsSoftwarePctOfCapex / 100) * totalCapex;
  const varOMEurY1     = factors.variableOMEur_MWh * throughputY1;

  return {
    label: factors.label,
    totalCapexEur: totalCapex,
    gridCapitalBenefitEur,
    netInvestmentEur,
    revenueY1,
    annualOpexEurY1: opexY1,
    annualNetBenefitEurY1: netY1,
    simplePaybackYears: netY1 > 0 ? netInvestmentEur / netY1 : null,
    discountedPaybackYears: computeDiscountedPayback(yearlyData),
    npvEur,
    irrPct,
    yearlyData,
    scenarioAssumptions: SCENARIO_ASSUMPTION_TEXT[factors.label] ?? [],
    opexRates: {
      fixedOMPctOfCapex:     factors.fixedOMPctOfCapex,
      insurancePctOfCapex:   factors.insurancePctOfCapex,
      emsSoftwarePctOfCapex: factors.emsSoftwarePctOfCapex,
      variableOMEur_MWh:     factors.variableOMEur_MWh,
      fixedOMEurY1,
      insuranceEurY1,
      emsSoftwareEurY1: emsEurY1,
      variableOMEurY1:  varOMEurY1,
    },
  };
}

// ─── Bankability Score ────────────────────────────────────────────────────────

function computeBankabilityScore(
  inputs: IndustrialInputs,
  baseScenario: ScenarioOutput,
): BankabilityScore {
  const rev = baseScenario.revenueY1;
  const wacc = inputs.financing.discountRatePct;
  const irrPct = baseScenario.irrPct;

  // 1. Revenue Diversification (max 20)
  const streams = [
    inputs.revenue.arbitrageEnabled,
    inputs.revenue.peakReductionEnabled,
    inputs.revenue.gridCapacityTreatment !== "none",
    inputs.revenue.selfConsumptionEnabled,
    inputs.revenue.curtailmentEnabled,
    inputs.revenue.reserveServices.some(s => s.enabled),
  ].filter(Boolean).length;
  const divScore = streams <= 1 ? 5 : streams === 2 ? 10 : streams === 3 ? 15 : 20;
  const divNote = `${streams} distinct revenue stream${streams === 1 ? "" : "s"} active`;

  // 2. Ancillary Market Dependence (max 20) — lower dependence = higher score
  const reservePct =
    rev.totalEur > 0 ? (rev.reserveTotalEur / rev.totalEur) * 100 : 0;
  const ancScore =
    reservePct < 20 ? 20 : reservePct < 40 ? 17 : reservePct < 60 ? 12 : reservePct < 75 ? 6 : 0;
  const ancNote = `${reservePct.toFixed(0)}% of Year-1 revenue from reserve markets`;

  // 3. Financial Return vs WACC (max 25)
  const spread = irrPct !== null ? irrPct - wacc : -100;
  const finScore =
    spread > 10 ? 25 : spread > 5 ? 20 : spread > 0 ? 13 : spread > -5 ? 5 : 0;
  const finNote =
    irrPct !== null
      ? `Project IRR ${irrPct.toFixed(1)}% vs WACC ${wacc.toFixed(1)}% (spread ${spread > 0 ? "+" : ""}${spread.toFixed(1)} pp)`
      : "IRR could not be computed — verify revenue and cost inputs";

  // 4. Utilization & Cycling (max 15)
  // For Data Centre: use post-ring-fencing effective energy for throughput and cycle ratio.
  const _allocForBank = computeAllocation(inputs);
  const _dcEffBankMWh = _allocForBank.dataCentreRingfencing?.effectiveEnergyMWh;
  const usable = _dcEffBankMWh ?? computeUsableMWh(inputs.battery);
  const throughputY1 =
    arbitrageThroughput(inputs, 1.0, _dcEffBankMWh) +
    reserveActivationThroughput(inputs.revenue);
  const equivCyclesY1 = usable > 0 ? safeDiv(throughputY1 / 2, usable) : 0;
  const cyclesOk = equivCyclesY1 <= inputs.battery.maxCyclesPerYear;
  const utilScore =
    cyclesOk && inputs.battery.availabilityPct >= 95
      ? 15
      : cyclesOk
      ? 10
      : 5;
  const utilNote = `${equivCyclesY1.toFixed(0)} modeled cycles/yr vs ${inputs.battery.maxCyclesPerYear} limit; ${inputs.battery.availabilityPct}% availability`;

  // 5. Data Completeness (max 10)
  let dataScore = 0;
  if (!inputs.capex.useAllInOverride) dataScore += 4; // itemised CAPEX
  if (inputs.site.solarAnnualMWh > 0 || inputs.site.windAnnualMWh > 0) dataScore += 2;
  if (inputs.opex.decommissioningEur > 0 || inputs.opex.residualValueEur > 0) dataScore += 2;
  if (inputs.financing.corporateTaxRatePct > 0) dataScore += 1;
  if (inputs.site.contractedCapacityKw > 0) dataScore += 1;
  dataScore = Math.min(10, dataScore);
  const dataNote = `${dataScore}/10 optional data quality indicators provided`;

  // 6. Grid & Site Certainty (max 10)
  let gridScore = 0;
  if (inputs.site.contractedCapacityKw > 0) gridScore += 3;
  if (inputs.site.networkDemandChargeEur_kW_month > 0) gridScore += 3;
  if (inputs.site.energyTariffEur_kWh > 0) gridScore += 2;
  if (inputs.site.operatingHoursPerYear > 0 && inputs.site.operatingHoursPerYear < 8760) gridScore += 2; // confirmed (not default)
  gridScore = Math.min(10, gridScore);
  const gridNote = `${gridScore}/10 site/grid certainty indicators confirmed`;

  const overall = divScore + ancScore + finScore + utilScore + dataScore + gridScore;
  const grade =
    overall >= 80 ? "A" : overall >= 65 ? "B" : overall >= 50 ? "C" : overall >= 35 ? "D" : "F";
  const gradeLabel =
    grade === "A"
      ? "Bankable"
      : grade === "B"
      ? "Conditionally Bankable"
      : grade === "C"
      ? "Marginal — Requires Improvement"
      : grade === "D"
      ? "Challenging — Major Risks Present"
      : "Not Bankable as Modeled";

  return {
    overall,
    grade,
    gradeLabel,
    components: {
      revenueDiversification: { score: divScore, max: 20, note: divNote },
      ancillaryDependence:    { score: ancScore, max: 20, note: ancNote },
      financialReturn:        { score: finScore, max: 25, note: finNote },
      utilization:            { score: utilScore, max: 15, note: utilNote },
      dataCompleteness:       { score: dataScore, max: 10, note: dataNote },
      gridSiteCertainty:      { score: gridScore, max: 10, note: gridNote },
    },
  };
}

// ─── Optimal Sizing ───────────────────────────────────────────────────────────

function buildSizingCandidates(
  inputs: IndustrialInputs,
  totalCapex: number,
  gridCapitalBenefitEur: number,
): SizingCandidate[] {
  const durationH =
    inputs.battery.ratedPowerMW > 0
      ? safeDiv(inputs.battery.ratedEnergyMWh, inputs.battery.ratedPowerMW)
      : 4;
  const baseMW = inputs.battery.ratedPowerMW;
  const contractedMW = inputs.site.contractedCapacityKw / 1_000;

  return [0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(f => {
    const scaledMW = Math.max(0.1, baseMW * f);
    const scaledMWh = scaledMW * durationH;
    const scaledCapex = totalCapex * f; // linear scaling assumption
    const scaledInputs: IndustrialInputs = {
      ...inputs,
      battery: {
        ...inputs.battery,
        ratedPowerMW: scaledMW,
        ratedEnergyMWh: scaledMWh,
      },
      capex: {
        ...inputs.capex,
        useAllInOverride: true,
        allInCapexEur: scaledCapex,
        capexScenarioRates: null, // sizing uses linear-scaled capex, not archetype rates
      },
      revenue: {
        ...inputs.revenue,
        reduciblePeakKw: Math.min(
          inputs.revenue.reduciblePeakKw * f,
          inputs.site.peakDemandKw,
        ),
        evPeakBufferKw: Math.min(
          inputs.revenue.evPeakBufferKw * f,
          inputs.revenue.evChargerCapacityKw,
        ),
        reserveServices: inputs.revenue.reserveServices.map(s => ({
          ...s,
          committedMW: Math.max(0, s.committedMW * f),
        })),
      },
    };
    // Grid capital benefit is a fixed grid connection cost — it does NOT scale
    // linearly with battery size. Eligibility is evaluated in two stages:
    //
    // Stage 1 (DC-specific): for Data Centre candidates, the benefit is only
    // granted when the candidate retains meaningful commercial power after all
    // ring-fencing and topology constraints.
    //
    // Stage 2 (universal): for ALL archetypes, the benefit is only granted when
    // the candidate's effective peak-reduction capability is sufficient to keep
    // the modelled site peak at or below the contracted grid connection. If the
    // candidate cannot physically support the claimed deferral, the benefit is
    // set to €0 and an eligibility note is surfaced.
    const scaledAllocation = computeAllocation(scaledInputs);
    let candidateGridBenefit = gridCapitalBenefitEur;
    let gridEligibilityNote = "";

    // Stage 1 — Data Centre ring-fencing check.
    if (scaledInputs.dataCentre && scaledAllocation.dataCentreRingfencing) {
      const effKw = scaledAllocation.dataCentreRingfencing.effectivePowerKw;
      // Threshold: 5% of candidate rated power or 10 kW, whichever is greater.
      const threshold = Math.max(10, scaledMW * 1_000 * 0.05);
      if (effKw < threshold) {
        candidateGridBenefit = 0;
        gridEligibilityNote =
          `Grid-capacity benefit suppressed (DC ring-fencing): after ring-fencing only ${effKw.toFixed(0)} kW ` +
          `commercial power remains (threshold ${threshold.toFixed(0)} kW). ` +
          `This candidate cannot meaningfully support grid-capacity deferral.`;
      }
    }

    // Stage 2 — Universal peak-shaving eligibility gate.
    // Applies to all archetypes whenever a non-zero grid-capital benefit exists,
    // a contracted capacity is configured, and the site peak exceeds it.
    if (
      candidateGridBenefit > 0 &&
      inputs.revenue.gridCapacityTreatment !== "none" &&
      inputs.site.contractedCapacityKw > 0 &&
      inputs.site.peakDemandKw > inputs.site.contractedCapacityKw
    ) {
      const requiredShavingKw =
        inputs.site.peakDemandKw - inputs.site.contractedCapacityKw;
      const candidateReducibleKw = scaledInputs.revenue.reduciblePeakKw;
      if (candidateReducibleKw < requiredShavingKw) {
        candidateGridBenefit = 0;
        const suppressionNote =
          `Grid-capacity benefit suppressed: candidate peak reduction ` +
          `(${candidateReducibleKw.toFixed(0)} kW) is insufficient to keep site peak ` +
          `(${inputs.site.peakDemandKw.toFixed(0)} kW) within contracted connection ` +
          `(${inputs.site.contractedCapacityKw.toFixed(0)} kW). ` +
          `Required shaving ≥ ${requiredShavingKw.toFixed(0)} kW. ` +
          `Grid-capacity benefit set to €0 for this candidate.`;
        gridEligibilityNote = gridEligibilityNote
          ? `${gridEligibilityNote} ${suppressionNote}`
          : suppressionNote;
      }
    }

    const gridBenefitSuppressed = candidateGridBenefit === 0 && gridCapitalBenefitEur > 0;
    const scenario = buildScenario(scaledInputs, scaledCapex, SCENARIO_FACTORS[1], scaledAllocation, candidateGridBenefit);
    const conflict =
      contractedMW > 0 && scaledMW > contractedMW * 1.2;
    const conflictNote = [
      conflict
        ? `Battery power (${scaledMW.toFixed(1)} MW) may exceed contracted grid capacity (${contractedMW.toFixed(1)} MW). Grid reinforcement may be required.`
        : "",
      gridEligibilityNote,
    ].filter(Boolean).join(" ");
    return {
      powerMW: scaledMW,
      energyMWh: scaledMWh,
      durationH,
      capexEur: scaledCapex,
      npvEur: scenario.npvEur,
      irrPct: scenario.irrPct,
      simplePaybackYears: scenario.simplePaybackYears,
      annualNetBenefitEurY1: scenario.annualNetBenefitEurY1,
      isBaseCase: f === 1.0,
      conflictsWithGrid: conflict,
      conflictNote,
      gridCapitalBenefitEur: candidateGridBenefit,
      gridBenefitSuppressed,
      gridEligibilityNote,
    };
  });
}

/**
 * Pick the recommended size PRIMARILY on NPV (not shortest payback).
 * A candidate must have positive NPV and not conflict with the grid
 * connection. When nothing qualifies, the explicit outcome is
 * "BESS not currently recommended".
 */
function buildSizingRecommendation(candidates: SizingCandidate[]): SizingRecommendation {
  const criterion =
    "Ranked by 10-year NPV at the entered discount rate (primary), IRR as tie-breaker. Payback is reported but not used for ranking.";
  const eligible = candidates.filter(c => c.npvEur > 0 && !c.conflictsWithGrid);
  if (eligible.length === 0) {
    const bestAnyway = [...candidates].sort((a, b) => b.npvEur - a.npvEur)[0];
    return {
      recommended: null,
      notRecommended: true,
      reason:
        bestAnyway && bestAnyway.npvEur <= 0
          ? `No evaluated size achieves a positive NPV at the entered discount rate (best: ${(bestAnyway.npvEur / 1_000).toFixed(0)} k€ at ${bestAnyway.powerMW.toFixed(2)} MW / ${bestAnyway.energyMWh.toFixed(2)} MWh). A BESS is not currently recommended under these assumptions — revisit if tariffs, reserve prices or capex change.`
          : "All positive-NPV sizes conflict with the site's contracted grid capacity. A BESS is not currently recommended without grid reinforcement.",
      criterion,
    };
  }
  const best = [...eligible].sort(
    (a, b) => b.npvEur - a.npvEur || (b.irrPct ?? -1) - (a.irrPct ?? -1),
  )[0];
  return {
    recommended: best,
    notRecommended: false,
    reason: `Highest NPV among evaluated sizes (${(best.npvEur / 1_000).toFixed(0)} k€ at ${best.powerMW.toFixed(2)} MW / ${best.energyMWh.toFixed(2)} MWh, ${best.durationH.toFixed(1)}h duration).`,
    criterion,
  };
}

// ─── Confidence / Result Level ───────────────────────────────────────────────

/**
 * Determine which result level the current data supports.
 *  - Indicative Opportunity: basic inputs only (archetype defaults or manual estimates).
 *  - Detailed Feasibility: useful but incomplete interval/tariff data.
 *  - Investment-Grade Analysis: ~12 months of validated actual interval data
 *    (15-min preferred, hourly = lower-resolution preliminary) + tariff and
 *    project assumptions confirmed.
 */
export function assessConfidence(
  inputs: IndustrialInputs,
  interval: IntervalDataStatus | null,
  tariffConfirmed: boolean,
  /**
   * True only when the validated interval data's measured statistics are the
   * ACTIVE model inputs (measured consumption/peak/load factor applied). An
   * investment-grade label must never sit on economics computed from manually
   * typed load inputs.
   */
  measuredDataApplied = false,
): ConfidenceAssessment {
  const missing: string[] = [];
  const notes: string[] = [];

  const tariffProvided =
    inputs.site.energyTariffEur_kWh > 0 && inputs.site.networkDemandChargeEur_kW_month > 0;

  if (!interval || interval.coverageMonths <= 0) {
    missing.push("Actual interval consumption data (≥12 months; 15-minute resolution preferred, hourly accepted as preliminary)");
    if (!tariffProvided) missing.push("Site tariff data (energy tariff and network demand charge)");
    notes.push("Result is an Indicative Screening based on archetype defaults and manual estimates — suitable for deciding whether to gather site data, not for investment decisions.");
    return { level: "indicative", label: "Indicative Screening", missingForNextLevel: missing, notes };
  }

  // Interval data exists — investment grade only if validation passed AND
  // tariff data is present AND tariffs/assumptions are confirmed.
  const gradeBlockers: string[] = [];
  // A complete 365-day calendar year (35,040 valid 15-min intervals) computes as
  // ~11.99 months under the 30.44 days/month divisor. Accept coverage ≥11.95 months
  // as full-year when completeness, gaps, and data-quality gates all pass independently.
  const effectiveCoverageOk =
    interval.ok ||
    (interval.coverageMonths >= 11.95 &&
      interval.completenessPct >= 97 &&
      interval.errorCount === 0);
  if (!effectiveCoverageOk) {
    gradeBlockers.push(
      `Interval data must pass validation (${interval.errorCount} blocking issue(s): coverage ≥12 months, ≤3% missing, no long meter gaps, no implausible values)`,
    );
  }
  if (!tariffProvided) {
    gradeBlockers.push("Site tariff data must be entered (energy tariff and network demand charge are zero/missing)");
  }
  if (!tariffConfirmed) {
    gradeBlockers.push("Tariff and project assumptions must be confirmed against actual bills/quotes (mark them confirmed once checked)");
  }
  if (effectiveCoverageOk && !measuredDataApplied) {
    gradeBlockers.push("The measured interval statistics (consumption, peak, load factor) must be applied as the active model inputs — the financial model currently runs on manually entered load values");
  }
  if (interval.resolution === "hourly") {
    notes.push("Hourly interval data accepted as a lower-resolution preliminary input — 15-minute data is preferred; sub-hourly peaks may be underestimated.");
  }

  // ── Data Centre hard cap ───────────────────────────────────────────────────
  // DC results are NEVER eligible for Investment-Grade classification without
  // specialist engineering sign-off, which cannot be automated. Hard-cap at
  // Detailed Feasibility / Advanced Engineering Review Required regardless of
  // interval data quality or tariff confirmation status.
  if (inputs.dataCentre) {
    gradeBlockers.push(
      "Data Centre archetype — specialist power-systems and critical-facilities engineering review required before any investment decision. " +
      "Automated analysis cannot substitute for engineering sign-off. Maximum automated confidence: Site-Specific Assessment / Advanced Engineering Review Required.",
    );
    // IT load × PUE vs site peak demand consistency
    const facilityKw = inputs.dataCentre.itLoadKw * inputs.dataCentre.pue;
    const peakDemand = inputs.site.peakDemandKw;
    const divergencePct = peakDemand > 0
      ? (Math.abs(facilityKw - peakDemand) / peakDemand) * 100
      : 0;
    if (divergencePct > 10) {
      gradeBlockers.push(
        `IT load × PUE (${facilityKw.toFixed(0)} kW) differs from site peak demand (${peakDemand.toFixed(0)} kW) by ${divergencePct.toFixed(0)}%. ` +
        `Demand-charge savings, peak-shaving revenue, and ring-fencing calculations use site peak demand. ` +
        `Reconcile before treating results as validated (update Site → Peak Demand to ${facilityKw.toFixed(0)} kW, or confirm the discrepancy is intentional).`,
      );
    }
  }

  if (gradeBlockers.length === 0) {
    notes.push("Procurement-grade: based on ~12 months of validated actual interval data plus confirmed tariff/project assumptions. Market revenues remain estimates, not guarantees.");
    return { level: "investment_grade", label: "Procurement-Grade Assessment", missingForNextLevel: [], notes };
  }

  const isDataCentre = !!inputs.dataCentre;
  const detailedLabel = isDataCentre
    ? "Site-Specific Assessment / Advanced Engineering Review Required"
    : "Site-Specific Assessment";
  const detailedNote = isDataCentre
    ? "Advanced Engineering Review Required: Data Centre results are capped at Site-Specific Assessment. Specialist engineering and site-engineering review is required before investment decisions."
    : "Site-Specific Assessment: real but incomplete data — a useful basis for scoping, not yet for an investment decision.";
  notes.push(detailedNote);
  return { level: "detailed", label: detailedLabel, missingForNextLevel: gradeBlockers, notes };
}

// ─── Warnings ─────────────────────────────────────────────────────────────────

function collectWarnings(
  inputs: IndustrialInputs,
  base: ScenarioOutput,
  totalCapex: number,
): string[] {
  const warns: string[] = [];
  const { battery, revenue, financing, site } = inputs;

  // Reserve power constraint
  const totalReserveMW = revenue.reserveServices
    .filter(s => s.enabled)
    .reduce((sum, s) => sum + s.committedMW, 0);
  if (totalReserveMW > battery.ratedPowerMW) {
    warns.push(
      `Reserve commitment (${totalReserveMW.toFixed(1)} MW total across all products) exceeds battery rated power (${battery.ratedPowerMW} MW). Reduce committed MW or increase battery power rating.`,
    );
  }

  // Aggregation requirement for small reserve assets
  const enabledReserve = revenue.reserveServices.filter(s => s.enabled);
  const smallReserve = enabledReserve.filter(s => s.committedMW < 1);
  if (smallReserve.length > 0) {
    warns.push(
      `Reserve commitment(s) below 1 MW (${smallReserve.map(s => `${s.product}: ${(s.committedMW * 1000).toFixed(0)} kW`).join(", ")}). Fingrid's minimum bid size is 1 MW for most products — assets this size participate only through an aggregator pool. Aggregator acceptance, prequalification and pool allocation are NOT guaranteed; treat this revenue as conditional.`,
    );
  }
  if (enabledReserve.length > 0) {
    warns.push(
      "Reserve-market revenue is never guaranteed: prices are set in competitive auctions, procurement volumes change yearly, and prequalification is required per asset. Model reserve income as conditional upside unless an aggregator contract is in place.",
    );
  }

  // FCR-N + high arbitrage double-counting
  const fcrNEnabled = revenue.reserveServices.some(
    s => s.product === "FCR-N" && s.enabled,
  );
  if (fcrNEnabled && revenue.arbitrageEnabled && revenue.arbitrageCyclesPerYear > 150) {
    warns.push(
      `FCR-N participation requires maintaining approximately 50% state of charge, which constrains full arbitrage dispatch. With ${revenue.arbitrageCyclesPerYear} arbitrage cycles/year and FCR-N enabled, the allocation model enforces a reduced market cycling budget for the committed hours (see Capacity & Cycle Allocation) — arbitrage revenue shown is already derated accordingly.`,
    );
  }

  // FCR-N no yearly-market in 2026
  if (fcrNEnabled) {
    warns.push(
      `FCR-N: Fingrid conducted no yearly-market tender for FCR-N in 2026 (0 MW procured). Verify current Fingrid procurement strategy before assuming yearly-market FCR-N revenues in your project model.`,
    );
  }

  // Negative NPV
  if (base.npvEur < 0) {
    warns.push(
      `Base case NPV is negative (${(base.npvEur / 1_000_000).toFixed(2)} M€) at ${financing.discountRatePct}% discount rate. The project does not recover its cost of capital under base assumptions.`,
    );
  }

  // Payback > life (payback is on net economic investment: CAPEX − grid capital benefit)
  if (
    base.simplePaybackYears !== null &&
    base.simplePaybackYears > battery.projectLifeYears
  ) {
    warns.push(
      `Simple payback on net economic investment (${base.simplePaybackYears.toFixed(1)} years) exceeds battery project life (${battery.projectLifeYears} years). The investment is not recovered within the warranty period under base assumptions.`,
    );
  }

  // Cycling
  // For Data Centre: use post-ring-fencing effective energy for throughput and cycle ratio.
  const _allocForWarn = computeAllocation(inputs);
  const _dcEffWarnMWh = _allocForWarn.dataCentreRingfencing?.effectiveEnergyMWh;
  const usable = _dcEffWarnMWh ?? computeUsableMWh(battery);
  const throughputY1 =
    arbitrageThroughput(inputs, 1.0, _dcEffWarnMWh) +
    reserveActivationThroughput(revenue);
  const equivCycles = usable > 0 ? safeDiv(throughputY1 / 2, usable) : 0;
  if (equivCycles > battery.maxCyclesPerYear) {
    warns.push(
      `Modeled Year-1 equivalent full cycles (${Math.round(equivCycles)}/yr) exceed the entered maximum (${battery.maxCyclesPerYear}/yr). Review dispatch assumptions or increase the cycle limit if warranted by the battery specification.`,
    );
  }

  // Ancillary concentration
  const reservePct =
    base.revenueY1.totalEur > 0
      ? (base.revenueY1.reserveTotalEur / base.revenueY1.totalEur) * 100
      : 0;
  if (reservePct > 70) {
    warns.push(
      `Reserve market revenues represent ${reservePct.toFixed(0)}% of total projected revenue. High concentration in ancillary markets introduces significant price, regulatory and prequalification risk.`,
    );
  }

  // Short duration
  const durationH =
    battery.ratedPowerMW > 0 ? safeDiv(battery.ratedEnergyMWh, battery.ratedPowerMW) : 0;
  if (durationH > 0 && durationH < 0.5) {
    warns.push(
      `Battery duration (${durationH.toFixed(2)}h) is very short. Most Fingrid FCR and aFRR products require 15-30 minutes of full-power delivery; verify prequalification criteria for selected products.`,
    );
  }

  // Horizon > life
  if (financing.projectHorizonYears > battery.projectLifeYears) {
    warns.push(
      `Project horizon (${financing.projectHorizonYears} years) exceeds battery project life (${battery.projectLifeYears} years). Revenue projections beyond year ${battery.projectLifeYears} assume continued operation, which may require augmentation or replacement not captured here unless augmentation is enabled.`,
    );
  }

  // Grid capacity vs reserve
  const contractedMW = site.contractedCapacityKw / 1_000;
  if (contractedMW > 0 && totalReserveMW > contractedMW) {
    warns.push(
      `Total reserve MW commitment (${totalReserveMW.toFixed(1)} MW) exceeds site contracted grid capacity (${contractedMW.toFixed(1)} MW). Grid connection reinforcement may be required for full reserve participation.`,
    );
  }

  // ── Data Centre consistency checks ────────────────────────────────────────
  if (inputs.dataCentre) {
    const dc = inputs.dataCentre;
    // IT load × PUE vs site peak demand
    const facilityKw = dc.itLoadKw * dc.pue;
    const divergencePct = site.peakDemandKw > 0
      ? (Math.abs(facilityKw - site.peakDemandKw) / site.peakDemandKw) * 100
      : 0;
    if (divergencePct > 10) {
      warns.push(
        `Data Centre: IT load × PUE = ${facilityKw.toFixed(0)} kW but site peak demand is ${site.peakDemandKw.toFixed(0)} kW (${divergencePct.toFixed(0)}% gap). ` +
        `Demand-charge savings, peak-shaving revenue, and ring-fencing all use the site peak demand figure. ` +
        `Update Site → Peak Demand to ${facilityKw.toFixed(0)} kW to reflect actual facility draw, ` +
        `or confirm the discrepancy is intentional (e.g. metering at a different point).`,
      );
    }
    // No-generator short bridge
    if (dc.backupGeneratorKw === 0 && dc.minResilienceDurationMin < 30) {
      warns.push(
        `Data Centre: No backup generator declared. Without a generator the BESS must bridge until grid restoration ` +
        `(potentially hours). A ${dc.minResilienceDurationMin}-minute bridge is likely insufficient — ` +
        `increase minimum resilience duration or confirm a contractual grid-restoration time.`,
      );
    }
  }

  return warns;
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export function calculateIndustrial(
  inputs: IndustrialInputs,
  options?: {
    intervalStatus?: IntervalDataStatus | null;
    tariffConfirmed?: boolean;
    /** True when validated measured interval statistics are the active model inputs. */
    measuredDataApplied?: boolean;
  },
): IndustrialResult {
  const allocation = computeAllocation(inputs);

  // Per-scenario CAPEX: EV hub archetype supplies Conservative/Base/Upside
  // EUR/kWh rates; all other archetypes use the same all-in figure for all
  // three scenarios.  [0]=Conservative, [1]=Base, [2]=Upside.
  const scenarioCapex = computeScenarioCapex(inputs);

  // Grid capital benefit is deterministic (not varied by scenario): it depends
  // only on the upgrade cost estimate, treatment type, deferral years, and
  // WACC — none of which are scenario-varied.
  const gridCapitalBenefitEur = computeGridCapitalBenefit(
    inputs.revenue,
    inputs.financing.discountRatePct,
  );

  const scenarios = SCENARIO_FACTORS.map((f, i) =>
    buildScenario(inputs, scenarioCapex[i], f, allocation, gridCapitalBenefitEur),
  ) as [ScenarioOutput, ScenarioOutput, ScenarioOutput];

  const base = scenarios[1]; // Base Case
  const baseCapex = scenarioCapex[1];
  const bankability = computeBankabilityScore(inputs, base);
  // Sizing optimizer uses base CAPEX (linear-scaled; not per-archetype rates).
  const sizingCandidates = buildSizingCandidates(inputs, baseCapex, gridCapitalBenefitEur);
  const sizingRecommendation = buildSizingRecommendation(sizingCandidates);
  const confidence = assessConfidence(
    inputs,
    options?.intervalStatus ?? null,
    options?.tariffConfirmed ?? false,
    options?.measuredDataApplied ?? false,
  );
  const warnings = collectWarnings(inputs, base, baseCapex);
  warnings.push(...allocation.notes);

  const totalCommittedReserveMW = inputs.revenue.reserveServices
    .filter(s => s.enabled)
    .reduce((sum, s) => sum + s.committedMW, 0);

  const _dcEffMainMWh = allocation.dataCentreRingfencing?.effectiveEnergyMWh;
  const usable = _dcEffMainMWh ?? computeUsableMWh(inputs.battery);
  const throughputY1 =
    arbitrageThroughput(inputs, 1.0, _dcEffMainMWh) +
    reserveActivationThroughput(inputs.revenue);
  const annualEquivCyclesY1 = usable > 0 ? safeDiv(throughputY1 / 2, usable) : 0;

  const requiresAdvancedEngineering = !!inputs.dataCentre;
  const advancedEngineeringNote = requiresAdvancedEngineering
    ? "Data Centre BESS requires specialist engineering review before any investment decision. " +
      "Automated results are screening estimates based on user-declared inputs. " +
      "UPS topology interactions, generator tie-in logic, critical power bus design, " +
      "ring-fenced capacity verification, DC grid-code requirements, and fire-suppression " +
      "compliance in co-location environments must be confirmed by a qualified power systems " +
      "or critical-facilities engineer."
    : "";

  return {
    assumptionsVersion: ENGINE_ASSUMPTIONS_VERSION,
    totalCapexEur: baseCapex,
    gridCapitalBenefitEur,
    gridCapacityTreatment: inputs.revenue.gridCapacityTreatment,
    scenarios,
    sizingCandidates,
    sizingRecommendation,
    allocation,
    confidence,
    bankability,
    warnings,
    totalCommittedReserveMW,
    annualEquivCyclesY1,
    requiresAdvancedEngineering,
    advancedEngineeringNote,
  };
}
