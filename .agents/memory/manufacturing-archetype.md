---
name: Manufacturing archetype a6
description: Archetype defaults, calibration decisions, and hazard list for the manufacturing/industrial process BESS archetype (v2026.08-a6), added for Benchmark #5.
---

## Rule
Never inherit INDUSTRIAL_DEFAULTS for a manufacturing benchmark — it is fleet-scale (5 MW/20 MWh, €15 M, FCR-N active, terminal OPEX live). Always use the `manufacturing` archetype.

**Why:** Every hazardous default in INDUSTRIAL_DEFAULTS was confirmed by read-only inspection: FCR-N enabled at 2 MW, decommissioning €300 k, residual €500 k, load factor 65%, operating hours 5,500, no grid constraint, battery 10× too large.

## Archetype Calibration (v2026.08-a6)

| Parameter | Value | Rationale |
|---|---|---|
| Battery | 1 MW / 2 MWh (2 h) | 1–10 MW industrial benchmark band; sub-fleet scale |
| CAPEX | €850/kWh flat → €1,700,000 | Consistent with warehouse/supermarket; top of 1–10 MW band |
| Annual consumption | 5,500 MWh/yr | Medium Finnish factory on two shifts |
| Peak demand | 1,400 kW | — |
| Contracted capacity | **1,200 kW** | Deliberately < peak (200 kW gap) to engage eligibility gate |
| Operating hours | 4,000 h/yr | Two-shift: 16 h/day × 5 d/wk × 50 wk |
| Load factor | 45% | Shift peaks + idle + weekend shutdowns |
| Demand charge | €8.00/kW/month | Finnish industrial DSO tehomaksu |
| Arbitrage cycles | 180/yr | Conservative; inter-shift + overnight windows |
| SC improvement | 10% | Same as warehouse/supermarket; daytime process absorbs PV |
| Solar | 0 kWp pre-filled | Manufacturing roofs vary; configure if PV present |
| Grid treatment | `deferred_n_years` | One-time capital offset, not annual revenue |
| FCR-N | disabled, 0 MW | FCR-N had no 2026 yearly-market tender; all 7 VPP services zero |
| Decommissioning | €0 | Large-system default incompatible with 2 MWh BESS |
| Residual value | €0 | Large-system default incompatible with 2 MWh BESS |
| WACC / horizon | 8% / 15 yr | Consistent with all frozen benchmarks |

## Grid Eligibility Gate Behaviour (manufacturing defaults)

- Peak 1,400 kW > contracted 1,200 kW → 200 kW shortfall
- `reduciblePeakKw` = 300 kW for the 1 MW base
- 0.5× candidate (500 kW): shaves 150 kW < 200 kW → **suppressed to €0**
- 0.75× candidate (750 kW): shaves 225 kW ≥ 200 kW → **eligible**
- All larger candidates: eligible

## What Is NOT Modelled

Process load flexibility (compressors, demand-response, pre-heating) is explicitly excluded. Site-specific flexibility requires engineering + customer validation. Express confirmed flexibility as additional arbitrage cycles or reserve-service participation, and document the assumption.

## How to Apply

- Benchmark #5 CSV must be 15-min interval, ≥ 350 days coverage, ≥ 97% complete for investment-grade status.
- SC improvement stays at 10% (not 20%) if PV is added.
- All 7 reserve services stay disabled unless aggregator arrangement + process compatibility is confirmed.
- Terminal OPEX stays zero; replace with actual decommissioning quotes for investment-grade analysis.
