// ─── Finnish ESS Market Data ───────────────────────────────────────────────────
// Sources: Fingrid Open Data (avoin.fingrid.fi, CC-BY 4.0)
//          Helen, Fortum, Tibber published tariff guides (2024)
// Nord Pool spot data accessed via Fingrid Open Data API.
// Note: Nord Pool raw data redistribution requires a commercial licence.
// All figures here derived from Fingrid's open-data publications and
// publicly available Finnish energy market reports.

export const MARKET_DATA = {
  // ── Electricity Spot Prices (Fingrid Open Data, FI area) ──────────────────
  spot: {
    avg2023_EUR_MWh: 55.8,         // 2023 calendar year average
    avg2024_EUR_MWh: 44.5,         // 2024 calendar year average (provisional)
    peakHours_EUR_MWh: 82,         // typical weekday peak (07–09, 17–21 h) average
    offpeakHours_EUR_MWh: 24,      // typical night/weekend off-peak average
    arbitrageDiff_EUR_kWh: 0.058,  // raw wholesale spot peak-to-off-peak price differential (pre-RTE); roundTripEfficiency is applied separately in the engine
    highVolatilityDays: 45,        // days/year where differential exceeds €0.10/kWh
    dataYear: "2024",
  },

  // ── Fingrid Reserve Market Prices (FCR / aFRR) ───────────────────────────
  // Source: Fingrid reserve market results (avoin.fingrid.fi)
  reserves: {
    fcrD_2022_EUR_MW_year: 38000,  // very high — energy-crisis year
    fcrD_2023_EUR_MW_year: 14800,
    fcrD_2024_EUR_MW_year: 8200,   // provisional; prices normalising as storage grows
    fcrN_2024_EUR_MW_year: 1600,
    afrr_2024_EUR_MW_year: 4500,   // automatic FRR estimate

    // ── 2025 Yearly-Market Official Results (Fingrid, avoin.fingrid.fi, CC-BY 4.0) ──
    // Status: OFFICIAL PUBLISHED DATA — volume-weighted average prices for the annual
    // procurement tender (not daily/hourly market). These are the confirmed 2025
    // yearly-reserve-market results. Source: Fingrid Open Data API.
    // NOTE: These prices are per MW of capacity per hour (€/MW,h).
    //       FCR revenue accrues to battery power capacity (kW), NOT energy (kWh).
    //       Correct kW-based formula is blocked pending Sprint H (OQ-1 through OQ-4).
    //       The perKwh_base figure in vpp section remains unchanged this pass.
    fcrN_2025_yearly_EUR_MW_h: 25.30,     // FCR-N 2025 yearly-market: €25.30/MW,h
    fcrD_up_2025_yearly_EUR_MW_h: 4.00,   // FCR-D Up 2025 yearly-market: €4.00/MW,h
    fcrD_down_2025_yearly_EUR_MW_h: 8.66, // FCR-D Down 2025 yearly-market: €8.66/MW,h
    fcrN_2025_procured_MW: 52.5,          // FCR-N yearly-market volume procured (MW)
    fcrD_up_2025_procured_MW: 292.4,      // FCR-D Up yearly-market volume procured (MW)
    fcrD_down_2025_procured_MW: 202.6,    // FCR-D Down yearly-market volume procured (MW)
    // ASSUMPTIONS — not yet incorporated into the revenue formula (Sprint H):
    //   aggregator revenue share %, eligibility derating factor, stackability with
    //   arbitrage, and whether yearly-market prices cover all 8,760 h or a subset.
    //   None of these assumptions are used in the current calculator formula.

    disclaimer:
      "Reserve market revenues are market prices and fluctuate daily. " +
      "Residential participation is typically via aggregator programmes. " +
      "Aggregators retain a share (typically 20–40%) of the revenue. " +
      "2025 yearly-market FCR prices are official Fingrid data (CC-BY 4.0) but " +
      "are not yet incorporated into the calculator formula pending Sprint H review.",
  },

  // ── Residential VPP Revenue Estimates ────────────────────────────────────
  vpp: {
    // 10 kWh / 5 kW residential battery, via aggregator, 2024 estimate
    residential_10kWh_low_EUR_year: 120,
    residential_10kWh_base_EUR_year: 280,
    residential_10kWh_high_EUR_year: 520,
    // Per kWh of usable capacity per year (for scaling)
    perKwh_low: 12,
    perKwh_base: 28,
    perKwh_high: 52,
    aggregatorSharePct: 30, // % kept by aggregator (midpoint)
  },

  // ── Finnish Household Electricity Tariff Structure (2024) ─────────────────
  tariff: {
    electricityTax_EUR_kWh: 0.0279,   // sähkövero Group II, 2024 (excl. VAT)
    vatRate: 0.24,                     // 24% VAT (raised Sept 2024)
    distributionVariable_EUR_kWh: 0.045, // average DSO variable charge (incl. transfer)
    distributionFixed_EUR_month: 6.5,    // average DSO fixed monthly fee
    // Spot-contract typical total (all-in incl. tax, VAT, distribution, spot avg)
    spotContractTotal_EUR_kWh_avg: 0.145,
    spotContractTotal_EUR_kWh_peak: 0.23,
    spotContractTotal_EUR_kWh_offpeak: 0.09,
    // Fixed-price reference (2024 new contract)
    fixedContract_EUR_kWh: 0.16,
    solarExportRate_EUR_kWh: 0.055,   // typical utility buy-back for exported solar
  },

  // ── Solar Production Estimates (Finland) ─────────────────────────────────
  solar: {
    annualYield_kWh_per_kWp_south: 900,  // South Finland (Helsinki), south-facing
    annualYield_kWh_per_kWp_avg: 800,    // National average
    annualYield_kWh_per_kWp_north: 650,  // Northern Finland
    selfConsumptionWithoutBattery: 0.30, // % of solar used on-site (no battery)
    selfConsumptionWithBattery: 0.70,    // % used on-site (with appropriately sized battery)
  },

  // ── Battery Technical Assumptions ────────────────────────────────────────
  battery: {
    roundTripEfficiency: 0.925,      // AC–AC efficiency (typical Li-ion)
    usableDoD: 0.90,                 // usable depth of discharge
    annualCapacityDegradation: 0.025,// % capacity lost per year
    cyclesPerDay_arbitrage: 1.0,     // charging/discharging cycles
    warrantyYears: 10,               // typical manufacturer warranty
    lifecycleYears: 15,              // expected operational life
  },

  // ── Commercial Peak-Shaving Assumptions ──────────────────────────────────
  commercial: {
    demandCharge_EUR_kW_month: 8.50,   // typical Finnish DSO demand charge
    gridCapacityUpgradeCost_EUR_kW: 200, // typical upgrade cost per kW of additional capacity
    operatingHoursPerYear: 2200,        // typical commercial operating hours (weekday daytime)
    peakDemandReductionPct: 0.75,       // % of peak demand that can be shaved by correctly sized ESS
  },

  // ── Data Provenance ───────────────────────────────────────────────────────
  meta: {
    primarySource: "Fingrid Open Data (avoin.fingrid.fi) — CC-BY 4.0",
    spotDataSource: "Nordic Electricity Market (Nord Pool FI area) via Fingrid Open Data",
    licenceNote:
      "Spot price statistics derived from Fingrid's published open-data datasets. " +
      "Nord Pool raw tick data requires a commercial licence from Nord Pool AS " +
      "and is not redistributed here.",
    lastUpdated: "2025-01-15",
    coveragePeriod: "2024 calendar year (Jan–Dec 2024, provisional figures)",
    updateFrequency: "Quarterly",
    disclaimer:
      "All figures are estimates based on published market data and are provided " +
      "for indicative planning purposes only. Actual savings, VPP revenues, and " +
      "payback periods will vary based on individual tariff, usage pattern, battery " +
      "performance, aggregator terms, grid conditions, and future electricity market " +
      "prices. Calculations do not constitute a financial guarantee or investment advice.",
  },
} as const;

export type MarketData = typeof MARKET_DATA;
