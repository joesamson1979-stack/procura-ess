import { MARKET_DATA } from "./calculator-data";

// ─── Input types ─────────────────────────────────────────────────────────────

export interface ResidentialInputs {
  batteryKwh: number;           // usable kWh
  batteryKw: number;            // inverter/charger power rating
  installedCostEur: number;     // total installed cost incl. VAT
  annualConsumptionKwh: number; // household annual consumption
  tariffType: "spot" | "fixed";
  fixedTariffEur?: number;      // if fixed
  solarKwp: number;             // 0 if no solar
  vppParticipation: boolean;
  location: "south" | "central" | "north";
  // ── Residential-only optional fields (ignored by commercial calculator) ──
  kotitalousvahennys?: boolean; // Finnish home improvement tax credit eligibility
  hasCapacityTariff?: boolean;  // customer's DSO charges a peak-demand/capacity tariff
  capacityTariffRate?: number;  // €/kW/month (used only if hasCapacityTariff)
}

export interface CommercialInputs extends ResidentialInputs {
  peakDemandKw: number;
  operatingHoursPerYear: number;
  hasDemandCharges: boolean;
  gridConnectionCapacityKw: number;  // existing grid connection
  requiredPeakKw: number;            // peak demand before battery
  businessType: "office" | "retail" | "industrial" | "other";
}

// ─── COMMERCIAL output types (unchanged — used by commercial calculator) ─────

export interface BenefitBreakdown {
  spotArbitrageEur: number;
  solarSelfConsumptionEur: number;
  vppRevenueEur: number;
  demandChargeEur: number;   // commercial only
  gridUpgradeAvoidedEur: number; // amortised commercial
  totalAnnualBenefitEur: number;
}

export interface ScenarioResult {
  label: "Conservative" | "Base case" | "Higher return";
  multiplier: number;
  annualBenefit: BenefitBreakdown;
  paybackYears: number;
  tenYearReturnEur: number;
  roi10Pct: number;
}

export interface CalculatorResult {
  scenarios: ScenarioResult[];
  costOfDoingNothingEur10yr: number; // extra electricity cost over 10 yr without battery
  degradedCapacityAtY10Kwh: number;
  solarNote: string | null;
  dataAsOf: string;
  disclaimer: string;
}

// ─── RESIDENTIAL output types (Battery Opportunity / Feasibility redesign) ───

/** Lower / Expected / Upper estimate band for a single value stream. */
export interface StreamBand {
  lower: number;
  expected: number;
  upper: number;
}

export interface ResidentialBenefitStreams {
  electricityOptimisation: {
    arbitrage: StreamBand;            // 0 for fixed-tariff customers
    solarSelfConsumption: StreamBand; // 0 without solar
    total: StreamBand;
  };
  flexibilityVpp: {
    bands: StreamBand;      // market-price uncertainty only
    eligibilityNote: string; // eligibility/technical risk stated separately
    sourceNote: string;
  };
  capacityTariff: {
    annualSavingEur: number; // 0 unless the customer has a capacity tariff
    applicable: boolean;
  };
  combinedAnnual: StreamBand;
}

export interface ResidentialFinancials {
  grossCapexEur: number;
  taxCreditEur: number;        // kotitalousvähennys estimate (0 if not applied)
  effectiveCapexEur: number;   // gross − tax credit
  taxCreditApplied: boolean;
  taxCreditNote: string;
  paybackYears: StreamBand;    // lower = best case (upper benefits), upper = worst case
  tenYearCumulativeBenefitEur: StreamBand;
  tenYearNetReturnEur: StreamBand;
  roi10Pct: StreamBand;
  degradedCapacityAtY10Kwh: number;
  costOfDoingNothingEur10yr: number;
  calculationNote: string;     // today's-euros statement
}

export interface ResidentialRecommendation {
  recommendedKwh: number;
  enteredKwh: number;
  sizeAssessment: "smaller than recommended" | "well matched" | "larger than recommended";
  rationale: string;
}

export interface ResidentialResult {
  recommendation: ResidentialRecommendation;
  benefits: ResidentialBenefitStreams;
  financials: ResidentialFinancials;
  indicativePriceRange: { lowEur: number; highEur: number; baselineExVatEur: number };
  solarNote: string | null;        // shown when solar entered
  solarOpportunity: string | null; // shown when no solar entered
  dataNote: string;
  disclaimer: string;
}

