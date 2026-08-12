/**
 * Industrial/C&I BESS — Site Archetypes
 *
 * Five load archetypes used ONLY for preliminary defaults and opportunity
 * screening. They are NOT real customer economics: every figure below is a
 * versioned planning assumption that MUST be overridden by actual customer
 * data (interval consumption, tariff sheets, supplier/RFQ pricing) before any
 * investment-grade conclusion is drawn.
 *
 * Versioning: bump ARCHETYPE_ASSUMPTIONS_VERSION whenever any default here
 * changes, so saved results can be traced to the assumption set that
 * produced them.
 */

import type { IndustrialInputs } from "./industrial-calculator-engine";
import type { GridCapacityTreatment } from "./industrial-calculator-engine";

export const ARCHETYPE_ASSUMPTIONS_VERSION = "2026.08-a1";
export const ARCHETYPE_ASSUMPTIONS_NOTE =
  "Archetype defaults are preliminary screening assumptions (version " +
  ARCHETYPE_ASSUMPTIONS_VERSION +
  "), compiled from public Finnish market references — not measured customer data and not supplier quotes. " +
  "Actual interval data, tariffs and RFQ pricing always override these values.";

export type ArchetypeId =
  | "ev_charging"
  | "supermarket"
  | "hotel"
  | "warehouse"
  | "apartment";

export interface ArchetypeStreamGuidance {
  stream: string;
  relevance: "primary" | "secondary" | "situational";
  note: string;
}

/** Partial defaults an archetype seeds into the calculator. */
export interface ArchetypeDefaults {
  site: Partial<IndustrialInputs["site"]>;
  battery: Partial<Pick<IndustrialInputs["battery"], "ratedPowerMW" | "ratedEnergyMWh">>;
  revenue: Partial<
    Pick<
      IndustrialInputs["revenue"],
      | "arbitrageEnabled"
      | "arbitrageCyclesPerYear"
      | "peakReductionEnabled"
      | "reduciblePeakKw"
      | "selfConsumptionEnabled"
      | "evChargingEnabled"
      | "evChargerCapacityKw"
      | "evAnnualChargingMWh"
      | "gridCapacityTreatment"
    >
  >;
  /**
   * When present, CAPEX is derived per scenario as
   * ratedEnergyMWh × 1000 × rate (EUR/kWh).
   * Base rate also sets the all-in CAPEX benchmark for O&M scaling.
   * Null → all scenarios share the same all-in CAPEX (standard behaviour).
   */
  capexScenarioRates?: { conservative: number; base: number; upside: number };
}

export interface SiteArchetype {
  id: ArchetypeId;
  label: string;
  description: string;
  /** Screening guidance: which value streams typically matter for this site type. */
  streamGuidance: ArchetypeStreamGuidance[];
  /** Typical screening ranges shown to the user (informational only). */
  screeningNotes: string[];
  defaults: ArchetypeDefaults;
}

