/**
 * Industrial BESS Feasibility Engine — Reference Data & Defaults
 *
 * Fingrid yearly-market reserve data: CC-BY 4.0
 * https://avoin.fingrid.fi/
 *
 * All prices and volumes are HISTORICAL reference values from Fingrid's
 * published yearly-market tender results. They are NOT forecasts of future
 * clearing prices, guaranteed revenues, or investment advice.
 */

// ─── Fingrid Yearly-Market Reference (verified official data) ─────────────────

export const FINGRID_REFERENCE = {
  meta: {
    source: "Fingrid Open Data — Yearly Reserve Market Tender Results",
    licence: "CC-BY 4.0",
    sourceUrl: "https://avoin.fingrid.fi/",
    disclaimer:
      "These are historical yearly-market clearing prices and procured volumes from Fingrid's published tender results. " +
      "They are provided for reference and internal screening purposes only. Past market prices do not predict future clearing. " +
      "Hourly, weekly and daily reserve markets set separate prices not reflected here. " +
      "All assets must meet Fingrid product-specific technical requirements and complete prequalification before participating in any reserve market.",
  },

  products: {
    "FCR-N": {
      label: "FCR-N (Frequency Containment Reserve for Normal Operation)",
      description: "Symmetric ±200 mHz band; must maintain ~50% SOC; procured in yearly, weekly and hourly markets",
      yearly: {
        2025: { priceEur_MW_h: 25.30, procuredMW: 52.5, note: null },
        2026: {
          priceEur_MW_h: null,
          procuredMW: 0,
          note: "No yearly-market tender was conducted for FCR-N in 2026. FCR-N capacity is procured through shorter-term markets. Do not assume yearly-market availability for FCR-N in project revenue modelling without confirming current Fingrid procurement strategy.",
        },
      },
    },
    "FCR-D-Up": {
      label: "FCR-D Up (Frequency Containment Reserve for Disturbances — Upward)",
      description: "Upward activation on frequency < 49.5 Hz; requires available upward capacity",
      yearly: {
        2025: { priceEur_MW_h: 4.00, procuredMW: 292.4, note: null },
        2026: { priceEur_MW_h: 3.50, procuredMW: 237.0, note: null },
      },
    },
    "FCR-D-Down": {
      label: "FCR-D Down (Frequency Containment Reserve for Disturbances — Downward)",
      description: "Downward activation on frequency > 50.5 Hz; requires available charging capacity",
      yearly: {
        2025: { priceEur_MW_h: 8.66, procuredMW: 202.6, note: null },
        2026: { priceEur_MW_h: 6.00, procuredMW: 163.0, note: null },
      },
    },
    "aFRR-Up": {
      label: "aFRR Up (Automatic Frequency Restoration Reserve — Upward)",
      description: "Automatic secondary regulation; fast activation; separate Nordic aFRR capacity market",
      yearly: { note: "aFRR capacity market prices vary; consult Fingrid Open Data API for current published data." },
    },
    "aFRR-Down": {
      label: "aFRR Down (Automatic Frequency Restoration Reserve — Downward)",
      description: "Automatic secondary regulation downward; separate Nordic aFRR capacity market",
      yearly: { note: "aFRR capacity market prices vary; consult Fingrid Open Data API for current published data." },
    },
    "mFRR-Up": {
      label: "mFRR Up (Manual Frequency Restoration Reserve — Upward)",
      description: "Manual tertiary balancing; activated by TSO; energy-only payments; Nordic mFRR market",
      yearly: { note: "mFRR is an energy-only market (no capacity payment). Revenues depend on activation frequency and energy bid prices." },
    },
    "mFRR-Down": {
      label: "mFRR Down (Manual Frequency Restoration Reserve — Downward)",
      description: "Manual tertiary balancing downward; Nordic mFRR market",
      yearly: { note: "mFRR is an energy-only market. Revenues depend on activation frequency and energy bid prices." },
    },
  },
} as const;

