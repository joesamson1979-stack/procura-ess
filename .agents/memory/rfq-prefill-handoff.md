---
name: Industrial→Commercial RFQ Prefill Handoff
description: How calculator URL params flow into the commercial RFQ form, priority rules, and test setup.
---

## Rule
The industrial calculator CTA appends `?archetype=<id>&kw=<kW>&kwh=<kWh>&npv=<EUR>` to the commercial RFQ URL.
`rfq-prefill.ts` (pure TS, no React) parses and validates these params and maps them to a `SurveyPatch` that pre-fills scope, power/energy bands, objectives, and essNotes.

**Why:** Closing the conversion funnel — users arriving from a configured calculator screen should not see a blank form.

## Priority order
1. Prefill patch applied as `useState` lazy init (runs once on mount)
2. localStorage draft restore (useEffect) — OVERWRITES prefill if a real draft exists
3. Server draft restore (useEffect, signed-in only) — OVERWRITES localStorage draft

The `prefill` state itself is NEVER overwritten, so the screening summary card always shows when URL params are present, even if draft restoration changes the form fields.

## Screening summary card
- Appears at step 0 (Organisation) — first thing users see
- Compact context banner also appears at step 1 (Project Scope) explaining pre-selected scope
- Shows: archetype label, BESS kW/kWh, indicative NPV (green/red, formatted as ±€X k / ±€X.X M)
- `formatNpvDisplay(eur)` is a module-level helper in rfq-form-commercial.tsx

## Band mapping (must stay in sync with rfq-form-commercial.tsx constants)
- Power: ≤100→"50–100 kW", ≤250→"101–250 kW", ≤500→"251–500 kW", ≤750→"501–750 kW", ≤1000→"751–1,000 kW", >1000→">1,000 kW (large-scale — custom project)"
- Energy: ≤250→"100–250 kWh", ≤500→"251–500 kWh", ≤1000→"501 kWh–1 MWh", ≤2000→"1–2 MWh", ≤4000→"2–4 MWh", >4000→"Over 4 MWh"

## Scope extras per archetype
- `data_centre`: adds "backup"
- `ev_charging`: adds "ev"
- All others: only "ess"

## Vitest in procura-ess
- Added `"vitest": "^4.1.0"` to devDependencies
- `vitest.config.ts` at root with `environment: "node"`, alias `@→src`
- `"test": "vitest run --config vitest.config.ts"` in scripts
- Test file: `src/lib/__tests__/rfq-prefill.test.ts` (52 tests)
