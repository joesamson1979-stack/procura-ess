---
name: Hotel archetype B#6 correction record
description: Four corrections applied to the hotel archetype before B#6 CSV generation; what was wrong, what was fixed, and what must stay as-is.
---

## What was corrected (archetype version 2026.08-a6 → B#6 ready)

All four corrections are in `artifacts/procura-ess/src/lib/industrial-archetypes.ts`,
hotel `defaults` block only. No engine changes, no script changes.

| # | Field | Was | Now | Why |
|---|---|---|---|---|
| 1 | `revenue.reserveServices` | Inherited — FCR-N **enabled at 2 MW** from INDUSTRIAL_DEFAULTS | All 7 products **disabled at 0 MW** | 300 kW BESS can't commit 2 MW; pDerate was 0.14; all economics were fabricated |
| 2 | `opex.decommissioningEur` | Inherited **€300,000** | **€0** | Calibrated for 20 MWh fleet; 59% of hotel CAPEX (€510k); wrong scale |
| 3 | `opex.residualValueEur` | Inherited **€500,000** | **€0** | 98% of hotel CAPEX; phantom terminal windfall; same fix as supermarket/warehouse/manufacturing |
| 4 | `revenue.demandChargeEur_kW_month` | Not set (inherited 7.5 by coincidence) | **Explicit 7.5** | Belt-and-suspenders; all other peak-shaving archetypes set this explicitly |
| 5 | `revenue.selfConsumptionImprovementPct` | Inherited **20%** | **15%** | Hotels partially absorb daytime PV via evening HVAC/kitchen; 15% is the right midpoint between manufacturing (10%) and the general default (20%) |

## What was NOT changed (confirmed unchanged by verification script)

- battery.ratedPowerMW = 0.3 MW · ratedEnergyMWh = 0.6 MWh · 2h duration
- capex: €510,000 flat (€850/kWh × 600 kWh) · capexScenarioRates = null
- site: 2,400 MWh/yr · 650 kW peak · 700 kW contracted (no grid constraint) · 42% LF
- revenue.arbitrageDiffEur_kWh = 0.035 · arbitrageCyclesPerYear = 220
- revenue.gridCapacityTreatment = "none" · evChargingEnabled = false · resilienceEnabled = false
- revenue.selfConsumptionEnabled = false (solar disabled by default)
- financing: WACC 8% · 15-year horizon
- No engine logic changed

## Regression after correction

- B#4 Logistics/EV Fleet: 66/66 ✅ PASS — unchanged
- B#5 Manufacturing: 82/82 ✅ PASS — unchanged
- B#1–B#3 frozen within B#4 regression suite ✅

## Hotel archetype — key calibration facts for B#6

- CAPEX: €510,000 (all scenarios, no scenario rates)
- Grid: treatment = "none"; peak (650 kW) < contracted (700 kW) → no eligibility gate fires; all 6 sizing candidates receive €0 grid benefit
- Grid conflict ceiling: 700 × 1.2 = 840 kW → no candidate (max 600 kW at 2.0×) is conflicted
- Demand charge: €7.5/kW/month = €90/kW/yr (lower than manufacturing's €8.00; matches Finnish hotel DSO tariff range)
- Arbitrage: 220 cycles/yr · €35/MWh · derates 1.0 (220 ≤ 365 budget)
- Peak shaving: 150 kW reducible · all derates 1.0 (150 ≤ 300 kW rated, 150 ≤ 650 kW measured peak)
- Terminal OPEX: both €0 (benchmark-scale — consistent with supermarket/warehouse/manufacturing)
- SC latent rate: 15% (active only when selfConsumptionEnabled = true and solar data provided)

## B#6 CSV design targets

- 35,040 rows · 15-min · full calendar year · 100% completeness
- ~2,400 MWh/yr · ~650 kW peak · ~274 kW avg · ~42% LF
- Finnish hotel pattern: breakfast peak 06:30–09:00 · dinner/evening peak 17:30–22:00 · overnight base ~130–150 kW
- Seasonal: summer tourism (Jul–Aug peaks) · winter/Christmas (Dec–Jan) · shoulder troughs (Mar–Apr, Oct–Nov)
- Weekend: Fri–Sat higher occupancy; Sun–Thu lower
- No grid constraint: peak must stay ≤ ~660 kW (below 700 kW contracted) so gate does not fire accidentally

**Why:**
- Hotel archetype was the only one of seven that had not received the opex/reserveServices fixes already applied to supermarket (a4), warehouse (a5), and manufacturing (a6).
- The omission caused pDerate = 0.14 from phantom FCR-N, plus phantom terminal values worth more than CAPEX.
- All four corrections follow the identical pattern already proven in the three prior archetypes.

**How to apply:**
- Do not touch these defaults when running B#6 validation — they are now correct.
- B#6 regression script must include the same B#1–B#5 regression suite (extend B#5 script pattern).
- If a customer later adds PV to a hotel: set selfConsumptionEnabled=true and confirm the 15% SC improvement is appropriate for their specific load shape before using it.
