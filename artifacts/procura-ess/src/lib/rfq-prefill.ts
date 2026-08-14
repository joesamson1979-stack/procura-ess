/**
 * rfq-prefill.ts
 *
 * Pure TypeScript utility — no React, no DOM imports.
 * Parses the URL params emitted by the industrial calculator CTA and maps them
 * to CommercialSurvey initial state for the commercial RFQ form.
 *
 * Intentionally kept dependency-free so it can be unit-tested in Node without
 * any browser or React globals.
 */

// ─── Archetype catalogue ─────────────────────────────────────────────────────

export const VALID_ARCHETYPE_IDS = [
  "supermarket",
  "warehouse",
  "manufacturing",
  "data_centre",
  "ev_charging",
  "apartment",
  "hotel",
] as const;

export type ValidArchetypeId = (typeof VALID_ARCHETYPE_IDS)[number];

/** Human-readable labels — must stay in sync with industrial-archetypes.ts */
export const ARCHETYPE_LABELS: Record<ValidArchetypeId, string> = {
  supermarket:   "Supermarket / Grocery",
  warehouse:     "Warehouse / Logistics",
  manufacturing: "Manufacturing / Industrial Process",
  data_centre:   "Data Centre",
  ev_charging:   "EV Charging Hub",
  apartment:     "Apartment Building / Property",
  hotel:         "Hotel",
};

// ─── Context interface ────────────────────────────────────────────────────────

/** Values parsed from the calculator CTA URL and carried into the RFQ form. */
export interface PrefillContext {
  archetypeId:   ValidArchetypeId | null;
  archetypeLabel: string | null;
  kw:            number | null;   // kW (already converted from MW in the URL)
  kwh:           number | null;   // kWh (already converted from MWh)
  npvEur:        number | null;   // indicative base-case NPV in EUR; may be negative
}

// ─── Band mapping tables ──────────────────────────────────────────────────────

/**
 * String values MUST match the ESS_POWER_BANDS / ESS_ENERGY_BANDS constants in
 * rfq-form-commercial.tsx exactly, so that RadioGrid pre-selection works.
 */
const POWER_BANDS = [
  "50–100 kW",
  "101–250 kW",
  "251–500 kW",
  "501–750 kW",
  "751–1,000 kW",
  ">1,000 kW (large-scale — custom project)",
] as const;

const ENERGY_BANDS = [
  "100–250 kWh",
  "251–500 kWh",
  "501 kWh–1 MWh",
  "1–2 MWh",
  "2–4 MWh",
  "Over 4 MWh",
] as const;

/** Map a kW integer to the closest RadioGrid option. */
export function kWToPowerBand(kw: number): string {
  if (kw <= 100)   return POWER_BANDS[0];
  if (kw <= 250)   return POWER_BANDS[1];
  if (kw <= 500)   return POWER_BANDS[2];
  if (kw <= 750)   return POWER_BANDS[3];
  if (kw <= 1_000) return POWER_BANDS[4];
  return POWER_BANDS[5];
}

/** Map a kWh integer to the closest RadioGrid option. */
export function kWhToEnergyBand(kwh: number): string {
  if (kwh <= 250)   return ENERGY_BANDS[0];
  if (kwh <= 500)   return ENERGY_BANDS[1];
  if (kwh <= 1_000) return ENERGY_BANDS[2];
  if (kwh <= 2_000) return ENERGY_BANDS[3];
  if (kwh <= 4_000) return ENERGY_BANDS[4];
  return ENERGY_BANDS[5];
}

// ─── Archetype → scope / objectives suggestions ───────────────────────────────

/**
 * Additional scope items to pre-select beyond the always-present "ess".
 * Kept conservative: only scope items that are structurally implied by the
 * archetype (backup for data centres, ev for EV hubs).
 */
export const ARCHETYPE_EXTRA_SCOPE: Record<ValidArchetypeId, string[]> = {
  supermarket:   [],
  warehouse:     [],
  manufacturing: [],
  data_centre:   ["backup"],
  ev_charging:   ["ev"],
  apartment:     [],
  hotel:         [],
};

/**
 * Suggested objectives for each archetype.
 * String values MUST match the OBJECTIVES array in rfq-form-commercial.tsx.
 */
export const ARCHETYPE_OBJECTIVES: Record<ValidArchetypeId, string[]> = {
  supermarket:   ["Reduce electricity bills", "Peak demand charge reduction", "VPP / flexibility revenue"],
  warehouse:     ["Reduce electricity bills", "Peak demand charge reduction", "Grid capacity optimisation (avoid network upgrades)"],
  manufacturing: ["Reduce electricity bills", "Peak demand charge reduction"],
  data_centre:   ["Grid resilience / backup power", "Grid capacity optimisation (avoid network upgrades)"],
  ev_charging:   ["Increase on-site EV charging capacity", "Peak demand charge reduction", "Grid capacity optimisation (avoid network upgrades)"],
  apartment:     ["Reduce electricity bills", "Maximise solar self-consumption"],
  hotel:         ["Reduce electricity bills", "Peak demand charge reduction"],
};

