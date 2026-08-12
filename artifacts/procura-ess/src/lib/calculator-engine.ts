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
}

export interface CommercialInputs extends ResidentialInputs {
  peakDemandKw: number;
  operatingHoursPerYear: number;
  hasDemandCharges: boolean;
  gridConnectionCapacityKw: number;  // existing grid connection
  requiredPeakKw: number;            // peak demand before battery
  businessType: "office" | "retail" | "industrial" | "other";
}

// ─── Output types ────────────────────────────────────────────────────────────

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

// ─── Core calculation engine ─────────────────────────────────────────────────

const D = MARKET_DATA;

function solarYield(inputs: ResidentialInputs): number {
  if (inputs.solarKwp <= 0) return 0;
  const yields = {
    south: D.solar.annualYield_kWh_per_kWp_south,
    central: D.solar.annualYield_kWh_per_kWp_avg,
    north: D.solar.annualYield_kWh_per_kWp_north,
  };
  return inputs.solarKwp * yields[inputs.location];
}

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
  // Additional self-consumption enabled by battery
  const additionalSelfConsumption =
    totalSolar * (D.solar.selfConsumptionWithBattery - D.solar.selfConsumptionWithoutBattery);
  // Savings rate: avoided grid purchase price vs export rate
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
  // Using compound model (0.975^yr) to match the degradedCapacityAtY10Kwh calculation below.
  let cum = 0;
  for (let yr = 1; yr <= 10; yr++) {
    const capacity = Math.max(0.7, Math.pow(1 - D.battery.annualCapacityDegradation, yr));
    cum += annual.totalAnnualBenefitEur * capacity;
  }
  const roi = ((cum - cost) / cost) * 100;
  return { label, multiplier, annualBenefit: annual, paybackYears: Math.round(payback * 10) / 10, tenYearReturnEur: Math.round(cum - cost), roi10Pct: Math.round(roi) };
}

export function calculateResidential(inputs: ResidentialInputs): CalculatorResult {
  const baseArbitrage = spotArbitrageSavings(inputs);
  const baseSolar = solarSelfConsumptionSavings(inputs);
  const baseVpp = vppRevenue(inputs, 1.0);
  const baseBreakdown: BenefitBreakdown = {
    spotArbitrageEur: baseArbitrage,
    solarSelfConsumptionEur: baseSolar,
    vppRevenueEur: baseVpp,
    demandChargeEur: 0,
    gridUpgradeAvoidedEur: 0,
    totalAnnualBenefitEur: baseArbitrage + baseSolar + baseVpp,
  };
  const scenarios: ScenarioResult[] = [
    buildScenario("Conservative", 0.55, baseBreakdown, inputs.installedCostEur),
    buildScenario("Base case", 1.0, baseBreakdown, inputs.installedCostEur),
    buildScenario("Higher return", 1.6, baseBreakdown, inputs.installedCostEur),
  ];
  const degraded = inputs.batteryKwh * Math.pow(1 - D.battery.annualCapacityDegradation, 10);
  // Cost of doing nothing: cumulative extra electricity cost from 3 %/yr compounding
  // price inflation over 10 years vs. paying today's tariff throughout.
  // Correct formula: annualBill × Σ(k=1..10)((1.03^k) − 1)
  const tariffRate = inputs.tariffType === "spot"
    ? D.tariff.spotContractTotal_EUR_kWh_avg
    : (inputs.fixedTariffEur ?? D.tariff.fixedContract_EUR_kWh);
  const annualBill = inputs.annualConsumptionKwh * tariffRate;
  const priceGrowthRate = 0.03;
  const costOfDoingNothing = Array.from(
    { length: 10 },
    (_, k) => annualBill * (Math.pow(1 + priceGrowthRate, k + 1) - 1)
  ).reduce((a, b) => a + b, 0);
  return {
    scenarios,
    costOfDoingNothingEur10yr: Math.round(costOfDoingNothing),
    degradedCapacityAtY10Kwh: Math.round(degraded * 10) / 10,
    solarNote: inputs.solarKwp > 0 ? `Based on ${Math.round(solarYield(inputs))} kWh/year solar production estimate for ${inputs.location} Finland.` : null,
    dataAsOf: D.meta.lastUpdated,
    disclaimer: D.meta.disclaimer,
  };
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
  // Commercial cost of doing nothing — same compound formula as residential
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
