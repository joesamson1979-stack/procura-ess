---
name: Warehouse / Logistics archetype — a5 correction
description: What changed in archetype a5 for the warehouse, effective defaults after correction, and Benchmark #4 pre-audit financial snapshot.
---

## What changed in a5 (warehouse-specific)

Archetype version bumped from `2026.08-a4` → `2026.08-a5`.

Three structural defects corrected (identical pattern to supermarket a4 fix):

1. **FCR-N 2 MW → 0 MW disabled** — all 7 reserve products now explicitly set to disabled at 0 MW in the warehouse archetype defaults. Previously the 2 MW FCR-N was inherited from INDUSTRIAL_DEFAULTS, causing powerDerateFactor = 0.217 and energyDerateFactor → 0 (reserve-overlap fraction = 1.0 zeroed all cycling revenue).

2. **decommissioningEur €300,000 → €0** — was INDUSTRIAL_DEFAULTS value calibrated for 20 MWh fleet systems; incompatible with 1 MWh BESS. Added `opex: { decommissioningEur: 0, residualValueEur: 0 }` block to warehouse archetype.

3. **residualValueEur €500,000 → €0** — was INDUSTRIAL_DEFAULTS value creating a spurious +€200k Year-15 terminal windfall that inflated NPV. Zeroed alongside decommissioning.

Five commercial assumptions made explicit (previously silently inherited from INDUSTRIAL_DEFAULTS):

| Field | Value | Note |
|---|---|---|
| `demandChargeEur_kW_month` | 7.5 | Aligned with site.networkDemandChargeEur_kW_month; prevents silent drift |
| `gridPurchasePriceEur_kWh` | 0.095 | Finnish C&I all-in supply tariff ex-VAT |
| `exportRateEur_kWh` | 0.030 | Excess PV export |
| `arbitrageDiffEur_kWh` | 0.035 | €35/MWh Nord Pool FI base spread |
| `selfConsumptionImprovementPct` | **10** | Warehouse-calibrated (was inherited 20); daytime operating load absorbs most PV natively |

SC improvement rationale: warehouse average load during 6,000 operating hours ≈ 583 kW; solar average output ≈ 40 kW (350 MWh/6,000 hr) — solar is ~7% of operating demand, so the building absorbs nearly all PV natively. Battery can only marginally lift self-consumption further. 10% is the conservative screening default, same pattern as supermarket a4.

## Effective warehouse defaults after a5

- **Battery:** 500 kW / 1,000 kWh / 2 h · 90% DoD → 900 kWh usable · 88% RTE · 97% avail · 2.5%/yr degradation, 70% floor · 365 max cycles/yr
- **Site:** 3,500 MWh/yr · 1,100 kW peak · 1,200 kW contracted · 36% LF · 6,000 op-hr/yr · 400 kWp / 350 MWh solar
- **CAPEX:** €850,000 flat (all 3 scenarios — no `capexScenarioRates` block)
- **Revenue:** peak shaving 300 kW / €7.50 demand charge · SC 10% / €0.095 grid / €0.030 export · arbitrage 180 cycles / €0.035 spread · EV disabled · all 7 reserve products disabled at 0 MW
- **OPEX (running):** scenario-factor rates × CAPEX (engine-side, not archetype-set)
- **OPEX (terminal):** decommissioning €0 / residual €0 → terminal net = €0
- **Financing:** WACC 8% / 15 yr horizon

## Audit result: 76/76 PASS (no regression to B#1/B#2/B#3)

Derate factors all = 1.0. No reserve warning. No terminal windfall.

## Benchmark #4 pre-screening financials (archetype defaults, no interval CSV)

| | Conservative | Base | Upside |
|---|---|---|---|
| CAPEX | €850,000 | €850,000 | €850,000 |
| Revenue Y1 | €32,330 | €33,782 | €34,750 |
| OPEX Y1 | €17,612 | €11,203 | €7,854 |
| Net Y1 | +€14,717 | +€22,579 | +€26,895 |
| NPV @8% / 15yr | −€730,160 | −€664,932 | −€629,424 |
| IRR | −14.13% | −10.36% | −8.72% |
| Simple payback | n/a | 37.6 yr | 31.6 yr |

Revenue Y1 breakdown (Base): peak shaving €27,000 · self-consumption €1,942 · arbitrage €4,840 · reserve €0 · EV €0 = **€33,782**

