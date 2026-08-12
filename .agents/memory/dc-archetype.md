---
name: Data Centre BESS Archetype
description: Design decisions, ring-fencing logic, and invariants for the data_centre archetype added to the Industrial BESS engine.
---

# Data Centre BESS Archetype

## Architecture

- `DataCentreInputs` interface added to `industrial-calculator-engine.ts` (after `OpexInputs`)
- `dataCentre?: DataCentreInputs` field added to `IndustrialInputs`
- Ring-fencing computed at the TOP of `computeAllocation()` before any commercial dispatch claim
- `effectiveRatedKw` and `effectiveUsable` replace `ratedKw` and `usable` in ALL commercial dispatch math
- Physical `ratedKw` is still used for `ratedPowerMW` in the returned allocation object (unchanged reporting)
- `dataCentreRingfencing` added to `CapacityAllocation` for UI display
- `requiresAdvancedEngineering: boolean` and `advancedEngineeringNote: string` added to `IndustrialResult`

## Ring-Fencing Formula

```
resiliencePowerKw  = min(criticalLoadKw, ratedKw)
resilienceEnergyMWh = criticalLoadKw × minResilienceDurationMin / 60 / 1000
effectiveRatedKw   = max(0, (ratedKw - resiliencePowerKw) × fraction)
effectiveUsable    = max(0, (usable - resilienceEnergyMWh) × fraction)
```

where `fraction = commercialDispatchFraction` (0–1).

## Key Invariants

- Ring-fenced capacity CANNOT be claimed by any commercial stream — the math is structural, not a warning
- `gridUpgradeDeferralEur = 0` in `computeRevenueY1()` — unchanged (DC is a capital offset only)
- `cfSeries[0] = -totalCapex + gridCapitalBenefitEur` — unchanged
- Battery augmentation still applied separately at `augmentationYear` in `buildYearlyData()`
- Non-DC archetypes: `dataCentre = undefined` → `effectiveRatedKw = ratedKw`, `effectiveUsable = usable` (no change to existing behavior)

## Screening Defaults (data_centre archetype)

- IT load: 800 kW, PUE 1.5 → facility 1,200 kW
- Grid connection: 1,500 kW, UPS topology: N+1
- Existing UPS capacity: 200 kWh, backup generator: 1,200 kW
- Critical load ring-fenced: 400 kW, min resilience: 15 min → 100 kWh reserved
- Commercial dispatch fraction: 50%
- Net commercial: (1,800 kWh – 100 kWh) × 50% = 850 kWh / (1,000 – 400) kW × 50% = 300 kW
- CAPEX scenario rates: Conservative €650/kWh, Base €500/kWh, Upside €400/kWh
- Revenue: peak shaving enabled (150 kW), arbitrage disabled, resilience enabled, reserve disabled

## Classification

- `requiresAdvancedEngineering = true` always when `inputs.dataCentre` is defined
- UI: amber banner "Advanced / Engineering Review Required" before confidence section
- Results never promoted to investment-grade for DC regardless of interval data quality (this is enforced by the banner, not by the confidence scoring — future: the confidence scorer could also hard-cap DC at "detailed")

## Version Tracking

- Engine version bumped to `2026.08-i6`
- Archetype version bumped to `2026.08-a2`

**Why:** DC BESS is operationally complex — UPS topology interactions, generator tie-in, critical power bus design, and fire suppression co-location rules cannot be automated. The ring-fencing must be structurally enforced (not just warned about) to prevent the engine from presenting inflated commercial returns that assume protected capacity is commercially available.
