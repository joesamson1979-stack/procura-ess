/**
 * English CRO/content freeze — deterministic consistency checks.
 *
 * These tests encode the canonical terminology decisions made during the
 * English content freeze and guard against regression in any future copy edit.
 *
 * Rules:
 *   - "marketplace" must not appear in en.ts (product is a procurement platform)
 *   - "vetted" must not appear in en.ts (canonical term is "verified")
 *   - All required top-level keys exist in the English master
 *   - rfqSuccess.steps array has exactly 5 items with non-empty title/desc/timing
 *   - notFound section has all required keys
 *   - Meta titles follow "<Page> — Procura ESS™" or "Procura ESS™ — <Page>" convention
 */

import { describe, it, expect } from "vitest";
import en from "../../../src/locales/en";

// Flatten all string leaf values from a nested object for text-search assertions.
function collectStrings(obj: unknown, out: string[] = []): string[] {
  if (typeof obj === "string") {
    out.push(obj);
  } else if (Array.isArray(obj)) {
    for (const item of obj) collectStrings(item, out);
  } else if (obj && typeof obj === "object") {
    for (const val of Object.values(obj)) collectStrings(val, out);
  }
  return out;
}

const allStrings = collectStrings(en);

// ── Banned terminology ──────────────────────────────────────────────────────

describe("Banned terminology in English source", () => {
  it('does not use "marketplace" — product is a procurement platform', () => {
    const hits = allStrings.filter(s => s.toLowerCase().includes("marketplace"));
    expect(hits, `Found "marketplace" in: ${JSON.stringify(hits)}`).toHaveLength(0);
  });

  it('does not use "vetted" — canonical term is "verified"', () => {
    const hits = allStrings.filter(s => s.toLowerCase().includes("vetted"));
    expect(hits, `Found "vetted" in: ${JSON.stringify(hits)}`).toHaveLength(0);
  });
});

// ── Required top-level sections ─────────────────────────────────────────────

describe("Required top-level i18n keys", () => {
  const REQUIRED_TOP = [
    "nav", "cookie", "layout", "footer", "home", "knowledge",
    "meta", "feasibility", "notFound", "rfqSuccess",
  ] as const;

  for (const key of REQUIRED_TOP) {
    it(`en.${key} exists`, () => {
      expect(en).toHaveProperty(key);
    });
  }
});

// ── notFound completeness ───────────────────────────────────────────────────

describe("notFound i18n section", () => {
  const REQUIRED = ["heading", "description", "goHome", "goBack", "helpText", "contactUs"] as const;
  for (const key of REQUIRED) {
    it(`notFound.${key} is a non-empty string`, () => {
      expect(en.notFound[key]).toBeTypeOf("string");
      expect((en.notFound[key] as string).length).toBeGreaterThan(0);
    });
  }
});

// ── rfqSuccess completeness ─────────────────────────────────────────────────

describe("rfqSuccess i18n section", () => {
  const REQUIRED_STRINGS = [
    "heading", "description", "referenceLabel", "referenceNote",
    "viewQuotes", "submitAnother", "whatsNext", "footerNote", "questions",
  ] as const;

  for (const key of REQUIRED_STRINGS) {
    it(`rfqSuccess.${key} is a non-empty string`, () => {
      expect(en.rfqSuccess[key]).toBeTypeOf("string");
      expect((en.rfqSuccess[key] as string).length).toBeGreaterThan(0);
    });
  }

  it("rfqSuccess.steps has exactly 5 items", () => {
    expect(en.rfqSuccess.steps).toHaveLength(5);
  });

  it("every step has non-empty title, desc, and timing", () => {
    for (const step of en.rfqSuccess.steps) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.desc.length).toBeGreaterThan(0);
      expect(step.timing.length).toBeGreaterThan(0);
    }
  });

  it("step 3 uses 'Verified' (not 'Vetted') for installer terminology", () => {
    // Step index 2 = "Verified installers invited"
    expect(en.rfqSuccess.steps[2].title).toMatch(/verified/i);
    expect(en.rfqSuccess.steps[2].title).not.toMatch(/vetted/i);
  });
});

// ── Meta title convention ───────────────────────────────────────────────────