// ─── URL param parsing ────────────────────────────────────────────────────────

/**
 * Parse calculator prefill params from a URL search string (e.g. window.location.search).
 *
 * Returns null when no calculator-specific params are present, so that a direct
 * visit to the commercial RFQ form is completely unaffected.
 *
 * All untrusted input is validated and out-of-range values are set to null rather
 * than clamped, so the downstream form shows blanks rather than suspicious values.
 */
export function parsePrefillFromSearch(search: string): PrefillContext | null {
  const params = new URLSearchParams(search);

  const archetypeRaw = params.get("archetype");
  const kwRaw        = params.get("kw");
  const kwhRaw       = params.get("kwh");
  const npvRaw       = params.get("npv");

  // Require at least one calculator-specific param to distinguish from a bare
  // ?type=commercial direct visit.
  if (!archetypeRaw && !kwRaw && !kwhRaw) return null;

  // ── Archetype ─────────────────────────────────────────────────────────────
  let archetypeId:    ValidArchetypeId | null = null;
  let archetypeLabel: string | null           = null;
  if (archetypeRaw && (VALID_ARCHETYPE_IDS as readonly string[]).includes(archetypeRaw)) {
    archetypeId    = archetypeRaw as ValidArchetypeId;
    archetypeLabel = ARCHETYPE_LABELS[archetypeId];
  }

  // ── kW ────────────────────────────────────────────────────────────────────
  // Positive integer; cap at 50,000 kW (50 MW) as sanity limit.
  let kw: number | null = null;
  if (kwRaw) {
    const n = parseInt(kwRaw, 10);
    if (Number.isFinite(n) && n > 0 && n <= 50_000) kw = n;
  }

  // ── kWh ───────────────────────────────────────────────────────────────────
  // Positive integer; cap at 200,000 kWh (200 MWh).
  let kwh: number | null = null;
  if (kwhRaw) {
    const n = parseInt(kwhRaw, 10);
    if (Number.isFinite(n) && n > 0 && n <= 200_000) kwh = n;
  }

  // ── NPV ───────────────────────────────────────────────────────────────────
  // Integer; may be negative; cap at ±1 B EUR.
  let npvEur: number | null = null;
  if (npvRaw) {
    const n = parseInt(npvRaw, 10);
    if (Number.isFinite(n) && Math.abs(n) <= 1_000_000_000) npvEur = n;
  }

  return { archetypeId, archetypeLabel, kw, kwh, npvEur };
}

// ─── Survey patch builder ─────────────────────────────────────────────────────

/**
 * Fields from CommercialSurvey that the prefill context can populate.
 * Typed as a plain object (no CommercialSurvey import) to keep this file
 * dependency-free. The caller spreads this over INIT: { ...INIT, ...patch }.
 */
export interface SurveyPatch {
  scope:        string[];
  essPowerBand: string;
  essEnergyBand: string;
  essNotes:     string;
  objectives:   string[];
}

/**
 * Build the CommercialSurvey fields that should be pre-populated from the
 * calculator context.  All returned values are editable by the customer.
 */
export function buildSurveyPatch(ctx: PrefillContext): SurveyPatch {
  const id = ctx.archetypeId;

  // Scope: always include "ess" (calculator is BESS-only); add structural extras.
  const extraScope = id ? ARCHETYPE_EXTRA_SCOPE[id] : [];
  const scope = ["ess", ...extraScope];

  // Power / energy bands — empty string when the corresponding param is absent.
  const essPowerBand  = ctx.kw  ? kWToPowerBand(ctx.kw)   : "";
  const essEnergyBand = ctx.kwh ? kWhToEnergyBand(ctx.kwh) : "";

  // Attribution note prepended to essNotes — transparent about the source.
  const parts: string[] = [];
  if (id)      parts.push(`Site archetype: ${ARCHETYPE_LABELS[id]}`);
  if (ctx.kw)  parts.push(`Proposed power: ${ctx.kw} kW`);
  if (ctx.kwh) parts.push(`Proposed energy: ${ctx.kwh} kWh`);
  const essNotes = parts.length > 0
    ? `Prefilled from ProcuraESS feasibility screening — ${parts.join("; ")}. ` +
      `Verify these parameters reflect your actual requirements before submitting.`
    : "";

  // Objectives — pre-select archetype-relevant options.
  const objectives = id ? [...ARCHETYPE_OBJECTIVES[id]] : [];

  return { scope, essPowerBand, essEnergyBand, essNotes, objectives };
}