export const SITE_ARCHETYPES: SiteArchetype[] = [
  {
    id: "ev_charging",
    label: "EV Charging Hub",
    description:
      "Public or depot EV charging site. Spiky, coincident charging load drives very high demand peaks relative to energy volume.",
    streamGuidance: [
      { stream: "EV charging optimisation", relevance: "primary", note: "Buffer charger peaks so grid connection and demand charges stay small relative to installed charger capacity." },
      { stream: "Grid connection / upgrade deferral", relevance: "primary", note: "Often the decisive stream: a battery can avoid or defer a costly connection upgrade when charger capacity exceeds the existing connection." },
      { stream: "Peak shaving", relevance: "secondary", note: "Demand-charge savings on top of connection deferral — do not count the same avoided kW twice." },
      { stream: "Spot arbitrage", relevance: "situational", note: "Limited: the battery is usually reserved for charging peaks during opening hours." },
      { stream: "Reserve / VPP", relevance: "situational", note: "Possible overnight if the site is quiet; small assets typically need an aggregator." },
    ],
    screeningNotes: [
      "Load factor is typically very low (5–15%) — peaks are the whole story.",
      "Interval data at 15-minute resolution is near-essential: hourly averages hide charger coincidence peaks.",
    ],
    defaults: {
      site: {
        annualConsumptionMWh: 600,
        peakDemandKw: 900,
        contractedCapacityKw: 800,
        facilityType: "ev_charging",
        operatingHoursPerYear: 6_500,
        loadFactorPct: 10,
        energyTariffEur_kWh: 0.11,
        networkDemandChargeEur_kW_month: 8.0,
      },
      battery: { ratedPowerMW: 0.4, ratedEnergyMWh: 0.8 },
      revenue: {
        evChargingEnabled: true,
        evChargerCapacityKw: 1_000,
        evAnnualChargingMWh: 550,
        peakReductionEnabled: true,
        reduciblePeakKw: 300,
        gridCapacityTreatment: "deferred_n_years" as GridCapacityTreatment,
        arbitrageEnabled: false,
      },
      capexScenarioRates: { conservative: 600, base: 450, upside: 350 },
    },
  },
  {
    id: "supermarket",
    label: "Supermarket / Grocery",
    description:
      "Refrigeration-dominated, flat-ish base load with daytime peaks; often rooftop solar; resilience matters for cold chain.",
    streamGuidance: [
      { stream: "Peak shaving", relevance: "primary", note: "Refrigeration + HVAC coincidence peaks are shaveable without customer impact." },
      { stream: "Solar self-consumption", relevance: "primary", note: "Rooftop PV midday surplus vs evening refrigeration load is a natural storage fit." },
      { stream: "Spot arbitrage", relevance: "secondary", note: "Steady 24/7 load gives daily cycling headroom on spot tariffs." },
      { stream: "Resilience (cold chain)", relevance: "situational", note: "Avoided spoilage during outages can be material but must be valued explicitly by the customer, never assumed." },
      { stream: "Reserve / VPP", relevance: "situational", note: "Typically < 1 MW — requires aggregation; revenue not guaranteed." },
    ],
    screeningNotes: [
      "High load factor (45–65%) — energy volume supports arbitrage plus solar shifting.",
      "Resilience value is optional and customer-declared (e.g. insured spoilage exposure per outage).",
    ],
    defaults: {
      site: {
        annualConsumptionMWh: 1_800,
        peakDemandKw: 450,
        contractedCapacityKw: 500,
        facilityType: "supermarket",
        operatingHoursPerYear: 8_760,
        loadFactorPct: 55,
        solarCapacityKwp: 250,
        solarAnnualMWh: 220,
        energyTariffEur_kWh: 0.10,
        networkDemandChargeEur_kW_month: 7.0,
      },
      battery: { ratedPowerMW: 0.25, ratedEnergyMWh: 0.5 },
      revenue: {
        peakReductionEnabled: true,
        reduciblePeakKw: 120,
        selfConsumptionEnabled: true,
        arbitrageEnabled: true,
        arbitrageCyclesPerYear: 200,
      },
    },
  },
  {
    id: "hotel",
    label: "Hotel",
    description:
      "Morning/evening occupancy peaks, seasonal variation, kitchens and spa/HVAC loads; often interested in backup for guest services.",
    streamGuidance: [
      { stream: "Peak shaving", relevance: "primary", note: "Breakfast/evening coincidence peaks drive demand charges." },
      { stream: "Spot arbitrage", relevance: "secondary", note: "Night-valley charging against morning peaks works well on spot tariffs." },
      { stream: "Solar self-consumption", relevance: "secondary", note: "If PV present, midday surplus rarely matches evening peak — storage bridges it." },
      { stream: "Resilience", relevance: "situational", note: "Guest-service continuity value is customer-declared only." },
      { stream: "Reserve / VPP", relevance: "situational", note: "Sub-MW; aggregation required, revenue not guaranteed." },
    ],
    screeningNotes: [
      "Seasonality means a full 12 months of interval data is especially important before investment-grade sizing.",
    ],
    defaults: {
      site: {
        annualConsumptionMWh: 2_400,
        peakDemandKw: 650,
        contractedCapacityKw: 700,
        facilityType: "hotel",
        operatingHoursPerYear: 8_760,
        loadFactorPct: 42,
        energyTariffEur_kWh: 0.105,
        networkDemandChargeEur_kW_month: 7.5,
      },
      battery: { ratedPowerMW: 0.3, ratedEnergyMWh: 0.6 },
      revenue: {
        peakReductionEnabled: true,
        reduciblePeakKw: 150,
        arbitrageEnabled: true,
        arbitrageCyclesPerYear: 220,
      },
    },
  },
  {
    id: "warehouse",
    label: "Warehouse / Logistics",
    description:
      "Shift-driven load with forklift/automation charging; growing electric truck fleet charging; often large roofs suited to PV.",
    streamGuidance: [
      { stream: "Peak shaving", relevance: "primary", note: "Shift start-up and vehicle-charging coincidence peaks." },
      { stream: "EV / fleet charging optimisation", relevance: "primary", note: "Overnight truck or forklift charging benefits from managed buffering — same logic as an EV hub." },
      { stream: "Solar self-consumption", relevance: "secondary", note: "Large roofs make PV + storage a common combination." },
      { stream: "Spot arbitrage", relevance: "secondary", note: "Predictable shift patterns leave defined idle windows for cycling." },
      { stream: "Reserve / VPP", relevance: "situational", note: "Aggregation usually required below ~1 MW committed." },
    ],
    screeningNotes: [
      "If fleet electrification is planned, size the connection analysis on the future charging load, not today's.",
    ],
    defaults: {
      site: {
        annualConsumptionMWh: 3_500,
        peakDemandKw: 1_100,
        contractedCapacityKw: 1_200,
        facilityType: "warehouse",
        operatingHoursPerYear: 6_000,
        loadFactorPct: 36,
        solarCapacityKwp: 400,
        solarAnnualMWh: 350,
        energyTariffEur_kWh: 0.095,
        networkDemandChargeEur_kW_month: 7.5,
      },
      battery: { ratedPowerMW: 0.5, ratedEnergyMWh: 1.0 },
      revenue: {
        peakReductionEnabled: true,
        reduciblePeakKw: 300,
        selfConsumptionEnabled: true,
        arbitrageEnabled: true,
        arbitrageCyclesPerYear: 180,
        evChargingEnabled: false,
      },
    },
  },
  {
    id: "apartment",
    label: "Apartment Building / Property",
    description:
      "Housing-company (taloyhtiö) profile: evening residential peaks, shared saunas/laundry, growing resident EV charging, sometimes PV.",
    streamGuidance: [
      { stream: "Peak shaving", relevance: "primary", note: "Evening + sauna/laundry coincidence peaks; capacity-tariff DSOs make this concrete." },
      { stream: "EV charging optimisation", relevance: "secondary", note: "Resident charging is shifting evening peaks upward year over year." },
      { stream: "Solar self-consumption", relevance: "secondary", note: "With Finnish energy-community netting, PV + storage benefits are shared across apartments." },
      { stream: "Spot arbitrage", relevance: "secondary", note: "Works on spot-priced common electricity; modest volumes." },
      { stream: "Reserve / VPP", relevance: "situational", note: "Far below 1 MW — only via an aggregator pool; treat as upside, never base case." },
    ],
    screeningNotes: [
      "Decisions are board-driven: indicative screening is usually the right depth until the housing company commissions metering data.",
    ],
    defaults: {
      site: {
        annualConsumptionMWh: 350,
        peakDemandKw: 140,
        contractedCapacityKw: 160,
        facilityType: "apartment",
        operatingHoursPerYear: 8_760,
        loadFactorPct: 29,
        energyTariffEur_kWh: 0.115,
        networkDemandChargeEur_kW_month: 6.5,
      },
      battery: { ratedPowerMW: 0.06, ratedEnergyMWh: 0.12 },
      revenue: {
        peakReductionEnabled: true,
        reduciblePeakKw: 40,
        arbitrageEnabled: true,
        arbitrageCyclesPerYear: 200,
        evChargingEnabled: false,
      },
    },
  },
];