// ─── Industrial BESS Technical Benchmarks ─────────────────────────────────────
// These are indicative industry benchmarks for LFP (Lithium Iron Phosphate)
// grid-scale BESS, Finnish/Nordic market 2024-2025.

export const INDUSTRIAL_BENCHMARKS = {
  battery: {
    usableDoDPct: 90,           // % of nameplate usable (LFP: 80-95%)
    roundTripEfficiencyPct: 88, // AC-AC RTE (LFP: 85-92%)
    availabilityPct: 97,        // Annual availability (incl. maintenance)
    calendarDegPctPerYear: 2.5, // Conservative for LFP at moderate temperatures
    maxCyclesPerYear_4h: 365,   // ~1 cycle/day for 4h systems
    maxCyclesPerYear_2h: 500,   // ~1.4 cycles/day for 2h systems
    warrantyLifeYears: 15,      // Typical LFP warranty period
    endOfLifeCapacityPct: 70,   // Retained capacity at end-of-warranty (typical)
  },
  capexEur_kWh: {
    // All-in installed EUR/kWh (system, integration, grid connection), FI 2024-2025
    industrial_1_10MW:  { low: 600, mid: 750, high: 900 },
    industrial_10_50MW: { low: 500, mid: 625, high: 750 },
    utility_50MW_plus:  { low: 400, mid: 525, high: 650 },
  },
  opexEur_kWh_year: {
    // Annual fixed O&M as % of CAPEX: typically 1-2%
    fixedOMpctOfCapex: { low: 1.0, mid: 1.5, high: 2.0 },
    variableEur_MWh:   { low: 1.0, mid: 1.5, high: 2.5 },
  },
} as const;

// ─── Default Inputs for the Feasibility Engine ────────────────────────────────