// ─── Shared helpers ──────────────────────────────────────────────────────────

const D = MARKET_DATA;

/**
 * Residential installed-cost baseline (Onninen starter-account pricing).
 * Equipment scales per kWh from the ~20 kWh reference package (€6,250 ex VAT);
 * standard installation (€1,200 ex VAT) is a fixed component.
 * Returns EX-VAT euros.
 */
export function baselineInstalledCostExVat(batteryKwh: number): number {
  const B = D.residentialCostBaseline;
  return batteryKwh * (B.equipmentExVat_EUR / B.referenceSystemKwh) + B.installationExVat_EUR;
}

/** Consumer-facing VAT-inclusive baseline (Finnish VAT 25.5%). */
export function baselineInstalledCostInclVat(batteryKwh: number): number {
  return baselineInstalledCostExVat(batteryKwh) * (1 + D.residentialCostBaseline.vatRate);
}

function solarYield(inputs: ResidentialInputs): number {
  if (inputs.solarKwp <= 0) return 0;
  const yields = {
    south: D.solar.annualYield_kWh_per_kWp_south,
    central: D.solar.annualYield_kWh_per_kWp_avg,
    north: D.solar.annualYield_kWh_per_kWp_north,
  };
  return inputs.solarKwp * yields[inputs.location];
}

// ═════════════════════════════════════════════════════════════════════════════
// RESIDENTIAL ENGINE (corrected pass, 2026-08)
// All calculations in today's euros — no inflation applied to benefit streams.
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Spot arbitrage, corrected accounting:
 *   energy CHARGED from grid at off-peak retail price  = usable × cycles
 *   energy DISCHARGED to home at peak retail avoidance = usable × cycles × RTE
 *   net saving = discharged × peakRetail − charged × offpeakRetail
 * Retail prices are all-in (spot component + distribution + electricity tax + VAT),
 * so no separate VAT uplift is needed.
 * Fixed-tariff customers pay the same price at every hour → zero arbitrage.
 * Band driver: number of economically viable full cycles per year (market volatility).
 *
 * DISPATCH-CONFLICT ACCOUNTING: the battery has roughly one full cycle per day.
 * Cycles spent storing solar surplus are NOT available for grid arbitrage, so
 * the caller passes solarCyclesUsed (full-cycle-equivalents consumed by solar
 * charging per year, as a band) and we subtract the MATCHING band point before
 * valuing arbitrage — a sunny year (upper solar) leaves fewer cycles for
 * arbitrage, a cloudy year (lower solar) leaves more, so scenarios stay
 * internally consistent instead of mixing expected solar with banded arbitrage.
 */
function residentialArbitrage(inputs: ResidentialInputs, solarCyclesUsed: StreamBand): StreamBand {
  if (inputs.tariffType === "fixed") return { lower: 0, expected: 0, upper: 0 };
  const usableKwh = inputs.batteryKwh * D.battery.usableDoD;
  const peak = D.tariff.spotContractTotal_EUR_kWh_peak;       // €0.23/kWh all-in
  const offpeak = D.tariff.spotContractTotal_EUR_kWh_offpeak; // €0.09/kWh all-in
  const rte = D.battery.roundTripEfficiency;
  const calc = (grossCycles: number, solarCycles: number) => {
    const cycles = Math.max(0, grossCycles - solarCycles); // solar charging competes for the same cycles
    const charged = usableKwh * cycles;        // bought from grid at off-peak
    const discharged = charged * rte;          // delivered to home at peak
    return discharged * peak - charged * offpeak;
  };
  return {
    lower: calc(180, solarCyclesUsed.lower),    // low-volatility, cloudy year
    expected: calc(250, solarCyclesUsed.expected), // baseline (≈250 full-cycle days/year)
    upper: calc(330, solarCyclesUsed.upper),    // high-volatility, sunny year
  };
}