export function getArchetype(id: ArchetypeId): SiteArchetype {
  const a = SITE_ARCHETYPES.find(x => x.id === id);
  if (!a) throw new Error(`Unknown archetype: ${id}`);
  return a;
}

/**
 * Preliminary screening benchmark for sub-1 MW / small-MW C&I systems, all-in
 * installed EUR per kWh (battery + PCS + EPC + grid work). Deliberately at the
 * upper end of the 1–10 MW band because small systems carry proportionally
 * higher fixed costs. Replaced by actual supplier quotes for any decision.
 */
const ARCHETYPE_BENCHMARK_CAPEX_EUR_KWH = 850;
/** Annual fixed O&M as a share of CAPEX (screening benchmark). */
const ARCHETYPE_FIXED_OM_PCT_OF_CAPEX = 1.5;
/**
 * EMS / SCADA / remote-monitoring software as a share of CAPEX (screening benchmark).
 * Derived from INDUSTRIAL_DEFAULTS: €25,000 / €15,000,000 CAPEX ≈ 0.167 %/yr.
 * Scales the emsSoftwareEur_year default proportionally to system size so that
 * small archetypes (e.g. 400 kW / €360k EV hub → ~€600/yr) are not saddled with
 * the large-system default (€25,000/yr) that was calibrated for 5 MW / €15 M projects.
 * Users retain a manual override in the OPEX panel.
 */