export const INDUSTRIAL_DEFAULTS = {
  site: {
    annualConsumptionMWh: 15_000,
    peakDemandKw: 3_500,
    contractedCapacityKw: 4_000,
    facilityType: "industrial",
    operatingHoursPerYear: 5_500,
    loadFactorPct: 65,
    solarCapacityKwp: 0,
    solarAnnualMWh: 0,
    windCapacityKw: 0,
    windAnnualMWh: 0,
    energyTariffEur_kWh: 0.095,
    networkDemandChargeEur_kW_month: 7.50,
    peakEnergyPremiumEur_kWh: 0.020,
  },
  battery: {
    ratedPowerMW: 5,
    ratedEnergyMWh: 20,
    usableDoDPct: 90,
    roundTripEfficiencyPct: 88,
    availabilityPct: 97,
    calendarDegradationPctPerYear: 2.5,
    maxCyclesPerYear: 365,
    projectLifeYears: 15,
    endOfLifeCapacityPct: 70,
    augmentationEnabled: false,
    augmentationYear: 10,
    augmentationCostEur: 2_000_000,
  },
  capex: {
    useAllInOverride: true,
    allInCapexEur: 15_000_000,
    batteryEur: 8_000_000,
    pcsEur: 1_500_000,
    epcEur: 2_000_000,
    bosEur: 1_000_000,
    gridConnectionEur: 800_000,
    engineeringEur: 500_000,
    fireProtectionEur: 400_000,
    otherCapexEur: 300_000,
    contingencyPct: 5,
    capexScenarioRates: null as { conservative: number; base: number; upside: number } | null,
  },
  opex: {
    fixedOMEur_year: 150_000,
    variableOMEur_MWh: 1.5,
    emsSoftwareEur_year: 25_000,
    insurancePctOfCapex: 0.5,
    decommissioningEur: 300_000,
    residualValueEur: 500_000,
  },
  financing: {
    equityPct: 40,
    interestRatePct: 5.5,
    debtTermYears: 12,
    discountRatePct: 8.0,
    corporateTaxRatePct: 20,
    projectHorizonYears: 15,
  },
  revenue: {
    arbitrageEnabled: true,
    arbitrageDiffEur_kWh: 0.035,
    arbitrageCyclesPerYear: 220,
    peakReductionEnabled: true,
    reduciblePeakKw: 500,
    demandChargeEur_kW_month: 7.50,
    gridCapacityTreatment: "none" as const,
    deferredUpgradeCostEur: 1_000_000,
    deferralYears: 5,
    reducedUpgradeCostEur: 500_000,
    selfConsumptionEnabled: false,
    selfConsumptionImprovementPct: 20,
    gridPurchasePriceEur_kWh: 0.095,
    exportRateEur_kWh: 0.030,
    curtailmentEnabled: false,
    curtailmentMWhPerYear: 500,
    curtailmentValueEur_MWh: 50,
    evChargingEnabled: false,
    evChargerCapacityKw: 0,
    evAnnualChargingMWh: 0,
    evShiftableSharePct: 50,
    evPeakBufferKw: 0,
    resilienceEnabled: false,
    resilienceValueEur_year: 0,
    reserveServices: [
      {
        product: "FCR-N" as const,
        enabled: true,
        committedMW: 2,
        eligibleCapacityPct: 90,
        capacityPriceEur_MW_h: 25.30,
        eligibleHoursPerYear: 8760,
        aggregatorSharePct: 15,
        activationEnergyEnabled: false,
        activationEnergyRevenueEur_MWh: 5,
        activationEnergyMWhPerYear: 50,
      },
      {
        product: "FCR-D-Up" as const,
        enabled: false,
        committedMW: 1,
        eligibleCapacityPct: 90,
        capacityPriceEur_MW_h: 4.00,
        eligibleHoursPerYear: 8760,
        aggregatorSharePct: 15,
        activationEnergyEnabled: false,
        activationEnergyRevenueEur_MWh: 3,
        activationEnergyMWhPerYear: 30,
      },
      {
        product: "FCR-D-Down" as const,
        enabled: false,
        committedMW: 1,
        eligibleCapacityPct: 90,
        capacityPriceEur_MW_h: 8.66,
        eligibleHoursPerYear: 8760,
        aggregatorSharePct: 15,
        activationEnergyEnabled: false,
        activationEnergyRevenueEur_MWh: 3,
        activationEnergyMWhPerYear: 30,
      },
      {
        product: "aFRR-Up" as const,
        enabled: false,
        committedMW: 1,
        eligibleCapacityPct: 80,
        capacityPriceEur_MW_h: 0,
        eligibleHoursPerYear: 8760,
        aggregatorSharePct: 15,
        activationEnergyEnabled: true,
        activationEnergyRevenueEur_MWh: 80,
        activationEnergyMWhPerYear: 200,
      },
      {
        product: "aFRR-Down" as const,
        enabled: false,
        committedMW: 1,
        eligibleCapacityPct: 80,
        capacityPriceEur_MW_h: 0,
        eligibleHoursPerYear: 8760,
        aggregatorSharePct: 15,
        activationEnergyEnabled: true,
        activationEnergyRevenueEur_MWh: 60,
        activationEnergyMWhPerYear: 150,
      },
      {
        product: "mFRR-Up" as const,
        enabled: false,
        committedMW: 1,
        eligibleCapacityPct: 80,
        capacityPriceEur_MW_h: 0,
        eligibleHoursPerYear: 8760,
        aggregatorSharePct: 15,
        activationEnergyEnabled: true,
        activationEnergyRevenueEur_MWh: 60,
        activationEnergyMWhPerYear: 100,
      },
      {
        product: "mFRR-Down" as const,
        enabled: false,
        committedMW: 1,
        eligibleCapacityPct: 80,
        capacityPriceEur_MW_h: 0,
        eligibleHoursPerYear: 8760,
        aggregatorSharePct: 15,
        activationEnergyEnabled: true,
        activationEnergyRevenueEur_MWh: 40,
        activationEnergyMWhPerYear: 80,
      },
    ],
  },
} as const;