/**
 * Solar self-consumption uplift, size-sensitive:
 * The battery can only lift self-consumption to the extent its usable capacity
 * covers the daily solar surplus. Uplift = storableFraction × (maxSC − baseSC).
 * Band driver: annual solar generation variability (weather).
 *
 * Honest energy accounting:
 *   stored     = solar surplus actually charged into the battery per year
 *                (annual-average surplus × SEASONAL_UTILISATION, because Finnish
 *                solar is heavily summer-weighted: on many summer days the
 *                surplus exceeds usable capacity, and in winter there is little
 *                surplus at all — the annual average overstates capture)
 *   delivered  = stored × round-trip efficiency (losses are real energy)
 *   saving     = delivered × grid rate  −  stored × export rate
 *                (export revenue is foregone on every kWh charged, avoided
 *                import applies only to what actually comes back out)
 * Returns storedKwhYr (as a band) so the arbitrage stream can deduct the
 * matching cycles consumed for each scenario point.
 */
const SOLAR_SEASONAL_UTILISATION = 0.75;

function residentialSolarSavings(inputs: ResidentialInputs): { band: StreamBand; storedKwhYr: StreamBand } {
  const ZERO: StreamBand = { lower: 0, expected: 0, upper: 0 };
  if (inputs.solarKwp <= 0) return { band: ZERO, storedKwhYr: ZERO };
  const totalSolar = solarYield(inputs);                       // kWh/yr
  const dailySolar = totalSolar / 365;
  const baseSC = D.solar.selfConsumptionWithoutBattery;        // 0.30
  const maxSC = D.solar.maxAchievableSelfConsumption;          // 0.95
  const dailySurplus = dailySolar * (1 - baseSC);              // would be exported without battery
  const usableKwh = inputs.batteryKwh * D.battery.usableDoD;
  const storableFraction = dailySurplus > 0 ? Math.min(usableKwh / dailySurplus, 1) : 0;
  const additionalSC = storableFraction * (maxSC - baseSC);    // percentage-point uplift (theoretical)
  const stored = totalSolar * additionalSC * SOLAR_SEASONAL_UTILISATION; // kWh/yr actually charged
  const rte = D.battery.roundTripEfficiency;
  const delivered = stored * rte;                              // kWh/yr actually self-consumed
  const gridRate = inputs.tariffType === "spot"
    ? D.tariff.spotContractTotal_EUR_kWh_avg
    : (inputs.fixedTariffEur ?? D.tariff.fixedContract_EUR_kWh);
  const expected = Math.max(0, delivered * gridRate - stored * D.tariff.solarExportRate_EUR_kWh);
  return {
    band: {
      lower: expected * 0.82,  // cloudy year
      expected,
      upper: expected * 1.12,  // sunny year
    },
    // Stored energy varies with the same weather driver as the cash value
    // (value is linear in stored energy), so scale by the same factors.
    storedKwhYr: { lower: stored * 0.82, expected: stored, upper: stored * 1.12 },
  };
}

/**
 * VPP / flexibility revenue — POWER-based (kW), derived from stored 2025 Fingrid
 * yearly-market FCR results (CC-BY 4.0). Net of aggregator share.
 *
 *   FCR-D volume-weighted price = (4.00×292.4 + 8.66×202.6)/(292.4+202.6) ≈ €5.91/MW,h
 *   gross €/kW/yr = price €/MW,h × 8760 h ÷ 1000
 *
 * Band = MARKET-PRICE / market-access uncertainty only:
 *   lower    = FCR-D at 50% effective participation
 *   expected = FCR-D at typical availability
 *   upper    = 70% FCR-D + 30% FCR-N capacity allocation
 * Eligibility/technical risk is NOT in the band — stated separately in eligibilityNote.
 *
 * VPP_AVAILABILITY: the battery cannot offer reserve capacity during the hours
 * it is charging/discharging for the household (solar storing, price-shifting)
 * or sitting at an unusable state of charge. All band points are scaled by a
 * typical achievable availability rather than assuming 8760 h of reserve duty.
 */
const VPP_AVAILABILITY = 0.8;

