---
name: Manufacturing archetype B#5 calibration
description: Full calibration record, hazard list, and frozen financials for the manufacturing site archetype (a6) and Benchmark #5 validation.
---

## Archetype identity
- id: `"manufacturing"` · version: 2026.08-a6 · engine: 2026.08-i8
- validation script: `scripts/benchmark5-manufacturing-validation.ts` — 82 checks, all ✅ PASS

## Frozen B#5 Base-Case Financials
| Item | Value |
|---|---|
| CAPEX | €1,700,000 (€850/kWh flat, no scenario rates — identical in all 3 scenarios) |
| Grid deferral PV | €319,416.80 (deferred_n_years, N=5, r=8%, cost=€1M) |
| Net investment | €1,380,583.20 |
| Revenue Y1 | €38,480 (peak €28,800 + arb €9,680 + SC/EV/reserve €0) |
| OPEX Y1 | €22,261 |
| Net Y1 | €16,218 |
| NPV @8%/15yr | −€1,253,212 |
| IRR | −17.62% |
| Simple payback | 85.1 yr (on net investment) |
| Conservative NPV | −€1,383,047 |
| Upside NPV | −€1,182,816 |

## CSV profile (B#5)
- File: `Synthetic_Finnish_Manufacturing_15min_2025_LOAD_ONLY_1786618848098.csv`
- 35,040 rows · 100% complete · 5,500.0 MWh/yr · 1,392.153 kW peak · 627.854 kW avg · 45.10% LF
- Two-shift: 00:00–05:45 base ~220 kW; 06:00–07:00 shift-start peak; 22:00+ return to base
- Saturday partial shift; Sunday full shutdown

## Key archetype parameters
- 1,000 kW / 2,000 kWh · 2h duration · LFP
- Contracted: 1,200 kW → peak 1,392.2 kW → 192.2 kW shortfall → eligibility gate active
- Reducible: 300 kW · Demand charge: €8.00/kW/month (higher than warehouse €7.50)
- Arbitrage: 180 cycles/yr · €35/MWh spread
- Grid: deferred_n_years · N=5 · €1M upgrade cost · 8% WACC
- Decom: €0 · Residual: €0 · FCR-N: disabled
- SC: disabled · EV: disabled · Reserve: all 7 off
- SC improvement pre-set at 10% (not 20%) for future use when PV is confirmed

## Eligibility gate results (B#5)
- 0.5× (500 kW / 150 kW reducible) → INELIGIBLE (150 < 192.2 kW gap) → grid benefit suppressed to €0
- 0.75× (750 kW / 225 kW reducible) → ELIGIBLE (225 ≥ 192.2 kW)
- 1.0× (1,000 kW / 300 kW reducible) → ELIGIBLE
- 1.25× (1,250 kW / 300 kW reducible) → ELIGIBLE
- 1.5× → CONFLICT (1,500 kW > contracted×1.2 = 1,440 kW)
- 2.0× → CONFLICT
- All eligible non-conflicting candidates return negative Base-Case NPV at 8% WACC

## Allocation (all derates = 1.0 — clean non-binding case)
- pDerate 1.0 (300 kW ≪ 1,000 kW rated)
- dDerate 1.0 (300 kW ≪ 1,392 kW measured peak)
- eDerate 1.0 (180 arb cycles ≪ 365 budget; no SC/EV)

## INDUSTRIAL_DEFAULTS hazards suppressed in a6
- FCR-N: was 2 MW active → zeroed
- Decom: was €300k → zeroed
- Residual: was €500k → zeroed
- LF: 65% default → archetype uses 45%
- Operating hours: 5,500 h/yr default → archetype uses 4,000 h/yr (two-shift)
- Battery size: 5 MW/20 MWh default → archetype uses 1 MW/2 MWh

## Economic context
Negative NPV at these defaults is an honest result. Grid deferral (€319k) reduces net investment
substantially but peak shaving + arbitrage alone don't clear 8% WACC at 1 MW/2 MWh scale.
Paths to positive NPV: reserve/VPP (if aggregator confirmed), process flexibility (excluded V1),
or a larger deferral / higher upgrade cost assumption.

**Why:**
- Process flexibility excluded V1 — no confirmed aggregator contract; including it would overstate the case
- SC improvement capped at 10% — daytime process load absorbs most PV natively (vs 20% for supermarket)
- N=5 deferral (not N=7 like B#4 warehouse) — manufacturing grid buildout cycles are shorter

**How to apply:**
- Do not touch these defaults when extending B#5 unless user explicitly adjusts assumptions
- Regression script must remain 82/82 PASS after any future change
