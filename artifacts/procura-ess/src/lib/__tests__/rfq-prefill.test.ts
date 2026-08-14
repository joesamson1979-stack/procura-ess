/**
 * rfq-prefill.test.ts
 *
 * Deterministic unit tests for the URL-to-form mapping layer.
 * All tests run in Node (no DOM, no React) since rfq-prefill.ts is pure TS.
 */

import { describe, it, expect } from "vitest";
import {
  kWToPowerBand,
  kWhToEnergyBand,
  parsePrefillFromSearch,
  buildSurveyPatch,
  ARCHETYPE_LABELS,
  ARCHETYPE_OBJECTIVES,
  ARCHETYPE_EXTRA_SCOPE,
  VALID_ARCHETYPE_IDS,
  type ValidArchetypeId,
} from "../rfq-prefill";

// ─── kWToPowerBand ────────────────────────────────────────────────────────────

describe("kWToPowerBand", () => {
  it("maps minimum expected value (50 kW) to the first band", () => {
    expect(kWToPowerBand(50)).toBe("50–100 kW");
  });

  it("maps exactly 100 to the first band (inclusive upper boundary)", () => {
    expect(kWToPowerBand(100)).toBe("50–100 kW");
  });

  it("maps 101 to the second band (lower boundary)", () => {
    expect(kWToPowerBand(101)).toBe("101–250 kW");
  });

  it("maps 250 to 101–250 kW (inclusive upper boundary)", () => {
    expect(kWToPowerBand(250)).toBe("101–250 kW");
  });

  it("maps 251 to 251–500 kW", () => {
    expect(kWToPowerBand(251)).toBe("251–500 kW");
  });

  it("maps 500 to 251–500 kW (inclusive upper boundary)", () => {
    expect(kWToPowerBand(500)).toBe("251–500 kW");
  });

  it("maps 501 to 501–750 kW", () => {
    expect(kWToPowerBand(501)).toBe("501–750 kW");
  });

  it("maps 750 to 501–750 kW (inclusive upper boundary)", () => {
    expect(kWToPowerBand(750)).toBe("501–750 kW");
  });

  it("maps 751 to 751–1,000 kW", () => {
    expect(kWToPowerBand(751)).toBe("751–1,000 kW");
  });

  it("maps exactly 1,000 to 751–1,000 kW (inclusive upper boundary)", () => {
    expect(kWToPowerBand(1_000)).toBe("751–1,000 kW");
  });

  it("maps 1,001 to the large-scale band", () => {
    expect(kWToPowerBand(1_001)).toBe(">1,000 kW (large-scale — custom project)");
  });

  it("maps very large values to the large-scale band", () => {
    expect(kWToPowerBand(5_000)).toBe(">1,000 kW (large-scale — custom project)");
    expect(kWToPowerBand(50_000)).toBe(">1,000 kW (large-scale — custom project)");
  });
});

// ─── kWhToEnergyBand ─────────────────────────────────────────────────────────

describe("kWhToEnergyBand", () => {
  it("maps 100 kWh to the first band", () => {
    expect(kWhToEnergyBand(100)).toBe("100–250 kWh");
  });

  it("maps 250 to 100–250 kWh (inclusive upper boundary)", () => {
    expect(kWhToEnergyBand(250)).toBe("100–250 kWh");
  });

  it("maps 251 to 251–500 kWh", () => {
    expect(kWhToEnergyBand(251)).toBe("251–500 kWh");
  });

  it("maps 500 to 251–500 kWh (inclusive upper boundary)", () => {
    expect(kWhToEnergyBand(500)).toBe("251–500 kWh");
  });

  it("maps 501 to 501 kWh–1 MWh", () => {
    expect(kWhToEnergyBand(501)).toBe("501 kWh–1 MWh");
  });

  it("maps 1,000 to 501 kWh–1 MWh (inclusive upper boundary)", () => {
    expect(kWhToEnergyBand(1_000)).toBe("501 kWh–1 MWh");
  });

  it("maps 1,001 to 1–2 MWh", () => {
    expect(kWhToEnergyBand(1_001)).toBe("1–2 MWh");
  });

  it("maps 2,000 to 1–2 MWh (inclusive upper boundary)", () => {
    expect(kWhToEnergyBand(2_000)).toBe("1–2 MWh");
  });

  it("maps 2,001 to 2–4 MWh", () => {
    expect(kWhToEnergyBand(2_001)).toBe("2–4 MWh");
  });

  it("maps 4,000 to 2–4 MWh (inclusive upper boundary)", () => {
    expect(kWhToEnergyBand(4_000)).toBe("2–4 MWh");
  });

  it("maps 4,001 to Over 4 MWh", () => {
    expect(kWhToEnergyBand(4_001)).toBe("Over 4 MWh");
  });

  it("maps very large values to Over 4 MWh", () => {
    expect(kWhToEnergyBand(10_000)).toBe("Over 4 MWh");
    expect(kWhToEnergyBand(200_000)).toBe("Over 4 MWh");
  });
});