function residentialVpp(inputs: ResidentialInputs): StreamBand {
  if (!inputs.vppParticipation) return { lower: 0, expected: 0, upper: 0 };
  const kw = inputs.batteryKw;
  const netFactor = (1 - D.vpp.aggregatorSharePct / 100) * VPP_AVAILABILITY; // 0.70 × 0.8
  const HOURS = 8760;
  const volUp = D.reserves.fcrD_up_2025_procured_MW;
  const volDown = D.reserves.fcrD_down_2025_procured_MW;
  const fcrDWeighted =
    (D.reserves.fcrD_up_2025_yearly_EUR_MW_h * volUp +
      D.reserves.fcrD_down_2025_yearly_EUR_MW_h * volDown) / (volUp + volDown); // €/MW,h
  const fcrDPerKwYr = (fcrDWeighted * HOURS) / 1000;                            // gross €/kW/yr
  const fcrNPerKwYr = (D.reserves.fcrN_2025_yearly_EUR_MW_h * HOURS) / 1000;    // gross €/kW/yr
  return {
    lower: kw * fcrDPerKwYr * 0.5 * netFactor,
    expected: kw * fcrDPerKwYr * netFactor,
    upper: kw * (fcrDPerKwYr * 0.7 + fcrNPerKwYr * 0.3) * netFactor,
  };
}

/**
 * Capacity-tariff saving — only if the customer states their DSO bills a
 * capacity/peak-demand tariff. Never invented otherwise.
 */
function residentialCapacityTariff(inputs: ResidentialInputs): number {
  if (!inputs.hasCapacityTariff) return 0;
  const ratePerKwMonth = inputs.capacityTariffRate ?? 10; // €/kW/month default if unspecified
  const PEAK_REDUCTION = 0.70; // fraction of inverter power usable for peak shaving
  // If the battery also offers FCR reserve capacity, the inverter cannot commit
  // its full power to peak shaving in the same windows — derate the overlap
  // rather than summing two full independent claims on the same kW.
  const VPP_OVERLAP_DERATE = inputs.vppParticipation ? 0.8 : 1;
  return inputs.batteryKw * PEAK_REDUCTION * VPP_OVERLAP_DERATE * ratePerKwMonth * 12;
}

function addBands(a: StreamBand, b: StreamBand): StreamBand {
  return { lower: a.lower + b.lower, expected: a.expected + b.expected, upper: a.upper + b.upper };
}

function recommendSize(inputs: ResidentialInputs): ResidentialRecommendation {
  const entered = inputs.batteryKwh;
  let recommended: number;
  let rationale: string;
  if (inputs.solarKwp > 0) {
    const dailySolar = solarYield(inputs) / 365;
    const dailySurplus = dailySolar * (1 - D.solar.selfConsumptionWithoutBattery);
    const peakConsumption = (inputs.annualConsumptionKwh / 365) * 0.40;
    recommended = Math.max(dailySurplus, peakConsumption) * 1.1;
    rationale = `Sized to store most of the daily surplus from your ${inputs.solarKwp} kWp solar system while covering evening peak-price consumption.`;
  } else {
    const peakConsumption = (inputs.annualConsumptionKwh / 365) * 0.40;
    recommended = Math.max(peakConsumption, 7.5);
    rationale = `Sized to cover the roughly 40% of your daily consumption that falls in peak-price hours (based on ${inputs.annualConsumptionKwh.toLocaleString("fi-FI")} kWh/yr).`;
  }
  recommended = Math.min(25, Math.max(5, Math.round(recommended)));
  const ratio = entered / recommended;
  const sizeAssessment: ResidentialRecommendation["sizeAssessment"] =
    ratio < 0.7 ? "smaller than recommended" : ratio > 1.4 ? "larger than recommended" : "well matched";
  return { recommendedKwh: recommended, enteredKwh: entered, sizeAssessment, rationale };
}

/**
 * 10-year cumulative benefit with stream-appropriate degradation:
 *   energy-based streams (arbitrage, solar SC) → energy capacity degradation (2.5%/yr, floor 70%)
 *   power-based streams (VPP/FCR)             → power degradation (0.5%/yr, floor 95%)
 *   capacity-tariff saving (power-based)      → power degradation
 */
