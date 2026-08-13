---
name: Hotel archetype a7 corrections and B#6 freeze
description: Four corrections applied to hotel archetype defaults; B#6 frozen with durable regression script; archetype version bumped to a7.
---

## Hotel Archetype — Four Corrections (a7)

File: `artifacts/procura-ess/src/lib/industrial-archetypes.ts` (id: `"hotel"`)

**Correction 1 — Reserve services zeroed**
All 7 products (FCR-N, FCR-D-Up, FCR-D-Down, aFRR-Up, aFRR-Down, mFRR-Up, mFRR-Down) set `enabled: false, committedMW: 0`.
Without this block, inherited `INDUSTRIAL_DEFAULTS` FCR-N at 2 MW active → pDerate ≈ 0.1395 → all hotel economics invalid.

**Correction 2 — Terminal OPEX zeroed**
`opex: { decommissioningEur: 0, residualValueEur: 0 }`.
Inherited €300k decommissioning + €500k residual are calibrated for a 20 MWh fleet — incompatible with a 600 kWh hotel BESS.

**Correction 3 — Demand charge explicit**
`demandChargeEur_kW_month: 7.5` added to revenue block.
Aligns revenue rate with site.networkDemandChargeEur_kW_month = 7.5.

**Correction 4 — SC improvement explicit**
`selfConsumptionImprovementPct: 15` added to revenue block.
Hotel evening HVAC/kitchen load shape → 15% (not inherited 20% engine-wide default).
SC remains disabled (selfConsumptionEnabled: false); 15% activates correctly if PV confirmed.

## Archetype Version

`ARCHETYPE_ASSUMPTIONS_VERSION = "2026.08-a7"` (bumped from a6 at B#6 freeze)

## B#6 Frozen Benchmark

**File:** `scripts/benchmark6-hotel-validation.ts` — 97/97 ✅ PASS
**CSV:** `attached_assets/Synthetic_Finnish_Hotel_15min_2025_LOAD_ONLY_(2)_1786638691219.csv`
- 35,040 rows · 2,400.0 MWh · 633.682 kW peak · 43.24% LF · investment-grade ✅
- Seasonal character: winter-dominant Finnish city/business hotel (Jan/Dec peak months)

**Key Base-Case results (frozen):**
- CAPEX: €510,000 (€850/kWh × 600 kWh; flat; no scenario rates)
- Grid: treatment = "none" (peak 633.7 kW < 700 kW contracted) → €0 grid benefit all scenarios
- Revenue Y1: €17,049 (€13,500 peak shaving + €3,549 arbitrage)
- OPEX Y1: €6,723
- Net Y1: €10,326
- NPV @8%/15yr: −€425,812
- IRR: −12.81%
- Simple payback: 49.4 yr
- Conservative NPV: −€466,337 · Upside NPV: −€403,590
- All derates = 1.0000 (no oversubscription in any budget)

**Why:**  All six frozen benchmarks (#1–#6) now have dedicated regression scripts and correct archetype parameters.

## SC Isolation Map (critical — must not bleed between archetypes)

| Archetype | SC improvement | SC enabled |
|---|---|---|
| Hotel (B#6) | **15%** | false (latent) |
| Warehouse (B#4) | 10% | true |
| Manufacturing (B#5) | 10% | false (latent) |
| Supermarket (B#3) | 20% | true |

**How to apply:** Any future change to hotel SC improvement must not touch warehouse/manufacturing/supermarket values. Run all regression suites after any archetype edit.
