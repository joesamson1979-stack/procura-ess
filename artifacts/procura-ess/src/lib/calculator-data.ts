// ─── Finnish ESS Market Data ───────────────────────────────────────────────────
// Sources: Fingrid Open Data (avoin.fingrid.fi, CC-BY 4.0)
//          Helen, Fortum, Tibber published tariff guides (2024)
// Nord Pool spot data accessed via Fingrid Open Data API.
// Note: Nord Pool raw data redistribution requires a commercial licence.
// All figures here derived from Fingrid's open-data publications and
// publicly available Finnish energy market reports.
//
// DATA CURRENCY:
//   Electricity tariff structure: 2024 calendar year (Helen, Fortum, Carunan public guides)
//   Spot price statistics:        2024 calendar year (Fingrid Open Data)
//   FCR reserve-market prices:    2025 yearly-market official results (Fingrid, CC-BY 4.0)
//   Compiled: January 2025

export const MARKET_DATA = {
  // ── Electricity Spot Prices (Fingrid Open Data, FI area) ──────────────────
  spot: {
    avg2023_EUR_MWh: 55.8,          // 2023 calendar year average
    avg2024_EUR_MWh: 44.5,          // 2024 calendar year average (provisional)
    peakHours_EUR_MWh: 82,          // typical weekday peak (07–09, 17–21 h) average
    offpeakHours_EUR_MWh: 24,       // typical night/weekend off-peak average
    arbitrageDiff_EUR_kWh: 0.058,   // wholesale peak-to-off-peak spread (legacy commercial formula)
    highVolatilityDays: 45,         // days/year where differential exceeds €0.10/kWh
    dataYear: "2024",
  },

  // ── Fingrid Reserve Market Prices (FCR / aFRR) ───────────────────────────
  // Source: Fingrid reserve market results (avoin.fingrid.fi, CC-BY 4.0)
  reserves: {
    // ── Historical daily-market annual averages ────────────────────────────
    fcrD_2022_EUR_MW_year: 38000,   // very high — energy-crisis year (daily market avg)
    fcrD_2023_EUR_MW_year: 14800,   // daily market avg
    fcrD_2024_EUR_MW_year: 8200,    // provisional; normalising as storage grows (daily market avg)
    fcrN_2024_EUR_MW_year: 1600,    // FCR-N daily market avg 2024
    afrr_2024_EUR_MW_year: 4500,    // automatic FRR estimate

    // ── 2025 Yearly-Market Official Results (Fingrid, avoin.fingrid.fi, CC-BY 4.0) ──
    // Status: OFFICIAL PUBLISHED DATA — volume-weighted average clearing prices
    // for the annual procurement tender (not daily/hourly spot market).
    // Prices are per MW of capacity per hour (€/MW,h).
    // FCR revenue accrues to battery POWER capacity (kW), not energy (kWh).
    // Residential batteries access the market via aggregator programmes.
    fcrN_2025_yearly_EUR_MW_h: 25.30,      // FCR-N 2025 yearly-market: €25.30/MW,h
    fcrD_up_2025_yearly_EUR_MW_h: 4.00,    // FCR-D Up 2025 yearly-market: €4.00/MW,h
    fcrD_down_2025_yearly_EUR_MW_h: 8.66,  // FCR-D Down 2025 yearly-market: €8.66/MW,h
    fcrN_2025_procured_MW: 52.5,           // FCR-N yearly-market volume procured (MW)
    fcrD_up_2025_procured_MW: 292.4,       // FCR-D Up yearly-market volume procured (MW)
    fcrD_down_2025_procured_MW: 202.6,     // FCR-D Down yearly-market volume procured (MW)

    disclaimer:
      "Reserve market revenues fluctuate with market conditions. " +
      "Residential participation is via aggregator programmes; aggregators retain a share (typically 20–40%). " +
      "FCR-D 2025 figures are from Fingrid's yearly-market tender. Daily/hourly market prices differ. " +
      "FCR-N 2025 yearly-market access requires strict technical prequalification.",
  },

  // ── Residential VPP Revenue (legacy kWh-based — kept for commercial calculator) ─
  vpp: {
    // Legacy per-kWh estimates; commercial calculator uses perKwh_base — do not remove
    residential_10kWh_low_EUR_year: 120,
    residential_10kWh_base_EUR_year: 280,
    residential_10kWh_high_EUR_year: 520,
    perKwh_low: 12,
    perKwh_base: 28,   // ← used by calculateCommercial — must not be removed
    perKwh_high: 52,
    aggregatorSharePct: 30, // % retained by aggregator (midpoint); net factor = 0.70
  },

  // ── Finnish Household Electricity Tariff Structure (2024) ─────────────────
  tariff: {
    electricityTax_EUR_kWh: 0.0279,         // sähkövero Group II, 2024 (excl. VAT)
    vatRate: 0.24,                           // 24% VAT (raised Sept 2024)
    distributionVariable_EUR_kWh: 0.045,    // average DSO variable charge (incl. transfer)
    distributionFixed_EUR_month: 6.5,        // average DSO fixed monthly fee
    // All-in retail totals (incl. distribution, tax, VAT, spot/fixed component)
    spotContractTotal_EUR_kWh_avg: 0.145,   // annual average spot contract
    spotContractTotal_EUR_kWh_peak: 0.23,   // typical peak hours (07–09, 17–21)
    spotContractTotal_EUR_kWh_offpeak: 0.09,// typical night/weekend off-peak
    fixedContract_EUR_kWh: 0.16,            // fixed-price reference (2024 new contract)
    solarExportRate_EUR_kWh: 0.055,         // typical utility buy-back for exported solar
  },

  // ── Solar Production Estimates (Finland) ─────────────────────────────────
  solar: {
    annualYield_kWh_per_kWp_south: 900,    // South Finland (Helsinki), south-facing
    annualYield_kWh_per_kWp_avg: 800,      // National average
    annualYield_kWh_per_kWp_north: 650,    // Northern Finland
    selfConsumptionWithoutBattery: 0.30,   // fraction of solar used on-site without battery
    maxAchievableSelfConsumption: 0.95,    // ceiling; some export is always unavoidable
    // Residential engine computes self-consumption uplift dynamically
    // based on battery usable capacity vs. daily solar surplus — not a fixed constant.
  },

  // ── Battery Technical Assumptions ────────────────────────────────────────
  battery: {
    roundTripEfficiency: 0.925,        // AC–AC efficiency (typical Li-ion)
    usableDoD: 0.90,                   // usable depth of discharge
    annualCapacityDegradation: 0.025,  // energy capacity lost per year (compound calendar)
    annualPowerDegradation: 0.005,     // power capacity lost per year (much flatter than energy)
    warrantyYears: 10,                 // typical manufacturer warranty
    lifecycleYears: 15,                // expected operational life
  },

  // ── Commercial Peak-Shaving Assumptions ──────────────────────────────────
  commercial: {
    demandCharge_EUR_kW_month: 8.50,     // typical Finnish DSO demand charge
    gridCapacityUpgradeCost_EUR_kW: 200, // typical upgrade cost per kW of additional capacity
    operatingHoursPerYear: 2200,         // typical commercial operating hours (weekday daytime)
    peakDemandReductionPct: 0.75,        // % of peak demand shaveable by a correctly sized ESS
  },

  // ── Residential Installed Cost Baseline (real supplier pricing) ──────────
  // Source: Onninen starter-account pricing (agreed baseline, 2026).
  // Reference system ≈ 19.2–20 kWh Dyness battery + compatible 10 kW Solis
  // hybrid inverter: €6,250 ex VAT complete equipment package, plus €1,200
  // ex VAT standard installation → €7,450 ex VAT total installed baseline.
  // All figures below are EX VAT. Finnish VAT (25.5%) is applied only where
  // a consumer-facing VAT-inclusive figure is explicitly shown.
  residentialCostBaseline: {
    referenceSystemKwh: 20,             // ~19.2–20 kWh Dyness reference package
    equipmentExVat_EUR: 6250,           // battery + 10 kW Solis hybrid inverter, ex VAT
    installationExVat_EUR: 1200,        // standard installation, ex VAT (fixed, not per-kWh)
    totalInstalledExVat_EUR: 7450,      // = equipment + installation, ex VAT
    vatRate: 0.255,                     // Finnish VAT 25.5% (from Sept 2024)
    siteComplexityUpliftHigh: 1.30,     // upper indicative bound: retrofit / complex electrical work
    note:
      "Baseline from real supplier (Onninen) starter-account pricing for a ~20 kWh Dyness + 10 kW Solis " +
      "hybrid package. Equipment scales per kWh from the reference system; standard installation is a " +
      "fixed component. Actual installer quotes vary with brand, site conditions and electrical work.",
  },

  // ── Kotitalousvähennys (Finnish Home Improvement Tax Deduction) ──────────
  // Source: Finnish Tax Administration (vero.fi), 2024 rules
  // Applies to the labour component of battery storage installation.
  // 40% of eligible labour costs are deducted directly from income tax owed.
  kotitalousvahennys: {
    labourDeductionRate: 0.40,       // 40% of eligible labour costs
    maxCreditPerPerson_EUR: 2250,    // maximum deduction per taxpayer per year (2024)
    typicalLabourFraction: 0.35,     // typical labour as fraction of total installed cost
    note: "Requires a registered Finnish contractor. Deduction applies to labour only. Verify eligibility with your tax advisor.",
  },

  // ── Data Provenance ───────────────────────────────────────────────────────
  meta: {
    primarySource: "Fingrid Open Data (avoin.fingrid.fi) — CC-BY 4.0",
    spotDataSource: "Nordic Electricity Market (Nord Pool FI area) via Fingrid Open Data",
    licenceNote:
      "Spot price statistics derived from Fingrid's published open-data datasets. " +
      "Nord Pool raw tick data requires a commercial licence from Nord Pool AS " +
      "and is not redistributed here.",
    tariffDataYear: "2024",
    fcrDataYear: "2025",
    lastUpdated: "2025-01-15",
    coveragePeriod: "2024 tariff data / 2025 FCR reserve prices",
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
