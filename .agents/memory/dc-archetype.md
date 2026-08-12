---
name: Data Centre BESS Archetype
description: Design decisions, ring-fencing logic, confidence rules, and invariants for the data_centre archetype in the Industrial BESS engine.
---

# Data Centre BESS Archetype

## Engine / Archetype Versions
- Engine: `2026.08-i7`
- Archetype set: `2026.08-a2`

## Architecture

- `DataCentreInputs` interface: 10 fields in `industrial-calculator-engine.ts`
- `dataCentre?: DataCentreInputs` field on `IndustrialInputs`
- Ring-fencing computed at TOP of `computeAllocation()` before any commercial claim
- `effectiveRatedKw` and `effectiveUsable` replace physical ratings in ALL commercial budget guards
- `dataCentreRingfencing` on `CapacityAllocation` — full breakdown for UI display
- `requiresAdvancedEngineering: boolean` and `advancedEngineeringNote: string` on `IndustrialResult`

## Ring-Fencing Formula (i7 — three-layer)

```
1. Topology cap
   TOPOLOGY_CAP = { "2N": 0.40, "N+1": 0.70, "N": 1.0, "none": 1.0 }
   effectiveFraction = min(commercialDispatchFraction, TOPOLOGY_CAP[upsTopology])

2. Power ring-fence (unchanged)
   resiliencePowerKw = min(criticalLoadKw, ratedKw)

3. Energy ring-fence with existing-UPS gap formula (i7)
   targetResilienceEnergyMWh = criticalLoadKw × minResilienceDurationMin / 60 / 1000
   existingUpsOffsetMWh      = min(existingUpsCapacityKwh / 1000, targetResilienceEnergyMWh)
   resilienceEnergyMWh       = max(0, targetResilienceEnergyMWh - existingUpsOffsetMWh)

4. Commercial capacity
   effectiveRatedKw = max(0, (ratedKw - resiliencePowerKw) × effectiveFraction)
   effectiveUsable  = max(0, (usable  - resilienceEnergyMWh) × effectiveFraction)
```

**Important:** existing UPS offsets ENERGY only, not power. Power ring-fence is always the full criticalLoadKw.

## Confidence Hard-Cap (i7)

`assessConfidence()` always adds a DC-specific blocker when `inputs.dataCentre` is defined:
- DC results are NEVER eligible for `investment_grade`
- Maximum automated level: `"detailed"` with label `"Detailed Feasibility / Advanced Engineering Review Required"`
- An additional blocker fires if IT load × PUE diverges from site peak demand by > 10%
- Non-DC archetypes: completely unaffected (blocker only fires inside `if (inputs.dataCentre)`)

## Generator / Topology Validation (i7)

Added to `computeAllocation()` notes and `collectWarnings()`:
- **No generator + bridge < 30 min**: warning — insufficient for no-generator site
- **Generator >= criticalLoadKw + bridge > 2 min**: note — conservative; reduces commercial headroom
- **Partial generator coverage**: note — verify ring-fenced power covers the unprotected portion
- **Topology cap fires**: note naming topology and capped fraction

## dataCentreRingfencing fields (i7 — extended)

| Field | Description |
|---|---|
| `resiliencePowerKw` | kW ring-fenced (never commercial) |
| `targetResilienceEnergyMWh` | Raw energy target before existing-UPS offset |
| `existingUpsOffsetMWh` | kWh covered by pre-existing UPS battery |
| `resilienceEnergyMWh` | Net ring-fenced energy on new BESS (gap) |
| `topologyCapFraction` | Max fraction from UPS topology |
| `effectiveFraction` | min(declared, topologyCap) |
| `commercialDispatchFraction` | Alias of effectiveFraction (UI compat) |
| `effectivePowerKw` | Commercial kW after ring-fencing |
| `effectiveEnergyMWh` | Commercial MWh after ring-fencing |

## Key Invariants

- Ring-fenced capacity CANNOT be claimed by any commercial stream — structural enforcement via effectiveRatedKw/effectiveUsable
- `gridUpgradeDeferralEur = 0` in `computeRevenueY1()` — unchanged
- `cfSeries[0] = -totalCapex + gridCapitalBenefitEur` — unchanged
- Non-DC archetypes: `dataCentre = undefined` → no ring-fencing, no topology cap, no confidence blocker
- EV Benchmark #1: isolated by `dataCentre = undefined`; all frozen values confirmed unaffected through i7

## Screening Defaults (data_centre archetype, a2)

- IT load: 800 kW, PUE 1.5 → 1,200 kW facility, grid 1,500 kW
- Existing UPS: 200 kWh (covers full 100 kWh target at 15 min bridge → net energy ring-fencing = 0)
- Generator: 1,200 kW (covers full critical load → bridge is conservative)
- Critical load ring-fenced: 400 kW, min bridge: 15 min, topology: N+1, fraction: 0.50
- Effective fraction: 0.50 (not capped by N+1 which allows up to 0.70)
- Net commercial: 900 kWh / 300 kW (more than old i6 because existing UPS covers energy gap)
- CAPEX: C=€650/kWh, B=€500/kWh, U=€400/kWh on 2.0 MWh gross

## Classification

- `requiresAdvancedEngineering = true` always when `inputs.dataCentre` is defined
- Confidence hard-capped at "Detailed Feasibility / Advanced Engineering Review Required"
- UI: amber banner before confidence section + badge on DC inputs panel header
- `collectWarnings()` adds PUE/peak divergence and no-generator warnings

**Why:** DC BESS topology interactions (UPS redundancy, generator tie-in, critical power bus) cannot be automated. The ring-fencing must be structurally enforced AND the confidence scorer must be DC-aware so the badge and banner never contradict each other.