// ─── parsePrefillFromSearch ───────────────────────────────────────────────────

describe("parsePrefillFromSearch", () => {
  it("returns null for an empty search string (direct visit)", () => {
    expect(parsePrefillFromSearch("")).toBeNull();
  });

  it("returns null for ?type=commercial alone (no calculator params)", () => {
    expect(parsePrefillFromSearch("?type=commercial")).toBeNull();
  });

  it("returns null when only type and unrelated params are present", () => {
    expect(parsePrefillFromSearch("?type=commercial&ref=homepage")).toBeNull();
  });

  it("parses a full set of params correctly", () => {
    const ctx = parsePrefillFromSearch("?archetype=supermarket&kw=500&kwh=1000&npv=340000");
    expect(ctx).not.toBeNull();
    expect(ctx!.archetypeId).toBe("supermarket");
    expect(ctx!.archetypeLabel).toBe("Supermarket / Grocery");
    expect(ctx!.kw).toBe(500);
    expect(ctx!.kwh).toBe(1000);
    expect(ctx!.npvEur).toBe(340000);
  });

  it("returns non-null when only kw is present (no archetype)", () => {
    const ctx = parsePrefillFromSearch("?kw=750");
    expect(ctx).not.toBeNull();
    expect(ctx!.archetypeId).toBeNull();
    expect(ctx!.kw).toBe(750);
  });

  it("rejects unknown archetype IDs but still returns context (kw/kwh present)", () => {
    const ctx = parsePrefillFromSearch("?archetype=shopping_centre&kw=500&kwh=1000");
    expect(ctx).not.toBeNull();
    expect(ctx!.archetypeId).toBeNull();
    expect(ctx!.archetypeLabel).toBeNull();
    expect(ctx!.kw).toBe(500);
  });

  it("rejects negative kW values", () => {
    const ctx = parsePrefillFromSearch("?archetype=warehouse&kw=-100&kwh=500");
    expect(ctx!.kw).toBeNull();
    expect(ctx!.kwh).toBe(500);
  });

  it("rejects zero kW", () => {
    const ctx = parsePrefillFromSearch("?archetype=warehouse&kw=0&kwh=500");
    expect(ctx!.kw).toBeNull();
  });

  it("rejects kW exceeding the 50,000 kW sanity cap", () => {
    const ctx = parsePrefillFromSearch("?archetype=warehouse&kw=99999&kwh=500");
    expect(ctx!.kw).toBeNull();
  });

  it("rejects kWh exceeding the 200,000 kWh sanity cap", () => {
    const ctx = parsePrefillFromSearch("?archetype=warehouse&kw=500&kwh=999999");
    expect(ctx!.kwh).toBeNull();
  });

  it("accepts a negative NPV (loss-making project)", () => {
    const ctx = parsePrefillFromSearch("?archetype=manufacturing&kw=1000&kwh=2000&npv=-250000");
    expect(ctx!.npvEur).toBe(-250000);
  });

  it("rejects NPV exceeding the ±1 B sanity cap", () => {
    const ctx = parsePrefillFromSearch("?archetype=manufacturing&kw=1000&kwh=2000&npv=9999999999");
    expect(ctx!.npvEur).toBeNull();
  });

  it("sets npvEur to null when npv param is absent", () => {
    const ctx = parsePrefillFromSearch("?archetype=hotel&kw=600&kwh=1200");
    expect(ctx!.npvEur).toBeNull();
  });

  it("parses all seven valid archetypes without error", () => {
    for (const id of VALID_ARCHETYPE_IDS) {
      const ctx = parsePrefillFromSearch(`?archetype=${id}&kw=500&kwh=1000`);
      expect(ctx!.archetypeId).toBe(id);
      expect(ctx!.archetypeLabel).toBe(ARCHETYPE_LABELS[id as ValidArchetypeId]);
    }
  });

  it("ignores non-numeric kw/kwh strings", () => {
    const ctx = parsePrefillFromSearch("?archetype=supermarket&kw=abc&kwh=xyz");
    expect(ctx!.kw).toBeNull();
    expect(ctx!.kwh).toBeNull();
  });
});

