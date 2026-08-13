/**
 * Industrial/C&I BESS — Site Archetypes
 *
 * Six load archetypes used ONLY for preliminary defaults and opportunity
 * screening. They are NOT real customer economics: every figure below is a
 * versioned planning assumption that MUST be overridden by actual customer
 * data (interval consumption, tariff sheets, supplier/RFQ pricing) before any
 * investment-grade conclusion is drawn.
 *
 * Versioning: bump ARCHETYPE_ASSUMPTIONS_VERSION whenever any default here
 * changes, so saved results can be traced to the assumption set that
 * produced them.
 */

import type { IndustrialInputs, DataCentreInputs } from "./industrial-calculator-engine";
import type { GridCapacityTreatment } from "./industrial-calculator-engine";

export const ARCHETYPE_ASSUMPTIONS_VERSION = "2026.08-a8";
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
  | "apartment"
  | "data_centre"
  | "manufacturing";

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
      | "arbitrageDiffEur_kWh"
      | "peakReductionEnabled"
      | "reduciblePeakKw"
      | "demandChargeEur_kW_month"
      | "selfConsumptionEnabled"
      | "selfConsumptionImprovementPct"
      | "gridPurchasePriceEur_kWh"
      | "exportRateEur_kWh"
      | "evChargingEnabled"
      | "evChargerCapacityKw"
      | "evAnnualChargingMWh"
      | "gridCapacityTreatment"
      | "resilienceEnabled"
      | "reserveServices"
    >
  >;
  /**
   * Terminal OPEX overrides an archetype can impose.
   * Only decommissioningEur and residualValueEur are archetype-settable —
   * all running OPEX rates (fixedOM, insurance, EMS, varOM) are applied
   * engine-side via SCENARIO_FACTORS and must not be seeded here.
   * When absent the caller's current values are preserved.
   */
  opex?: Partial<Pick<IndustrialInputs["opex"], "decommissioningEur" | "residualValueEur">>;
  /**
   * When present, CAPEX is derived per scenario as
   * ratedEnergyMWh × 1000 × rate (EUR/kWh).
   * Base rate also sets the all-in CAPEX benchmark for O&M scaling.
   * Null → all scenarios share the same all-in CAPEX (standard behaviour).
   */
  capexScenarioRates?: { conservative: number; base: number; upside: number };
  /**
   * Data Centre-specific engineering defaults. Present only for the
   * data_centre archetype. These are conservative screening assumptions
   * that must be replaced by actual site engineering data.
   */
  dataCentre?: Partial<DataCentreInputs>;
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
    id: "data_centre",
    label: "Data Centre",
    description:
      "Hyperscale, co-lo or enterprise DC. 24/7 critical IT load; UPS topology + resilience reserve must be ring-fenced before any commercial dispatch. Requires engineering review.",
    streamGuidance: [
      { stream: "UPS runtime extension / resilience", relevance: "primary", note: "Extending UPS hold-up time beyond the standard 10–15 min bridging window is often the decisive value proposition. Must be sized against confirmed critical load, not gross IT load." },
      { stream: "Grid connection deferral / avoided upgrade", relevance: "primary", note: "DC expansion headroom is frequently gated by grid connection capacity. A BESS can defer or avoid a costly upgrade when paired with planned IT load growth." },
      { stream: "Peak shaving / demand charge", relevance: "secondary", note: "Commercial dispatch portion (after ring-fencing) can shave metered demand peaks. DC load is very flat, so reducible peaks are typically smaller than other archetypes." },
      { stream: "Spot arbitrage", relevance: "situational", note: "Only the commercial dispatch fraction may cycle for arbitrage. Reliability-first operators typically exclude arbitrage; include only if operations team explicitly agrees." },
      { stream: "Reserve / VPP", relevance: "situational", note: "Very rare for customer-owned DC BESS — SLA requirements and grid code prequalification timelines are significant barriers. Treat as long-term optionality, not base-case revenue." },
    ],
    screeningNotes: [
      "Ring-fencing must be confirmed by a qualified power systems or critical-facilities engineer — automated results are indicative only.",
      "UPS topology (N, N+1, 2N) determines how much new BESS capacity is additional vs. redundant and which fraction can be commercially dispatched.",
      "Generator presence/absence is critical: a DC without a generator must hold much more energy in reserve than one with 10-second auto-transfer.",
      "DC load is extremely flat (load factor 85–95%) — daily cycling headroom is limited; peak-shaving opportunity is smaller than the nameplate peak suggests.",
      "Fire suppression requirements (NFPA 855, FM Global, EN 62933) for BESS co-located with IT equipment must be addressed before site engineering.",
    ],
    defaults: {
      site: {
        annualConsumptionMWh: 10_500,
        peakDemandKw: 1_200,
        contractedCapacityKw: 1_500,
        facilityType: "data_centre",
        operatingHoursPerYear: 8_760,
        loadFactorPct: 90,
        energyTariffEur_kWh: 0.095,
        networkDemandChargeEur_kW_month: 8.5,
      },
      battery: { ratedPowerMW: 1.0, ratedEnergyMWh: 2.0 },
      revenue: {
        peakReductionEnabled: true,
        reduciblePeakKw: 150,
        arbitrageEnabled: false,
        resilienceEnabled: true,
        gridCapacityTreatment: "deferred_n_years" as GridCapacityTreatment,
        // Reserve / VPP — all seven products explicitly disabled at 0 MW committed.
        // Without this block the INDUSTRIAL_DEFAULTS FCR-N (2 MW active) would be
        // inherited, creating a phantom 2 MW reserve commitment against a 1 MW
        // rated BESS. SLA/reliability requirements and grid-code prequalification
        // timelines make reserve participation rare for customer-owned DC BESS.
        reserveServices: [
          { product: "FCR-N",      enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h: 25.30, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  5, activationEnergyMWhPerYear:  50 },
          { product: "FCR-D-Up",   enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  4.00, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "FCR-D-Down", enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  8.66, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "aFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 80, activationEnergyMWhPerYear: 200 },
          { product: "aFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 150 },
          { product: "mFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 100 },
          { product: "mFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 40, activationEnergyMWhPerYear:  80 },
        ],
      },
      capexScenarioRates: { conservative: 650, base: 500, upside: 400 },
      dataCentre: {
        itLoadKw: 800,
        pue: 1.5,
        gridConnectionKw: 1_500,
        upsTopology: "N+1",
        existingUpsCapacityKwh: 200,
        backupGeneratorKw: 1_200,
        criticalLoadKw: 400,
        minResilienceDurationMin: 15,
        plannedExpansionKw: 200,
        commercialDispatchFraction: 0.50,
        // Scenario-specific arbitrage spreads for DC reliability-first dispatch
        // (EUR/kWh). Replaces global arbitrageDiffEur_kWh for DC projects.
        // ScenarioFactors multipliers (0.70 / 1.00 / 1.20) still apply on top.
        arbitrageScenarioRates: { conservative: 0.030, base: 0.041, upside: 0.056 },
      },
    },
  },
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
        // Reserve / VPP — all seven products explicitly disabled at 0 MW committed.
        // Without this block the INDUSTRIAL_DEFAULTS FCR-N (2 MW active) would be
        // inherited, creating a phantom 2 MW reserve commitment against a 400 kW
        // rated BESS. EV-hub BESS is reserved for charger-peak buffering during
        // opening hours; overnight reserve is possible only via an aggregator.
        reserveServices: [
          { product: "FCR-N",      enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h: 25.30, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  5, activationEnergyMWhPerYear:  50 },
          { product: "FCR-D-Up",   enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  4.00, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "FCR-D-Down", enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  8.66, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "aFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 80, activationEnergyMWhPerYear: 200 },
          { product: "aFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 150 },
          { product: "mFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 100 },
          { product: "mFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 40, activationEnergyMWhPerYear:  80 },
        ],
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
      { stream: "Solar self-consumption", relevance: "primary", note: "Rooftop PV midday surplus vs evening refrigeration load is a natural storage fit. Note: daytime refrigeration + store load absorbs most PV natively — self-consumption improvement from BESS is typically 10–15%, not 20%+." },
      { stream: "Spot arbitrage", relevance: "secondary", note: "Steady 24/7 load gives daily cycling headroom on spot tariffs. Base spread assumption: €35/MWh (×0.70 Conservative / ×1.00 Base / ×1.20 Upside)." },
      { stream: "Resilience (cold chain)", relevance: "situational", note: "Avoided spoilage during outages can be material but must be valued explicitly by the customer, never assumed." },
      { stream: "Reserve / VPP", relevance: "situational", note: "Typically < 1 MW — requires aggregation; revenue not guaranteed. Disabled by default: 250 kW is below practical standalone FCR/aFRR thresholds." },
    ],
    screeningNotes: [
      "High load factor (45–65%) — energy volume supports arbitrage plus solar shifting.",
      "Resilience value is optional and customer-declared (e.g. insured spoilage exposure per outage).",
      "Benchmark assumptions (v2026.08-a4): 250 kW / 500 kWh LFP · 2 h duration · CAPEX €850/kWh flat = €425,000 (all scenarios) · demand charge €7.00/kW/month (aligned with network tariff) · solar SC improvement 10% (high daytime fridge/store load absorbs most PV natively) · grid purchase €95/MWh · export €30/MWh · arbitrage spread €35/MWh base · 200 cycles/yr · all Reserve/VPP services disabled · decommissioning and residual value = €0 (benchmark-scale terminal values) · 15-yr horizon · 8% WACC.",
    ],
    defaults: {
      site: {
        annualConsumptionMWh:           1_800,
        peakDemandKw:                   450,
        contractedCapacityKw:           500,
        facilityType:                   "supermarket",
        operatingHoursPerYear:          8_760,
        loadFactorPct:                  55,
        solarCapacityKwp:               250,
        solarAnnualMWh:                 220,
        energyTariffEur_kWh:            0.10,
        networkDemandChargeEur_kW_month: 7.0,
      },
      battery: { ratedPowerMW: 0.25, ratedEnergyMWh: 0.5 },
      // Terminal OPEX: large-system defaults (€300k decommissioning, €500k residual)
      // are calibrated for a 20 MWh fleet and are incompatible with a 500 kWh BESS.
      // Set to zero so they do not distort the benchmark NPV.
      opex: {
        decommissioningEur: 0,
        residualValueEur:   0,
      },
      revenue: {
        // Peak shaving — deterministic, scenario-invariant
        peakReductionEnabled:         true,
        reduciblePeakKw:              120,
        demandChargeEur_kW_month:     7.0,   // aligned with site.networkDemandChargeEur_kW_month

        // Solar self-consumption — deterministic, scenario-invariant
        selfConsumptionEnabled:           true,
        selfConsumptionImprovementPct:    10,    // conservative: daytime fridge/store load absorbs most PV natively
        gridPurchasePriceEur_kWh:         0.095, // Finnish C&I all-in supply tariff (ex-VAT)
        exportRateEur_kWh:                0.030, // excess PV export; editable per customer contract

        // Spot arbitrage — market-facing, scaled by scenario multiplier (×0.70 / ×1.00 / ×1.20)
        arbitrageEnabled:             true,
        arbitrageCyclesPerYear:       200,
        arbitrageDiffEur_kWh:         0.035, // €35/MWh Nord Pool FI base spread assumption

        // Reserve / VPP — disabled by default for sub-1 MW standalone systems
        // (250 kW is below practical FCR/aFRR standalone participation thresholds;
        // aggregation arrangements must be confirmed by the customer before enabling)
        reserveServices: [
          { product: "FCR-N",      enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h: 25.30, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  5, activationEnergyMWhPerYear:  50 },
          { product: "FCR-D-Up",   enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  4.00, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "FCR-D-Down", enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  8.66, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "aFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 80, activationEnergyMWhPerYear: 200 },
          { product: "aFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 150 },
          { product: "mFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 100 },
          { product: "mFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 40, activationEnergyMWhPerYear:  80 },
        ],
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
      // Terminal OPEX: large-system defaults (€300k decommissioning, €500k residual)
      // are calibrated for a 20 MWh fleet and are incompatible with a 600 kWh hotel BESS.
      // Set to zero so they do not distort the benchmark NPV.
      opex: {
        decommissioningEur: 0,
        residualValueEur:   0,
      },
      revenue: {
        // Peak shaving — deterministic, scenario-invariant
        peakReductionEnabled:         true,
        reduciblePeakKw:              150,
        demandChargeEur_kW_month:     7.5,   // aligned with site.networkDemandChargeEur_kW_month

        // Spot arbitrage — market-facing, scaled by scenario multiplier (×0.70 / ×1.00 / ×1.20)
        arbitrageEnabled:             true,
        arbitrageCyclesPerYear:       220,

        // Solar self-consumption — disabled by default (no PV assumed at screening).
        // If PV is confirmed, set selfConsumptionEnabled: true.
        // SC improvement capped at 15%: hotel evening HVAC/kitchen/sauna partially
        // absorbs daytime PV but not as completely as a manufacturing plant (10%);
        // 15% is appropriate for the hotel load shape.
        // Do NOT use the engine-wide 20% default.
        selfConsumptionImprovementPct: 15,

        // Reserve / VPP — all seven products disabled at 0 MW committed.
        // Rationale:
        //   (1) 300 kW is well below practical standalone FCR/aFRR thresholds;
        //       aggregation is required and must be confirmed before enabling.
        //   (2) Guest-comfort and HVAC constraints frequently conflict with the
        //       SOC headroom that reserve products demand.
        //   (3) FCR-N had no yearly-market tender in 2026 — projecting yearly-
        //       market FCR-N revenue is not appropriate for a 2025/2026 benchmark.
        // Without this block the INDUSTRIAL_DEFAULTS FCR-N (2 MW active) would be
        // inherited, creating a phantom 2 MW reserve commitment against a 300 kW
        // rated BESS (pDerate ≈ 0.14) and making all hotel economics meaningless.
        reserveServices: [
          { product: "FCR-N",      enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h: 25.30, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  5, activationEnergyMWhPerYear:  50 },
          { product: "FCR-D-Up",   enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  4.00, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "FCR-D-Down", enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  8.66, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "aFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 80, activationEnergyMWhPerYear: 200 },
          { product: "aFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 150 },
          { product: "mFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 100 },
          { product: "mFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 40, activationEnergyMWhPerYear:  80 },
        ],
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
      { stream: "EV / fleet charging optimisation", relevance: "primary", note: "Overnight truck or forklift charging benefits from managed buffering — same logic as an EV hub. Configure fleet inputs before enabling." },
      { stream: "Solar self-consumption", relevance: "secondary", note: "Large roofs make PV + storage a common combination. SC improvement conservatively set at 10%: daytime warehouse load (conveyors, forklifts, lighting) absorbs most PV natively during operating hours." },
      { stream: "Spot arbitrage", relevance: "secondary", note: "Predictable shift patterns leave defined idle windows for cycling. Base spread assumption: €35/MWh (×0.70 Conservative / ×1.00 Base / ×1.20 Upside)." },
      { stream: "Reserve / VPP", relevance: "situational", note: "Aggregation required below ~1 MW committed. Disabled by default: 500 kW is below practical standalone FCR/aFRR thresholds — confirm aggregator arrangement before enabling." },
    ],
    screeningNotes: [
      "If fleet electrification is planned, size the connection analysis on the future charging load, not today's.",
      "Benchmark assumptions (v2026.08-a5): 500 kW / 1,000 kWh LFP · 2 h duration · CAPEX €850/kWh flat = €850,000 (all scenarios) · demand charge €7.50/kW/month · solar SC improvement 10% (daytime operating load absorbs most PV natively) · grid purchase €95/MWh · export €30/MWh · arbitrage spread €35/MWh base · 180 cycles/yr · EV fleet charging disabled (configure fleet inputs before enabling) · all Reserve/VPP services disabled · decommissioning and residual value = €0 (benchmark-scale terminal values) · 15-yr horizon · 8% WACC.",
    ],
    defaults: {
      site: {
        annualConsumptionMWh:            3_500,
        peakDemandKw:                    1_100,
        contractedCapacityKw:            1_200,
        facilityType:                    "warehouse",
        operatingHoursPerYear:           6_000,
        loadFactorPct:                   36,
        solarCapacityKwp:                400,
        solarAnnualMWh:                  350,
        energyTariffEur_kWh:             0.095,
        networkDemandChargeEur_kW_month: 7.5,
      },
      battery: { ratedPowerMW: 0.5, ratedEnergyMWh: 1.0 },
      // Terminal OPEX: large-system defaults (€300k decommissioning, €500k residual)
      // are calibrated for a 20 MWh fleet and are incompatible with a 1 MWh BESS.
      // Set to zero so they do not distort the benchmark NPV.
      opex: {
        decommissioningEur: 0,
        residualValueEur:   0,
      },
      revenue: {
        // Peak shaving — deterministic, scenario-invariant
        peakReductionEnabled:         true,
        reduciblePeakKw:              300,
        demandChargeEur_kW_month:     7.5,   // aligned with site.networkDemandChargeEur_kW_month

        // Solar self-consumption — deterministic, scenario-invariant
        selfConsumptionEnabled:           true,
        selfConsumptionImprovementPct:    10,    // conservative: daytime warehouse load absorbs most PV natively during operating hours
        gridPurchasePriceEur_kWh:         0.095, // Finnish C&I all-in supply tariff (ex-VAT)
        exportRateEur_kWh:                0.030, // excess PV export; editable per customer contract

        // Spot arbitrage — market-facing, scaled by scenario multiplier (×0.70 / ×1.00 / ×1.20)
        arbitrageEnabled:             true,
        arbitrageCyclesPerYear:       180,
        arbitrageDiffEur_kWh:         0.035, // €35/MWh Nord Pool FI base spread assumption

        // EV / fleet charging — disabled at screening stage; configure fleet inputs before enabling
        evChargingEnabled:            false,

        // Reserve / VPP — disabled by default for sub-1 MW standalone systems
        // (500 kW is below practical FCR/aFRR standalone participation thresholds;
        // aggregation arrangements must be confirmed by the customer before enabling)
        reserveServices: [
          { product: "FCR-N",      enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h: 25.30, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  5, activationEnergyMWhPerYear:  50 },
          { product: "FCR-D-Up",   enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  4.00, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "FCR-D-Down", enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  8.66, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "aFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 80, activationEnergyMWhPerYear: 200 },
          { product: "aFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 150 },
          { product: "mFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 100 },
          { product: "mFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 40, activationEnergyMWhPerYear:  80 },
        ],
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
        // Reserve / VPP — all seven products explicitly disabled at 0 MW committed.
        // Without this block the INDUSTRIAL_DEFAULTS FCR-N (2 MW active) would be
        // inherited, creating a phantom 2 MW reserve commitment against a 60 kW
        // rated BESS (far below any standalone or aggregated FCR threshold).
        // Apartment/property BESS participates in reserve only via an aggregator pool.
        reserveServices: [
          { product: "FCR-N",      enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h: 25.30, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  5, activationEnergyMWhPerYear:  50 },
          { product: "FCR-D-Up",   enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  4.00, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "FCR-D-Down", enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  8.66, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "aFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 80, activationEnergyMWhPerYear: 200 },
          { product: "aFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 150 },
          { product: "mFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 100 },
          { product: "mFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 40, activationEnergyMWhPerYear:  80 },
        ],
      },
    },
  },
  {
    id: "manufacturing",
    label: "Manufacturing / Industrial Process",
    description:
      "Two-shift Finnish factory or industrial process plant. Shift-driven load profile with production peaks at shift start-up, compressor and process-load cycling, and structured idle windows between shifts and at weekends. Economics are highly process-specific: actual interval data and tariff confirmation are required before any investment-grade conclusion is drawn.",
    streamGuidance: [
      {
        stream: "Peak shaving / demand charge",
        relevance: "primary",
        note: "Shift start-up coincidence and compressor/process peaks are the primary target. Demand-charge savings are deterministic and scenario-invariant — the most reliable value stream for manufacturing.",
      },
      {
        stream: "Grid connection deferral / avoided upgrade",
        relevance: "primary",
        note: "Manufacturing sites frequently operate at or above their contracted connection capacity during production peaks. A BESS that can shave the peak below the contracted threshold can defer or avoid a costly grid upgrade. Confirm the measured peak vs. contracted capacity before treating this as a base-case value stream.",
      },
      {
        stream: "Spot arbitrage",
        relevance: "secondary",
        note: "Two-shift operation leaves a defined overnight idle window and inter-shift gap suitable for valley-charging. 180 cycles/yr is a conservative screening assumption; actual cycle count depends on shift schedule and Nord Pool spread. Base spread assumption: €35/MWh (×0.70 Conservative / ×1.00 Base / ×1.20 Upside).",
      },
      {
        stream: "Solar self-consumption",
        relevance: "situational",
        note: "Where a large factory roof carries PV, storage shifts midday surplus to afternoon production. SC improvement is conservatively set at 10%: daytime process load absorbs most PV natively. Solar must be confirmed before enabling.",
      },
      {
        stream: "Reserve / VPP",
        relevance: "situational",
        note: "1 MW is at the practical standalone FCR/aFRR participation threshold; aggregation is typically required. Process uptime requirements often conflict with the SOC headroom reserve products demand. All reserve services are disabled by default — confirm aggregator arrangement and process compatibility before enabling.",
      },
      {
        stream: "Process load flexibility",
        relevance: "situational",
        note: "Deferrable process loads (compressors, pre-heating, compressed-air buffers, cold stores) can provide demand-response value beyond what the BESS alone delivers. This is not modelled as a separate revenue stream — process-specific flexibility requires engineering and customer validation before it can be quantified. Where confirmed, express it as additional arbitrage cycles or as reserve-service participation.",
      },
    ],
    screeningNotes: [
      "Manufacturing economics are highly process-specific. Shift patterns, process load profiles, and connection constraints vary widely between sites — archetype defaults are a coarse starting point only.",
      "This benchmark is calibrated for a two-shift (≈4,000 h/yr) medium Finnish factory with a deliberate grid constraint (peak demand 1,400 kW > contracted 1,200 kW) to demonstrate the BESS eligibility gate. Replace with site-measured values before any investment-grade use.",
      "Process load flexibility (compressors, pre-heating, demand-response) is NOT modelled as a separate revenue stream. Site-specific flexibility requires engineering and customer validation before quantification.",
      "Grid deferral benefit (deferred_n_years) is treated as a one-time capital offset at project start, not recurring annual revenue. It is deterministic and not varied across Conservative/Base/Upside scenarios.",
      "The universal grid-deferral eligibility gate requires that the BESS candidate can physically shave site peak to at or below the contracted capacity. Candidates below the threshold are suppressed to €0 grid benefit.",
      "All seven reserve/VPP services are disabled by default. The 1 MW rated BESS is at the lower end of practical standalone FCR/aFRR participation; an aggregator arrangement must be confirmed before enabling.",
      "Decommissioning cost and residual value are set to zero: the large-system defaults (€300 k / €500 k) are calibrated for a 20 MWh fleet and are incompatible with a 2 MWh benchmark-scale BESS.",
      "Benchmark assumptions (v2026.08-a6): 1,000 kW / 2,000 kWh LFP · 2 h duration · CAPEX €850/kWh flat = €1,700,000 (all scenarios) · demand charge €8.00/kW/month · solar SC improvement 10% (daytime process load absorbs most PV natively) · grid purchase €95/MWh · export €30/MWh · arbitrage spread €35/MWh base · 180 cycles/yr · EV fleet disabled · all Reserve/VPP services disabled · decommissioning and residual value = €0 · grid treatment deferred_n_years (one-time capital offset) · 15-yr horizon · 8% WACC.",
    ],
    defaults: {
      site: {
        annualConsumptionMWh:            5_500,
        peakDemandKw:                    1_400,
        // Contracted capacity deliberately set BELOW peak demand to demonstrate
        // the universal grid-deferral eligibility gate: 1,400 kW peak > 1,200 kW
        // contracted → 200 kW shortfall. Only BESS candidates whose reducible peak
        // ≥ 200 kW qualify for the grid-upgrade deferral benefit.
        contractedCapacityKw:            1_200,
        facilityType:                    "manufacturing",
        // Two-shift operation: ≈16 h/day × 5 d/wk × 50 wk ≈ 4,000 h/yr.
        operatingHoursPerYear:           4_000,
        // Load factor 45%: realistic for a shift-driven plant with production
        // peaks, inter-shift idle, and weekend shutdowns. (Three-shift / continuous
        // process would be 55–70%; 65%/5,500 h is fleet-scale and not appropriate here.)
        loadFactorPct:                   45,
        solarCapacityKwp:                0,    // pre-filled at 0; manufacturing roof structures vary — configure if PV is present
        solarAnnualMWh:                  0,
        energyTariffEur_kWh:             0.095,
        networkDemandChargeEur_kW_month: 8.0,  // mid-range Finnish industrial DSO tehomaksu
      },
      battery: { ratedPowerMW: 1.0, ratedEnergyMWh: 2.0 },
      // Terminal OPEX: large-system defaults (€300 k decommissioning, €500 k residual)
      // are calibrated for a 20 MWh fleet and are incompatible with a 2 MWh BESS.
      // Set to zero so they do not distort the benchmark NPV. Replace with actual
      // decommissioning quotes for investment-grade analysis.
      opex: {
        decommissioningEur: 0,
        residualValueEur:   0,
      },
      revenue: {
        // ── Peak shaving ─────────────────────────────────────────────────────────
        // 300 kW reducible out of 1,400 kW site peak (21%).
        // Targets shift start-up coincidence and compressor/process peaks.
        // At the 0.5× sizing candidate (500 kW, shaves 150 kW < 200 kW required):
        //   → grid-deferral benefit suppressed by eligibility gate.
        // At the 0.75× candidate (750 kW, shaves 225 kW ≥ 200 kW required):
        //   → grid-deferral benefit retained.
        peakReductionEnabled:         true,
        reduciblePeakKw:              300,
        demandChargeEur_kW_month:     8.0,   // aligned with site.networkDemandChargeEur_kW_month

        // ── Solar self-consumption ───────────────────────────────────────────────
        // Disabled by default (no PV assumed). If PV is confirmed:
        //   - set selfConsumptionEnabled: true
        //   - SC improvement capped at 10%: daytime process load absorbs most PV
        //     natively, same conservative treatment as warehouse and supermarket.
        //   - Do NOT use the engine-wide 20% default.
        selfConsumptionEnabled:           false,
        selfConsumptionImprovementPct:    10,
        gridPurchasePriceEur_kWh:         0.095,
        exportRateEur_kWh:                0.030,

        // ── Spot arbitrage ───────────────────────────────────────────────────────
        // Two-shift idle windows (overnight + inter-shift) support valley charging.
        // 180 cycles/yr is conservative; three-shift or continuous process sites
        // with tighter windows would use fewer. Not all idle hours are usable —
        // production restarts, maintenance windows, and weekend shutdowns reduce
        // effective cycling headroom.
        arbitrageEnabled:             true,
        arbitrageCyclesPerYear:       180,
        arbitrageDiffEur_kWh:         0.035, // €35/MWh Nord Pool FI base spread

        // ── Grid capacity treatment ──────────────────────────────────────────────
        // "deferred_n_years": one-time capital offset (PV of avoided/deferred
        // grid upgrade cost). Deterministic — not varied across scenarios.
        // Demonstrates the universal eligibility gate:
        //   contractedCapacityKw 1,200 kW < peakDemandKw 1,400 kW → 200 kW gap.
        //   Only candidates with reduciblePeakKw ≥ 200 kW qualify.
        gridCapacityTreatment: "deferred_n_years" as GridCapacityTreatment,

        // ── EV / fleet charging ──────────────────────────────────────────────────
        evChargingEnabled:            false,

        // ── Resilience ───────────────────────────────────────────────────────────
        // Process-continuity value is highly site-specific (lost-production cost,
        // insurance, SLA penalties). Must be customer-declared — never assumed.
        resilienceEnabled:            false,

        // ── Reserve / VPP services ───────────────────────────────────────────────
        // All seven products disabled at 0 MW committed.
        // Rationale:
        //   (1) 1 MW is at the lower end of practical standalone FCR/aFRR
        //       participation thresholds; aggregation is required below ~1 MW
        //       committed and must be confirmed.
        //   (2) Process uptime requirements frequently conflict with the SOC
        //       headroom that reserve products demand (FCR-N: must hold ~50% SOC).
        //   (3) FCR-N had no yearly-market tender in 2026 — projecting yearly-
        //       market FCR-N revenue is not appropriate for a 2025/2026 benchmark.
        // Enable only after confirming aggregator arrangement and process
        // compatibility with the customer and their operations team.
        reserveServices: [
          { product: "FCR-N",      enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h: 25.30, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  5, activationEnergyMWhPerYear:  50 },
          { product: "FCR-D-Up",   enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  4.00, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "FCR-D-Down", enabled: false, committedMW: 0, eligibleCapacityPct: 90, capacityPriceEur_MW_h:  8.66, eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: false, activationEnergyRevenueEur_MWh:  3, activationEnergyMWhPerYear:  30 },
          { product: "aFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 80, activationEnergyMWhPerYear: 200 },
          { product: "aFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 150 },
          { product: "mFRR-Up",    enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 60, activationEnergyMWhPerYear: 100 },
          { product: "mFRR-Down",  enabled: false, committedMW: 0, eligibleCapacityPct: 80, capacityPriceEur_MW_h:  0,    eligibleHoursPerYear: 8_760, aggregatorSharePct: 15, activationEnergyEnabled: true,  activationEnergyRevenueEur_MWh: 40, activationEnergyMWhPerYear:  80 },
        ],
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
// Note: OPEX rates (fixed O&M, insurance, EMS/software, variable O&M) are now
// embedded in SCENARIO_FACTORS inside industrial-calculator-engine.ts and applied
// engine-side per scenario. The archetype no longer pre-fills OpexInputs rate
// fields — those are superseded by the scenario-specific rates.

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

  // Data Centre: merge archetype DC defaults over current DC inputs (or use defaults
  // when no prior DC state exists). Non-DC archetypes clear dataCentre to undefined.
  const dataCentre: IndustrialInputs["dataCentre"] = archetype.defaults.dataCentre
    ? {
        itLoadKw:                   archetype.defaults.dataCentre.itLoadKw                   ?? 800,
        pue:                        archetype.defaults.dataCentre.pue                        ?? 1.5,
        gridConnectionKw:           archetype.defaults.dataCentre.gridConnectionKw           ?? 1_500,
        upsTopology:                archetype.defaults.dataCentre.upsTopology                ?? "N+1",
        existingUpsCapacityKwh:     archetype.defaults.dataCentre.existingUpsCapacityKwh     ?? 200,
        backupGeneratorKw:          archetype.defaults.dataCentre.backupGeneratorKw          ?? 0,
        criticalLoadKw:             archetype.defaults.dataCentre.criticalLoadKw             ?? 400,
        minResilienceDurationMin:   archetype.defaults.dataCentre.minResilienceDurationMin   ?? 15,
        plannedExpansionKw:         archetype.defaults.dataCentre.plannedExpansionKw         ?? 0,
        commercialDispatchFraction: archetype.defaults.dataCentre.commercialDispatchFraction ?? 0.50,
        arbitrageScenarioRates: archetype.defaults.dataCentre.arbitrageScenarioRates,
        // Merge over any prior DC state the user may have edited
        ...inputs.dataCentre,
        // Re-apply archetype defaults that the user has NOT explicitly overridden
        // (archetype wins over generic engine defaults, user inputs win over archetype)
        ...archetype.defaults.dataCentre,
      }
    : undefined; // Non-DC archetypes: clear DC inputs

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
    // OPEX rates (fixedOM, insurance, EMS, varOM) are now applied engine-side via
    // SCENARIO_FACTORS — each Conservative/Base/Upside scenario uses its own research-backed
    // rates × CAPEX. Only terminal values (decommissioning, residualValue) live in opex inputs
    // and can be overridden per-archetype (e.g. supermarket sets both to zero — the 20 MWh
    // large-system defaults are incompatible with a 500 kWh benchmark-scale BESS).
    opex: { ...inputs.opex, ...archetype.defaults.opex },
    revenue: { ...inputs.revenue, ...archetype.defaults.revenue },
    dataCentre,
  };
}
