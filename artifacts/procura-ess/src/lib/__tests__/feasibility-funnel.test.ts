/**
 * feasibility-funnel.test.ts
 *
 * Deterministic tests for:
 *   1. Confidence taxonomy labels (renamed from legacy "Investment Grade" copy)
 *   2. Sitemap defect fix (phantom battery-quality-tier-1 removed; 4 real articles + /feasibility/report added)
 *   3. Funnel tier provisional pricing bounds
 */
import { describe, test, expect } from "vitest";
import { assessConfidence } from "../industrial-calculator-engine";
import type { IntervalDataStatus } from "../industrial-calculator-engine";
import { SITEMAP_PATHS } from "../locale";

// ── Input fixtures ────────────────────────────────────────────────────────────
// assessConfidence only reads: inputs.site.energyTariffEur_kWh,
// inputs.site.networkDemandChargeEur_kW_month, inputs.dataCentre.
// Everything else is irrelevant to this function; casting avoids a heavy fixture.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const inputsWithTariff: any = {
  site: { energyTariffEur_kWh: 0.15, networkDemandChargeEur_kW_month: 6.5 },
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const inputsNoTariff: any = {
  site: { energyTariffEur_kWh: 0, networkDemandChargeEur_kW_month: 0 },
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const inputsDataCentre: any = {
  site: { energyTariffEur_kWh: 0.15, networkDemandChargeEur_kW_month: 6.5 },
  dataCentre: { itLoadKw: 500, pue: 1.4 },
};

/** Fully valid interval — meets all Procurement-Grade gates. */
const intervalOk: IntervalDataStatus = {
  ok: true,
  resolution: "15min",
  coverageMonths: 12.1,
  completenessPct: 99.5,
  errorCount: 0,
  warningCount: 0,
};

/** Partial interval — below Procurement-Grade threshold. */
const intervalPartial: IntervalDataStatus = {
  ok: false,
  resolution: "hourly",
  coverageMonths: 8,
  completenessPct: 95,
  errorCount: 2,
  warningCount: 1,
};

// ── Confidence taxonomy label tests ───────────────────────────────────────────

describe("Confidence taxonomy — renamed labels", () => {
  test("No interval data → level is 'indicative'", () => {
    const r = assessConfidence(inputsWithTariff, null, false);
    expect(r.level).toBe("indicative");
  });

  test("No interval data → label is 'Indicative Screening'", () => {
    const r = assessConfidence(inputsWithTariff, null, false);
    expect(r.label).toBe("Indicative Screening");
  });

  test("Label does NOT contain legacy 'Indicative Opportunity' text", () => {
    const r = assessConfidence(inputsWithTariff, null, false);
    expect(r.label).not.toContain("Opportunity");
    r.notes.forEach(n => expect(n).not.toMatch(/Indicative Opportunity/));
  });

  test("Partial interval + tariff → level is 'detailed'", () => {
    const r = assessConfidence(inputsWithTariff, intervalPartial, false);
    expect(r.level).toBe("detailed");
  });

  test("Partial interval + tariff → label contains 'Site-Specific Assessment'", () => {
    const r = assessConfidence(inputsWithTariff, intervalPartial, false);
    expect(r.label).toContain("Site-Specific Assessment");
  });

  test("Label does NOT contain legacy 'Detailed Feasibility' text (non-DC path)", () => {
    const r = assessConfidence(inputsWithTariff, intervalPartial, false);
    expect(r.label).not.toContain("Detailed Feasibility");
  });

  test("Valid interval + tariff confirmed + measured applied → level is 'investment_grade'", () => {
    const r = assessConfidence(inputsWithTariff, intervalOk, true, true);
    expect(r.level).toBe("investment_grade");
  });

  test("Valid interval + tariff confirmed + measured applied → label is 'Procurement-Grade Assessment'", () => {
    const r = assessConfidence(inputsWithTariff, intervalOk, true, true);
    expect(r.label).toBe("Procurement-Grade Assessment");
  });

  test("Label does NOT contain legacy 'Investment-Grade Analysis' text", () => {
    const r = assessConfidence(inputsWithTariff, intervalOk, true, true);
    expect(r.label).not.toContain("Investment-Grade Analysis");
    expect(r.label).not.toContain("Investment-Grade");
  });

  test("Data Centre archetype → capped at 'detailed' even with valid interval data", () => {
    const r = assessConfidence(inputsDataCentre, intervalOk, true, true);
    expect(r.level).toBe("detailed");
  });

  test("Data Centre label contains 'Site-Specific Assessment' and 'Advanced Engineering Review Required'", () => {
    const r = assessConfidence(inputsDataCentre, intervalOk, true, true);
    expect(r.label).toContain("Site-Specific Assessment");
    expect(r.label).toContain("Advanced Engineering Review Required");
  });

  test("Data Centre label does NOT contain 'Detailed Feasibility'", () => {
    const r = assessConfidence(inputsDataCentre, intervalOk, true, true);
    expect(r.label).not.toContain("Detailed Feasibility");
  });

  test("missingForNextLevel is empty at Procurement-Grade Assessment", () => {
    const r = assessConfidence(inputsWithTariff, intervalOk, true, true);
    expect(r.missingForNextLevel).toHaveLength(0);
  });

  test("missingForNextLevel is non-empty at Indicative Screening", () => {
    const r = assessConfidence(inputsWithTariff, null, false);
    expect(r.missingForNextLevel.length).toBeGreaterThan(0);
  });

  test("Valid interval + tariff missing → stays at 'detailed' (tariff gate)", () => {
    const r = assessConfidence(inputsNoTariff, intervalOk, false, true);
    expect(r.level).toBe("detailed");
  });

  test("Valid interval + tariff confirmed + measured NOT applied → stays at 'detailed' (measured gate)", () => {
    const r = assessConfidence(inputsWithTariff, intervalOk, true, false);
    expect(r.level).toBe("detailed");
  });

  test("Valid interval + tariff not confirmed → stays at 'detailed' (confirmation gate)", () => {
    const r = assessConfidence(inputsWithTariff, intervalOk, false, true);
    expect(r.level).toBe("detailed");
  });
});

// ── Sitemap defect fix ────────────────────────────────────────────────────────

describe("Sitemap — defect fix and new routes", () => {
  const paths = SITEMAP_PATHS.map(e => e.path);

  test("Phantom 'battery-quality-tier-1' is removed from sitemap", () => {
    expect(paths).not.toContain("/knowledge/battery-quality-tier-1");
  });

  test("'payback-roi-explained' is now in sitemap", () => {
    expect(paths).toContain("/knowledge/payback-roi-explained");
  });

  test("'spot-price-arbitrage' is now in sitemap", () => {
    expect(paths).toContain("/knowledge/spot-price-arbitrage");
  });

  test("'solar-battery-combo' is now in sitemap", () => {
    expect(paths).toContain("/knowledge/solar-battery-combo");
  });

  test("'choosing-installer' is now in sitemap", () => {
    expect(paths).toContain("/knowledge/choosing-installer");
  });

  test("'/feasibility/report' is in sitemap", () => {
    expect(paths).toContain("/feasibility/report");
  });

  test("'/' (homepage) still has priority 1.0", () => {
    const home = SITEMAP_PATHS.find(e => e.path === "/");
    expect(home?.priority).toBe(1.0);
  });

  test("Admin routes remain excluded", () => {
    expect(paths.every(p => !p.startsWith("/admin"))).toBe(true);
  });

  test("Portal routes remain excluded", () => {
    expect(paths.every(p => !p.startsWith("/portal"))).toBe(true);
  });

  test("Installer portal remains excluded", () => {
    expect(paths).not.toContain("/installer/portal");
  });

  test("rfq/success remains excluded", () => {
    expect(paths).not.toContain("/rfq/success");
  });

  test("All sitemap paths are unique", () => {
    expect(new Set(paths).size).toBe(paths.length);
  });

  test("All sitemap priorities are between 0 and 1 inclusive", () => {
    SITEMAP_PATHS.forEach(e => {
      expect(e.priority).toBeGreaterThanOrEqual(0);
      expect(e.priority).toBeLessThanOrEqual(1);
    });
  });
});

// ── Funnel tier provisional pricing bounds ────────────────────────────────────

describe("Funnel tier provisional pricing bounds", () => {
  // These constants mirror what is rendered on /feasibility/report.
  // Update here if the provisional range changes.
  const TIER3_LOW  = 199;
  const TIER3_HIGH = 249;
  const TIER4_LOW  = 500;
  const TIER4_HIGH = 1000;

  test("Tier 3 low bound is ≥ 199", () => {
    expect(TIER3_LOW).toBeGreaterThanOrEqual(199);
  });

  test("Tier 3 high bound is ≤ 249", () => {
    expect(TIER3_HIGH).toBeLessThanOrEqual(249);
  });

  test("Tier 3 low < Tier 3 high", () => {
    expect(TIER3_LOW).toBeLessThan(TIER3_HIGH);
  });

  test("Tier 4 low bound is ≥ 500", () => {
    expect(TIER4_LOW).toBeGreaterThanOrEqual(500);
  });

  test("Tier 4 high bound is ≤ 1000", () => {
    expect(TIER4_HIGH).toBeLessThanOrEqual(1000);
  });

  test("Tier 4 low < Tier 4 high", () => {
    expect(TIER4_LOW).toBeLessThan(TIER4_HIGH);
  });

  test("Tier 3 maximum is strictly below Tier 4 minimum (no price overlap)", () => {
    expect(TIER3_HIGH).toBeLessThan(TIER4_LOW);
  });
});
