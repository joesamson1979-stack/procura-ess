---
name: Supermarket archetype Benchmark #3 preparation
description: What changed in archetype a4 for the supermarket, and structural rules for ArchetypeDefaults expansion.
---

## What was added to ArchetypeDefaults (interface, industrial-archetypes.ts)

Three categories of new optional fields — none of these existed before a4:

**Revenue Pick additions** (new fields archetypes can now explicitly set):
- `arbitrageDiffEur_kWh` — explicit spread, not just inherited from INDUSTRIAL_DEFAULTS
- `demandChargeEur_kW_month` — align revenue-side demand charge with site/network tariff
- `selfConsumptionImprovementPct` — per-archetype SC improvement %, not shared 20% default
- `gridPurchasePriceEur_kWh` / `exportRateEur_kWh` — explicit for SC net spread calculation
- `reserveServices` — full array override; the only way to suppress the inherited 2 MW FCR-N

**New opex section** (terminal values only):
```typescript
opex?: Partial<Pick<IndustrialInputs["opex"], "decommissioningEur" | "residualValueEur">>;
```
Running OPEX rates (fixedOM, insurance, EMS, varOM) live in SCENARIO_FACTORS — never put them here.

**applyArchetypeDefaults change:**
```typescript
opex: { ...inputs.opex, ...archetype.defaults.opex },
```
`{ ...obj, ...undefined }` = `{ ...obj }` — safe for archetypes with no opex block.

## Supermarket a4 benchmark values (frozen)

| Field | Value | Rationale |
|---|---|---|
| Rated power | 250 kW | Archetype |
| Rated energy | 500 kWh / 2 h | Archetype |
| CAPEX | €850/kWh flat = €425,000 | No scenario rates — all three scenarios identical |
| Demand charge | €7.00/kW/month | Aligned site + revenue (was €7.50 mismatch from INDUSTRIAL_DEFAULTS) |
| SC improvement | 10% | Conservative: high daytime fridge/store load absorbs most PV natively |
| Grid purchase | €0.095/kWh | Finnish C&I supply tariff |
| Export rate | €0.030/kWh | Excess PV export |
| Arbitrage spread | €0.035/kWh | €35/MWh, ×0.70/×1.00/×1.20 across scenarios |
| Arbitrage cycles | 200/yr | |
| Reserve/VPP | All disabled, 0 MW | 250 kW below standalone FCR/aFRR thresholds |
| Decommissioning | €0 | Large-system default (€300k) wrong for 500 kWh |
| Residual value | €0 | Large-system default (€500k) wrong for 500 kWh |
| Project horizon | 15 yr (inherited) | |
| WACC | 8% (inherited) | |

## Benchmark #3 V1 Reference Case (FROZEN — 81/81 PASS, 0 FAIL)

**CSV:** 35,040 rows · 2,029.59 MWh · 348.471 kW peak · 231.688 kW avg · 66.487% LF · 100% complete · 0 parse errors
**Confidence:** Investment-Grade Analysis (35,040-row validated dataset, all gates pass)
**Sizing recommendation:** NOT RECOMMENDED (all 6 candidates negative NPV at 8% WACC)

| | Conservative | Base | Upside |
|---|---|---|---|
| Gross CAPEX | €425,000 | €425,000 | €425,000 |
| Net investment | €425,000 | €425,000 | €425,000 |
| Revenue Y1 | €13,183 | €13,989 | €14,527 |
| — Peak shaving | €10,080 | €10,080 | €10,080 |
| — Self-consumption | €1,221 | €1,221 | €1,221 |
| — Arbitrage | €1,882 | €2,689 | €3,227 |
| OPEX Y1 | €8,848 | €5,630 | €3,941 |
| Net benefit Y1 | €4,335 | €8,360 | €10,586 |
| 15-yr NPV @8% | −€391,485 | −€358,176 | −€339,922 |
| IRR | −18.86% | −13.32% | −11.20% |
| Simple payback | 98.0 yr | 50.8 yr | 40.1 yr |
| Discounted payback | >horizon | >horizon | >horizon |

## Economic spot-check (Y1, before eDerate, no reserve services)

| Stream | Value |
|---|---|
| Peak shaving (all scenarios) | €10,080/yr (120 kW × €7.00 × 12) |
| Self-consumption (base) | ≈ €1,221/yr (220 MWh × 10% × 0.88 × €65/MWh × 0.97) |
| Arbitrage Y1 Base | ≈ €2,691/yr (0.45 MWh × 0.88 × 200 × €35/MWh × 0.97) |
| OPEX Base fixed Y1 | ≈ €5,399/yr (1.27% × €425k for fixedOM + insurance + EMS) |

## Why the inherited FCR-N 2 MW was dangerous

`INDUSTRIAL_DEFAULTS.revenue.reserveServices` has FCR-N enabled at 2.0 MW committed.
`ArchetypeDefaults.revenue` previously could NOT override `reserveServices` (not in Pick list).
After `applyArchetypeDefaults`, the 2 MW FCR-N survived unchanged → pDerate = min(1, 0.25/2.0) = 0.125
→ 87.5% revenue collapse on arbitrage and peak shaving. Now explicitly replaced by all-disabled array.

## Rules for future ArchetypeDefaults expansion

- Only add fields to the revenue Pick that an archetype genuinely needs to differ from INDUSTRIAL_DEFAULTS.
- Never put running OPEX rates (fixedOM, insurance, EMS, varOM) in archetype.defaults.opex — those are engine-side SCENARIO_FACTORS only.
- When adding a new opex-settable field, add it to both the `opex?` Pick and a comment in applyArchetypeDefaults.
- `reserveServices` must be a complete 7-product array (all products present, enabled=false, committedMW=0) — partial arrays are not supported by the merge logic (array spread replaces the whole array).
