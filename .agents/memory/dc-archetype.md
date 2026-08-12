---
name: Data Centre BESS archetype
description: Engine/archetype versions, ring-fencing rules, four DC-specific fixes, and regression test field names
---

## Versions (current)
- Engine: `2026.08-i8` (`industrial-calculator-engine.ts`)
- Archetypes: `2026.08-a3` (`industrial-archetypes.ts`)

## Ring-fencing (computeAllocation DC branch)
`effectiveRatedKw = max(0, (ratedKw − resiliencePowerKw) × effectiveFraction)`
`effectiveUsable  = max(0, (usableMWh − resilienceEnergyMWh) × effectiveFraction)`

`effectiveFraction = min(declaredFraction, TOPOLOGY_CAP[upsTopology])`
Topology caps: 2N→0.40, N+1→0.70, N/none→1.0

Existing-UPS offset (gap formula): `resilienceEnergyMWh = max(0, targetMWh − existingUpsCapacityKwh/1000)`

## Four DC-specific fixes (i8)

### 1. Arbitrage / throughput use effectiveUsable (not full physical usable)
All call sites pass `dcEffectiveUsableMWh = allocation.dataCentreRingfencing?.effectiveEnergyMWh` to:
- `arbitrageThroughput(inputs, capFrac, dcEffectiveUsableMWh)` — third optional param added in i8
- `computeRevenueY1`: `const usable = (dcRingfencing ? dcRingfencing.effectiveEnergyMWh : computeUsableMWh(battery)) * capFraction`
- `computeBankabilityScore` and `collectWarnings`: call `computeAllocation(inputs)` internally to obtain the effective usable
- `calculateIndustrial` top-level: `_dcEffMainMWh = allocation.dataCentreRingfencing?.effectiveEnergyMWh`

**Why:** protected UPS/resilience energy must never enter arbitrage or throughput; the i7 arbitrage formula used full 1,800 kWh physical usable, inflating throughput and all variable-cost/NPV outputs by 2.6×.

### 2. Scenario-specific arbitrage spreads for DC
`arbitrageScenarioRates?: { conservative: number; base: number; upside: number }` added to `DataCentreInputs`.
Archetype defaults: `{ conservative: 0.030, base: 0.041, upside: 0.056 }` (EUR/kWh).
In `computeRevenueY1`: DC scenarios use `dcScenarioRates[label]`; ScenarioFactors arbitrage multiplier (0.70/1.00/1.20) still applies on top. Non-DC always use `revenue.arbitrageDiffEur_kWh`.

**Why:** DC reliability-first dispatch has different price exposure per scenario; a single global spread was analytically inconsistent with the reference workbook.

### 3. Full-year coverage recognition (365-day / 30.44 artefact)
In `assessConfidence`: `effectiveCoverageOk = interval.ok || (interval.coverageMonths >= 11.95 && interval.completenessPct >= 97 && interval.errorCount === 0)`. Both the coverage-blocker check and the "measured data applied" check now use `effectiveCoverageOk`. `interval-data.ts` is NOT modified.

**Why:** 365 days × 96 intervals = 35,040 rows, but `(tEnd − tStart) / 30.44 = 11.99 months < 12.0`, blocking investment-grade incorrectly. The completeness/gap/error gates are unchanged.

### 4. Sizing optimizer — grid benefit suppressed when DC ring-fencing leaves < 5% effective power
In `buildSizingCandidates`: for each DC candidate, `effectivePowerKw = scaledAllocation.dataCentreRingfencing.effectivePowerKw`. Threshold = `max(10, scaledMW * 1000 * 0.05)`. If `effKw < threshold`, `candidateGridBenefit = 0` and a note is appended to `conflictNote`.
At ×0.5 scale with 480 kW critical load: 8 kW effective < 25 kW threshold → benefit suppressed.
At ×0.75 and above: 108 kW+ effective → benefit retained.

**Why:** the ×0.5 candidate was getting the full €479k grid benefit despite providing only 8 kW commercial power — an artefact, not a genuine commercial case.

## requiresAdvancedEngineering
`!!inputs.dataCentre` — always true for DC. DC confidence hard-capped at "detailed" (unconditional `gradeBlockers.push`); `investment_grade` is structurally unreachable regardless of data quality.

## Regression test field names (gotcha)
BatteryInputs uses `usableDoDPct` (NOT `depthOfDischargePct`) and requires `endOfLifeCapacityPct`.
RevenueInputs uses `deferredUpgradeCostEur` / `deferralYears` (NOT `gridUpgradeCostEur` / `gridDeferralYears`).
RevenueInputs uses `resilienceValueEur_year` (NOT `resilienceEur`).
CapexInputs uses `batteryEur`, `pcsEur`, `epcEur`, `bosEur`, `gridConnectionEur`, `engineeringEur`, `fireProtectionEur`, `otherCapexEur`, `contingencyPct`.
SiteInputs requires `solarCapacityKwp`, `windCapacityKw`, `peakEnergyPremiumEur_kWh`.
Pass `options.intervalStatus` to `calculateIndustrial` to reach "detailed" confidence in tests.