function tenYearCumulative(energyStreams: StreamBand, powerStreams: StreamBand): StreamBand {
  let lower = 0, expected = 0, upper = 0;
  for (let yr = 1; yr <= 10; yr++) {
    const energyCap = Math.max(0.70, Math.pow(1 - D.battery.annualCapacityDegradation, yr));
    const powerCap = Math.max(0.95, Math.pow(1 - D.battery.annualPowerDegradation, yr));
    lower += energyStreams.lower * energyCap + powerStreams.lower * powerCap;
    expected += energyStreams.expected * energyCap + powerStreams.expected * powerCap;
    upper += energyStreams.upper * energyCap + powerStreams.upper * powerCap;
  }
  return { lower, expected, upper };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r0 = (n: number) => Math.round(n);

export function calculateResidential(inputs: ResidentialInputs): ResidentialResult {
  // ── Input sanitization ────────────────────────────────────────────────────
  // Guard blank / NaN / zero-where-invalid / negative inputs so no downstream
  // calculation can produce NaN or Infinity. Valid inputs pass through unchanged;
  // only out-of-range values are clamped to the nearest safe boundary.
  const fin = (n: number | undefined): number | null =>
    n !== undefined && Number.isFinite(n) ? n : null;
  inputs = {
    ...inputs,
    // Must be positive — zero battery produces division-by-zero in cycle accounting
    batteryKwh: Math.max(0.1, fin(inputs.batteryKwh) ?? 5),
    // Must be positive — used as a power-capacity basis for VPP revenue
    batteryKw:  Math.max(0.05, fin(inputs.batteryKw) ?? 1),
    // Must be positive — used as the bill-cost basis for cost-of-doing-nothing
    annualConsumptionKwh: Math.max(1, fin(inputs.annualConsumptionKwh) ?? 1),
    // Must be non-negative — zero cost is valid (gifted system), negative is not
    installedCostEur: Math.max(0, fin(inputs.installedCostEur) ?? 0),
    // Must be non-negative — zero solar is the "no PV" base case
    solarKwp: Math.max(0, fin(inputs.solarKwp) ?? 0),
    // Optional; only used when positive and finite — invalid value → treat as absent
    fixedTariffEur: (fin(inputs.fixedTariffEur) ?? 0) > 0
      ? inputs.fixedTariffEur
      : undefined,
    // Optional; must be non-negative — invalid value → treat as absent
    capacityTariffRate: (fin(inputs.capacityTariffRate) ?? -1) >= 0
      ? inputs.capacityTariffRate
      : undefined,
  };

  // ── Benefit streams (each with its own estimate band) ──
  // Solar charging and grid arbitrage compete for the same daily cycle:
  // compute solar first, then deduct the cycles it consumed from arbitrage.
  const solar = residentialSolarSavings(inputs);
  const solarSC = solar.band;
  const usableKwh = inputs.batteryKwh * D.battery.usableDoD;
  const solarCyclesUsed: StreamBand = usableKwh > 0
    ? {
        lower: solar.storedKwhYr.lower / usableKwh,
        expected: solar.storedKwhYr.expected / usableKwh,
        upper: solar.storedKwhYr.upper / usableKwh,
      }
    : { lower: 0, expected: 0, upper: 0 };
  const arbitrage = residentialArbitrage(inputs, solarCyclesUsed);
  const elecTotal = addBands(arbitrage, solarSC);
  const vpp = residentialVpp(inputs);
  const capTariffEur = residentialCapacityTariff(inputs);
  const capBand: StreamBand = { lower: capTariffEur, expected: capTariffEur, upper: capTariffEur };
  const combined = addBands(addBands(elecTotal, vpp), capBand);

  // ── Kotitalousvähennys (transparent effective-CAPEX treatment) ──
  const taxCreditApplied = inputs.kotitalousvahennys === true;
  // Labour estimate anchored to the real installation component of the supplier
  // baseline (€1,200 ex VAT standard installation, shown incl. VAT), rather than
  // a percentage of total system cost — a %-of-total proxy overstates labour now
  // that equipment dominates the baseline. Capped by the legacy 35% proxy so a
  // low-cost entry can never *increase* the credit above the old estimate.
  const baselineInstallInclVat =
    D.residentialCostBaseline.installationExVat_EUR * (1 + D.residentialCostBaseline.vatRate);
  const estimatedLabour = Math.min(
    baselineInstallInclVat,
    inputs.installedCostEur * D.kotitalousvahennys.typicalLabourFraction,
  );
  const taxCreditEur = taxCreditApplied
    ? Math.min(estimatedLabour * D.kotitalousvahennys.labourDeductionRate, D.kotitalousvahennys.maxCreditPerPerson_EUR)
    : 0;
  const effectiveCapex = inputs.installedCostEur - taxCreditEur;

  // ── 10-year cumulative (stream-appropriate degradation) ──
  const powerStreams = addBands(vpp, capBand);
  const cum10 = tenYearCumulative(elecTotal, powerStreams);
  const net10: StreamBand = {
    lower: cum10.lower - effectiveCapex,
    expected: cum10.expected - effectiveCapex,
    upper: cum10.upper - effectiveCapex,
  };
  const roi: StreamBand = {
    lower: effectiveCapex > 0 ? (net10.lower / effectiveCapex) * 100 : 0,
    expected: effectiveCapex > 0 ? (net10.expected / effectiveCapex) * 100 : 0,
    upper: effectiveCapex > 0 ? (net10.upper / effectiveCapex) * 100 : 0,
  };

  // ── Simple payback band (years). lower = best case (upper benefit) ──
  const CAP = 99;
  const payback: StreamBand = {
    lower: combined.upper > 0 ? Math.min(CAP, effectiveCapex / combined.upper) : CAP,
    expected: combined.expected > 0 ? Math.min(CAP, effectiveCapex / combined.expected) : CAP,
    upper: combined.lower > 0 ? Math.min(CAP, effectiveCapex / combined.lower) : CAP,
  };

  // ── Cost of doing nothing (3%/yr price escalation vs today's tariff) ──
  // NOTE: benefit streams above are intentionally NOT escalated — they are held
  // in today's euros. This figure uses a different (escalating) assumption and
  // is labelled as such in the UI.
  const tariffRate = inputs.tariffType === "spot"
    ? D.tariff.spotContractTotal_EUR_kWh_avg
    : (inputs.fixedTariffEur ?? D.tariff.fixedContract_EUR_kWh);
  const annualBill = inputs.annualConsumptionKwh * tariffRate;
  const costOfDoingNothing = Array.from({ length: 10 }, (_, k) => annualBill * (Math.pow(1.03, k + 1) - 1))
    .reduce((a, b) => a + b, 0);

  // ── Degraded capacity at year 10 ──
  const degraded = inputs.batteryKwh * Math.pow(1 - D.battery.annualCapacityDegradation, 10);

  // ── Indicative installed price range for the entered size ──
  // Low = real supplier baseline (Onninen, ex VAT → shown incl. VAT for consumers);
  // High = baseline × site-complexity uplift (retrofit / complex electrical work).
  const B = D.residentialCostBaseline;
  const baselineExVat = baselineInstalledCostExVat(inputs.batteryKwh);
  const priceLow = baselineExVat * (1 + B.vatRate);
  const priceHigh = baselineExVat * B.siteComplexityUpliftHigh * (1 + B.vatRate);

  // ── Notes ──
  const volUp = D.reserves.fcrD_up_2025_procured_MW;
  const volDown = D.reserves.fcrD_down_2025_procured_MW;
  const fcrDWeighted =
    (D.reserves.fcrD_up_2025_yearly_EUR_MW_h * volUp + D.reserves.fcrD_down_2025_yearly_EUR_MW_h * volDown) /
    (volUp + volDown);

  const solarNote = inputs.solarKwp > 0
    ? `Based on ${Math.round(solarYield(inputs)).toLocaleString("fi-FI")} kWh/yr estimated solar production (${inputs.solarKwp} kWp, ${inputs.location} Finland).`
    : null;
  const solarOpportunity = inputs.solarKwp <= 0
    ? "No solar entered. Pairing this battery with a PV system typically adds a further self-consumption benefit — batteries and solar are strongest together. Ask installers to quote a combined system."
    : null;

  return {
    recommendation: recommendSize(inputs),
    benefits: {
      electricityOptimisation: {
        arbitrage,
        solarSelfConsumption: solarSC,
        total: elecTotal,
      },
      flexibilityVpp: {
        bands: vpp,
        eligibilityNote:
          "Subject to eligibility: requires battery technical prequalification and an aggregator programme operating in your area. Not every battery model or location qualifies — confirm with your installer before counting on this revenue.",
        sourceNote:
          `Derived from Fingrid 2025 yearly-market results (CC-BY 4.0): FCR-D volume-weighted €${fcrDWeighted.toFixed(2)}/MW,h; ` +
          `FCR-N €${D.reserves.fcrN_2025_yearly_EUR_MW_h.toFixed(2)}/MW,h. Revenue scales with inverter power (kW), ` +
          `net of ${D.vpp.aggregatorSharePct}% aggregator share. Daily/hourly market prices differ from yearly-tender prices.`,
      },
      capacityTariff: {
        annualSavingEur: r0(capTariffEur),
        applicable: inputs.hasCapacityTariff === true,
      },
      combinedAnnual: combined,
    },
    financials: {
      grossCapexEur: inputs.installedCostEur,
      taxCreditEur: r0(taxCreditEur),
      effectiveCapexEur: r0(effectiveCapex),
      taxCreditApplied,
      taxCreditNote: taxCreditApplied
        ? `Kotitalousvähennys estimate: 40% of the estimated installation-labour component (~€${Math.round(estimatedLabour).toLocaleString("fi-FI")} incl. VAT, based on the standard-installation baseline), capped at €${D.kotitalousvahennys.maxCreditPerPerson_EUR.toLocaleString("fi-FI")} per person. ${D.kotitalousvahennys.note}`
        : D.kotitalousvahennys.note,
      paybackYears: { lower: r1(payback.lower), expected: r1(payback.expected), upper: r1(payback.upper) },
      tenYearCumulativeBenefitEur: { lower: r0(cum10.lower), expected: r0(cum10.expected), upper: r0(cum10.upper) },
      tenYearNetReturnEur: { lower: r0(net10.lower), expected: r0(net10.expected), upper: r0(net10.upper) },
      roi10Pct: { lower: r0(roi.lower), expected: r0(roi.expected), upper: r0(roi.upper) },
      degradedCapacityAtY10Kwh: r1(degraded),
      costOfDoingNothingEur10yr: r0(costOfDoingNothing),
      calculationNote:
        "All benefit figures are in today's euros with no electricity-price inflation applied. " +
        "The 'cost of doing nothing' figure separately assumes 3%/yr price escalation and is labelled as such.",
    },
    indicativePriceRange: {
      lowEur: Math.round(priceLow / 100) * 100,
      highEur: Math.round(priceHigh / 100) * 100,
      baselineExVatEur: r0(baselineExVat),
    },
    solarNote,
    solarOpportunity,
    dataNote: `Tariff data: ${D.meta.tariffDataYear} Finnish market averages. FCR reserve prices: Fingrid ${D.meta.fcrDataYear} yearly-market results (CC-BY 4.0). Compiled ${D.meta.lastUpdated}.`,
    disclaimer: D.meta.disclaimer,
  };
}

// ═════════════════════════════════════════════════════════════════════════════
// COMMERCIAL ENGINE — unchanged this pass (legacy formulas preserved)
// ═════════════════════════════════════════════════════════════════════════════

function spotArbitrageSavings(inputs: ResidentialInputs): number {
  // Usable capacity cycles once per day on arbitrage
  const usableKwh = inputs.batteryKwh * D.battery.usableDoD;
  const annualCycles = 250; // approximately 250 charge/discharge days at full cycle
  const discharged = usableKwh * annualCycles * D.battery.roundTripEfficiency;
  // Savings = energy shifted from peak to off-peak pricing
  const savingsPerKwh = D.spot.arbitrageDiff_EUR_kWh;
  return discharged * savingsPerKwh;
}

function solarSelfConsumptionSavings(inputs: ResidentialInputs): number {
  if (inputs.solarKwp <= 0) return 0;
  const totalSolar = solarYield(inputs);
  // Legacy fixed-uplift model (commercial calculator only)
  const LEGACY_SC_WITH_BATTERY = 0.70;
  const additionalSelfConsumption =
    totalSolar * (LEGACY_SC_WITH_BATTERY - D.solar.selfConsumptionWithoutBattery);
  const savingRate =
    (inputs.tariffType === "spot"
      ? D.tariff.spotContractTotal_EUR_kWh_avg
      : (inputs.fixedTariffEur ?? D.tariff.fixedContract_EUR_kWh)) -
    D.tariff.solarExportRate_EUR_kWh;
  return additionalSelfConsumption * Math.max(0, savingRate);
}

function vppRevenue(inputs: ResidentialInputs, multiplier: number): number {
  if (!inputs.vppParticipation) return 0;
  const base = inputs.batteryKwh * D.vpp.perKwh_base;
  return base * multiplier;
}

function demandChargeSavings(inputs: CommercialInputs): number {
  if (!inputs.hasDemandCharges) return 0;
  const peakReduction = Math.min(
    inputs.batteryKw,
    inputs.requiredPeakKw * D.commercial.peakDemandReductionPct
  );
  return peakReduction * D.commercial.demandCharge_EUR_kW_month * 12;
}

function gridUpgradeAvoidance(inputs: CommercialInputs): number {
  const deficit = Math.max(0, inputs.requiredPeakKw - inputs.gridConnectionCapacityKw);
  if (deficit <= 0) return 0;
  const avoidableKw = Math.min(deficit, inputs.batteryKw);
  // Amortise upgrade cost over 15 years
  return (avoidableKw * D.commercial.gridCapacityUpgradeCost_EUR_kW) / 15;
}

function buildScenario(
  label: ScenarioResult["label"],
  multiplier: number,
  base: BenefitBreakdown,
  cost: number
): ScenarioResult {
  const annual: BenefitBreakdown = {
    spotArbitrageEur: base.spotArbitrageEur * multiplier,
    solarSelfConsumptionEur: base.solarSelfConsumptionEur * multiplier,
    vppRevenueEur: base.vppRevenueEur * multiplier,
    demandChargeEur: base.demandChargeEur * multiplier,
    gridUpgradeAvoidedEur: base.gridUpgradeAvoidedEur,
    totalAnnualBenefitEur: 0,
  };
  annual.totalAnnualBenefitEur =
    annual.spotArbitrageEur +
    annual.solarSelfConsumptionEur +
    annual.vppRevenueEur +
    annual.demandChargeEur +
    annual.gridUpgradeAvoidedEur;
  const payback = annual.totalAnnualBenefitEur > 0 ? cost / annual.totalAnnualBenefitEur : 99;
  // 10-year cumulative with compound capacity degradation (2.5 %/yr, floored at 70 %)
  let cum = 0;
  for (let yr = 1; yr <= 10; yr++) {
    const capacity = Math.max(0.7, Math.pow(1 - D.battery.annualCapacityDegradation, yr));
    cum += annual.totalAnnualBenefitEur * capacity;
  }
  const roi = ((cum - cost) / cost) * 100;
  return { label, multiplier, annualBenefit: annual, paybackYears: Math.round(payback * 10) / 10, tenYearReturnEur: Math.round(cum - cost), roi10Pct: Math.round(roi) };
}

export function calculateCommercial(inputs: CommercialInputs): CalculatorResult {
  const baseArbitrage = spotArbitrageSavings(inputs);
  const baseSolar = solarSelfConsumptionSavings(inputs);
  const baseVpp = vppRevenue(inputs, 1.0);
  const baseDemand = demandChargeSavings(inputs);
  const baseGrid = gridUpgradeAvoidance(inputs);
  const baseBreakdown: BenefitBreakdown = {
    spotArbitrageEur: baseArbitrage,
    solarSelfConsumptionEur: baseSolar,
    vppRevenueEur: baseVpp,
    demandChargeEur: baseDemand,
    gridUpgradeAvoidedEur: baseGrid,
    totalAnnualBenefitEur: baseArbitrage + baseSolar + baseVpp + baseDemand + baseGrid,
  };
  const scenarios: ScenarioResult[] = [
    buildScenario("Conservative", 0.55, baseBreakdown, inputs.installedCostEur),
    buildScenario("Base case", 1.0, baseBreakdown, inputs.installedCostEur),
    buildScenario("Higher return", 1.6, baseBreakdown, inputs.installedCostEur),
  ];
  const degraded = inputs.batteryKwh * Math.pow(1 - D.battery.annualCapacityDegradation, 10);
  // Commercial cost of doing nothing — 3%/yr compounding price escalation
  const annualBillComm = inputs.annualConsumptionKwh * D.tariff.spotContractTotal_EUR_kWh_avg;
  const costOfDoingNothing = Array.from(
    { length: 10 },
    (_, k) => annualBillComm * (Math.pow(1.03, k + 1) - 1)
  ).reduce((a, b) => a + b, 0);
  return {
    scenarios,
    costOfDoingNothingEur10yr: Math.round(costOfDoingNothing),
    degradedCapacityAtY10Kwh: Math.round(degraded * 10) / 10,
    solarNote: inputs.solarKwp > 0 ? `Based on ${Math.round(solarYield(inputs))} kWh/year solar production estimate.` : null,
    dataAsOf: D.meta.lastUpdated,
    disclaimer: D.meta.disclaimer,
  };
}