const ARCHETYPE_EMS_SOFTWARE_PCT_OF_CAPEX = 0.167;

/**
 * Merge archetype defaults into a full input object.
 * Archetype values only pre-fill; the caller applies actual customer data on
 * top of whatever this returns (customer data always wins).
 *
 * CAPEX and fixed O&M are rescaled to the archetype's battery size using the
 * screening benchmark above — otherwise a 0.25 MWh archetype would inherit a
 * multi-MW default budget and every archetype would screen as unviable for the
 * wrong reason.
 */
export function applyArchetypeDefaults(
  inputs: IndustrialInputs,
  archetype: SiteArchetype,
): IndustrialInputs {
  const battery = { ...inputs.battery, ...archetype.defaults.battery };

  // Use archetype base rate when scenario rates are supplied; fall back to
  // the generic benchmark for archetypes without scenario-specific pricing.
  const capexRateEur_kWh =
    archetype.defaults.capexScenarioRates?.base ?? ARCHETYPE_BENCHMARK_CAPEX_EUR_KWH;
  const benchmarkCapex = Math.round(battery.ratedEnergyMWh * 1_000 * capexRateEur_kWh);

  return {
    ...inputs,
    site: { ...inputs.site, ...archetype.defaults.site },
    battery,
    capex: {
      ...inputs.capex,
      useAllInOverride: true,
      allInCapexEur: benchmarkCapex,
      // Store scenario rates so the engine can derive Conservative/Upside CAPEX.
      capexScenarioRates: archetype.defaults.capexScenarioRates ?? null,
    },
    opex: {
      ...inputs.opex,
      fixedOMEur_year: Math.round(benchmarkCapex * ARCHETYPE_FIXED_OM_PCT_OF_CAPEX / 100),
      // Scale EMS/software proportionally to system CAPEX rather than inheriting the
      // generic €25,000/yr industrial default (calibrated for 5 MW / €15 M systems).
      emsSoftwareEur_year: Math.round(benchmarkCapex * ARCHETYPE_EMS_SOFTWARE_PCT_OF_CAPEX / 100),
    },
    revenue: { ...inputs.revenue, ...archetype.defaults.revenue },
  };
}