// ─── buildSurveyPatch ─────────────────────────────────────────────────────────

function makeCtx(
  archetypeId: ValidArchetypeId | null,
  kw: number | null,
  kwh: number | null,
  npvEur: number | null = null,
) {
  return {
    archetypeId,
    archetypeLabel: archetypeId ? ARCHETYPE_LABELS[archetypeId] : null,
    kw,
    kwh,
    npvEur,
  };
}

describe("buildSurveyPatch", () => {
  it("always includes 'ess' in scope regardless of archetype", () => {
    for (const id of VALID_ARCHETYPE_IDS) {
      const patch = buildSurveyPatch(makeCtx(id, 500, 1000));
      expect(patch.scope).toContain("ess");
    }
  });

  it("adds 'backup' scope only for data_centre", () => {
    const dc = buildSurveyPatch(makeCtx("data_centre", 1000, 2000));
    expect(dc.scope).toContain("backup");
    for (const id of VALID_ARCHETYPE_IDS.filter(i => i !== "data_centre")) {
      const patch = buildSurveyPatch(makeCtx(id, 500, 1000));
      expect(patch.scope).not.toContain("backup");
    }
  });

  it("adds 'ev' scope only for ev_charging", () => {
    const ev = buildSurveyPatch(makeCtx("ev_charging", 400, 800));
    expect(ev.scope).toContain("ev");
    for (const id of VALID_ARCHETYPE_IDS.filter(i => i !== "ev_charging")) {
      const patch = buildSurveyPatch(makeCtx(id, 500, 1000));
      expect(patch.scope).not.toContain("ev");
    }
  });

  it("maps kW=1000 to 751–1,000 kW band", () => {
    const patch = buildSurveyPatch(makeCtx("manufacturing", 1000, 2000));
    expect(patch.essPowerBand).toBe("751–1,000 kW");
  });

  it("maps kWh=2000 to the 1–2 MWh band", () => {
    const patch = buildSurveyPatch(makeCtx("warehouse", 500, 2000));
    expect(patch.essEnergyBand).toBe("1–2 MWh");
  });

  it("leaves power and energy bands empty when kw/kwh are null", () => {
    const patch = buildSurveyPatch(makeCtx("supermarket", null, null));
    expect(patch.essPowerBand).toBe("");
    expect(patch.essEnergyBand).toBe("");
  });

  it("includes archetype label in essNotes attribution", () => {
    const patch = buildSurveyPatch(makeCtx("hotel", 600, 1200));
    expect(patch.essNotes).toContain("Hotel");
    expect(patch.essNotes).toContain("ProcuraESS feasibility screening");
  });

  it("includes kW and kWh in essNotes when present", () => {
    const patch = buildSurveyPatch(makeCtx("supermarket", 500, 1000));
    expect(patch.essNotes).toContain("500 kW");
    expect(patch.essNotes).toContain("1000 kWh");
  });

  it("sets empty essNotes when no archetype, kw, or kwh are present", () => {
    const patch = buildSurveyPatch(makeCtx(null, null, null));
    expect(patch.essNotes).toBe("");
  });

  it("assigns non-empty objectives for every archetype", () => {
    for (const id of VALID_ARCHETYPE_IDS) {
      const patch = buildSurveyPatch(makeCtx(id, 500, 1000));
      expect(patch.objectives.length).toBeGreaterThan(0);
    }
  });

  it("objectives match the expected values from ARCHETYPE_OBJECTIVES", () => {
    for (const id of VALID_ARCHETYPE_IDS) {
      const patch = buildSurveyPatch(makeCtx(id, 500, 1000));
      expect(patch.objectives).toEqual(ARCHETYPE_OBJECTIVES[id]);
    }
  });

  it("returns empty objectives when archetypeId is null", () => {
    const patch = buildSurveyPatch(makeCtx(null, 500, 1000));
    expect(patch.objectives).toEqual([]);
  });

  it("scope array includes exactly the extra items from ARCHETYPE_EXTRA_SCOPE", () => {
    for (const id of VALID_ARCHETYPE_IDS) {
      const patch = buildSurveyPatch(makeCtx(id, 500, 1000));
      const expectedScope = ["ess", ...ARCHETYPE_EXTRA_SCOPE[id]];
      expect(patch.scope).toEqual(expectedScope);
    }
  });
});