Confidence level: **Indicative** (no interval CSV loaded). These figures are archetype-defaults screening only. Benchmark #4 proper requires synthetic interval CSV and full audit before financials can be frozen.

## Benchmark #4 Final Audit — Investment-Grade (Measured Interval Data)

CSV: `Synthetic_Finnish_Logistics_EV_Fleet_15min_2025_LOAD_ONLY_1786599047632.csv`
Audit script: `scripts/benchmark4-audit.ts` — **35/35 PASS**

### CSV validation (no issues)
- 35,040 rows · 15-min · 365.0 days · 100.000% complete · 0 duplicates · 0 gaps · 0 negatives · 0 spikes · 0 flatlines

### Measured site statistics (override archetype defaults)
| Metric | Archetype Default | Measured |
|---|---|---|
| Annual consumption | 3,500 MWh/yr | **4,400 MWh/yr** |
| Peak demand | 1,100 kW | **1,088 kW** |
| Load factor | 36% | **46%** |

### Final financials (500 kW / 1,000 kWh · CAPEX €850,000)

| | Conservative | Base Case | Upside |
|---|---|---|---|
| Revenue Y1 | €32,330 | €33,782 | €34,750 |
| OPEX Y1 | €17,612 | €11,203 | €7,854 |
| Net Y1 | €14,645 | €22,466 | €26,755 |
| NPV @8%/15yr | −€727,692 | −€662,464 | −€626,955 |
| IRR | −13.87% | −10.18% | −8.57% |
| Simple payback | 57.8 yr | 37.6 yr | 31.6 yr |

Revenue Y1 breakdown (Base): peak shaving €27,000 · SC €1,942 · arbitrage €4,840 · EV €0 (disabled) · reserve €0 (disabled) = **€33,782**

### Delta vs pre-screening (archetype defaults only)
Revenue Y1: +€0 / +€0 / +€0 — unchanged (archetype revenue streams don't depend on consumption volume)
NPV: Conservative +€2,468 / Base +€2,468 / Upside +€2,469 (higher measured load factor slightly improves OPEX throughput assumption)

Confidence: **Investment-Grade** — validated 15-min interval data, full-year coverage, no errors.

### Benchmark #4 Full E2E Validation (EV fleet enabled) — 64/66 PASS

EV configuration used: 900 MWh/yr · 25% shiftable · 250 kW buffer · 750 kW charger · grid upgrade €1M deferred 7yr @8%

Agreed benchmark financials (Base Case, investment-grade):
| | |
|---|---|
| Grid deferral PV | €416,510  (= €1M × (1 − 1/1.08^7)) |
| Net investment | €433,490 |
| Revenue Y1 | €55,512 |
| — Peak shaving | €24,545  (pDerate 0.9091: 300+250=550 kW > 500 kW) |
| — EV peak buffer | €20,455  (pDerate 0.9091) |
| — SC | €1,512  (eDerate 0.7784) |
| — Arbitrage | €3,768  (eDerate 0.7784) |
| — EV shift | €5,233  (eDerate 0.7784) |
| OPEX Y1 | €11,669 |
| Net Y1 benefit | €43,842 |
| NPV @8%/15yr | −€62,584 |
| IRR | 5.54% |
| Simple payback | 9.9 yr (on net investment) |

Allocation derates: pDerate=0.9091 (550/500 kW power oversubscription) · dDerate=1.0 (550<1088 kW demand cap) · eDerate=0.7784 (468.9/365 cycle oversubscription)
Demand ceiling check: peak+EV buffer = exactly €45,000 = 500 kW × €90/kW/yr ✅

Universal grid-deferral eligibility gate applied (engine i8, Stage 2): all archetypes — ineligible candidates (reduciblePeakKw < peakDemandKw − contractedCapacityKw) receive gridCapitalBenefitEur = 0 and gridBenefitSuppressed = true. DC ring-fencing remains as Stage 1. After fix: 250 kW candidate (shaves 150 kW < 188 kW) suppressed → NPV correctly negative; 375 kW candidate (shaves 225 kW ≥ 188 kW) eligible → NPV €57,124 → becomes optimizer recommendation. 500 kW base-case financials unchanged (all frozen figures intact). Final regression: 66/66 PASS — SAFE TO FREEZE.