describe("Meta title convention — must contain 'Procura ESS™'", () => {
  function collectMetaTitles(obj: unknown, path = ""): Array<{ path: string; title: string }> {
    if (!obj || typeof obj !== "object") return [];
    const results: Array<{ path: string; title: string }> = [];
    for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
      if (key === "title" && typeof val === "string") {
        results.push({ path: path ? `${path}.${key}` : key, title: val });
      } else {
        results.push(...collectMetaTitles(val, path ? `${path}.${key}` : key));
      }
    }
    return results;
  }

  const titles = collectMetaTitles(en.meta);
  for (const { path, title } of titles) {
    it(`meta.${path} contains "Procura ESS™"`, () => {
      expect(title).toContain("Procura ESS™");
    });
  }
});

// ── i18n key completeness ────────────────────────────────────────────────────

describe("i18n key completeness — active locale arrays", () => {
  it("rfq.commercial.steps is a non-empty array", () => {
    const arr = en.rfq?.commercial?.steps as unknown;
    expect(Array.isArray(arr)).toBe(true);
    expect((arr as unknown[]).length).toBeGreaterThan(0);
  });

  it("rfq.residential.steps is a non-empty array", () => {
    const arr = en.rfq?.residential?.steps as unknown;
    expect(Array.isArray(arr)).toBe(true);
    expect((arr as unknown[]).length).toBeGreaterThan(0);
  });

  it("calc.commercial.h1 is a non-empty string", () => {
    const v = en.calc?.commercial?.h1 as unknown;
    expect(typeof v).toBe("string");
    expect((v as string).length).toBeGreaterThan(0);
  });

  it("calc.residential.h1 is a non-empty string", () => {
    const v = en.calc?.residential?.h1 as unknown;
    expect(typeof v).toBe("string");
    expect((v as string).length).toBeGreaterThan(0);
  });

  it("calc.industrial.h1 is a non-empty string", () => {
    const v = en.calc?.industrial?.h1 as unknown;
    expect(typeof v).toBe("string");
    expect((v as string).length).toBeGreaterThan(0);
  });

  it("feasibility.report.tiers is a non-empty array", () => {
    const arr = en.feasibility?.report?.tiers as unknown;
    expect(Array.isArray(arr)).toBe(true);
    expect((arr as unknown[]).length).toBeGreaterThan(0);
  });

  it("knowledge.articles is a non-empty array", () => {
    const arr = en.knowledge?.articles as unknown;
    expect(Array.isArray(arr)).toBe(true);
    expect((arr as unknown[]).length).toBeGreaterThan(0);
  });

  it("knowledge.categories is a non-empty array", () => {
    const arr = en.knowledge?.categories as unknown;
    expect(Array.isArray(arr)).toBe(true);
    expect((arr as unknown[]).length).toBeGreaterThan(0);
  });
});

// ── index.html static meta — no "marketplace" ───────────────────────────────

describe("index.html static meta — banned terminology", () => {
  it('does not contain "marketplace" in static meta strings', async () => {
    // Read the raw index.html and check static meta tags do not use "marketplace"
    const fs = await import("fs");
    const path = await import("path");
    const htmlPath = path.resolve(__dirname, "../../../../index.html");
    const html = fs.readFileSync(htmlPath, "utf8");
    // Extract meta content values
    const metaMatches = [...html.matchAll(/content="([^"]+)"/g)].map(m => m[1]);
    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    const texts = [...metaMatches, ...(titleMatch ? [titleMatch[1]] : [])];
    const hits = texts.filter(s => s.toLowerCase().includes("marketplace"));
    expect(hits, `Found "marketplace" in index.html static meta: ${JSON.stringify(hits)}`).toHaveLength(0);
  });
});

// ── Procurement journey terminology ─────────────────────────────────────────

describe("Procurement journey terminology", () => {
  it("home hero uses 'procurement platform' or 'procurement' language", () => {
    const heroText = [en.home.hero.h1, en.home.hero.description].join(" ").toLowerCase();
    expect(heroText).toMatch(/procurement|procure/);
  });

  it("footer tagline uses 'procurement platform'", () => {
    expect(en.footer.tagline.toLowerCase()).toContain("procurement platform");
  });

  it("sealed tender/procurement is mentioned in the process or standards", () => {
    const processText = JSON.stringify(en.home.process).toLowerCase();
    const standardsText = JSON.stringify(en.home.standards).toLowerCase();
    const combined = processText + standardsText;
    expect(combined).toMatch(/sealed/);
  });
});
