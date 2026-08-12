---
name: Industrial BESS engine honesty constraints
description: Allocation budgets, confidence gating, and interval-data rules in the industrial feasibility engine
---

The industrial calculator (`industrial-calculator-engine.ts` + `industrial-archetypes.ts` + `interval-data.ts`) enforces three shared-resource budgets — any new value stream MUST claim from one of them:

- **Power budget** (rated kW): peak shaving + EV peak buffering + reserve committed MW. Oversubscription derates ALL power-based revenues proportionally.
- **Demand-charge budget** (site metered peak kW): peak shaving + EV buffering monetise the SAME meter peak; combined claim capped at site peak, both derated together.
- **Cycle budget** (maxCyclesPerYear): arbitrage + self-consumption shifting + EV energy shifting + reserve activation MWh. Oversubscription derates all energy-based revenues. `arbitrageThroughput` must stay consistent with these claims (it excludes activation MWh because `reserveActivationThroughput` is added separately at every call site).

**Why:** the code-review round found the same avoided kW / stored MWh being monetised twice when a new stream was added without joining a budget — this is the recurring failure mode.

**How to apply:** when adding a stream, decide power- vs energy-based, add its claim to `computeAllocation`, apply the matching derate factor in `computeRevenueY1`, and split power/energy components for `buildYearlyData` scaling (energy parts scale with capacity fraction; power/demand parts stay flat).

Additions (correction pass, re-audit PASS on all 9 spec items):
- Grid-upgrade deferral claims peak-shaving power (shares pDerate) even when demand-charge reduction is off; curtailment joins the cycle budget (shares eDerate).
- Reserve/market coexistence is ENFORCED: `reserveOverlapFraction` (Σ committedMW/ratedMW × eligibleHours/8760) shrinks the market cycle budget; activation energy has its own derate. Never regress this to warning-only.
- Indicative mode must show ≈/rounded KPIs with "screening estimate" tags — full precision only at detailed/investment grade.

Other rules:
- Confidence levels: investment_grade requires interval validation ok AND tariff fields nonzero AND explicit user confirmation switch AND `measuredDataApplied` (site inputs exactly match stats derived from the validated upload; hand-editing revokes eligibility). Resilience value is customer-declared only, never invented, excluded from scenario factors.
- Finnish interval CSVs use `;` delimiter with `,` decimals — never split on `,` when `;` present. Naive timestamps parsed as UTC for determinism.
- `applyArchetypeDefaults` rescales CAPEX/fixed O&M to a benchmark €/kWh for the archetype battery size — otherwise small archetypes inherit the multi-MW default budget and all screen as unviable for the wrong reason.
