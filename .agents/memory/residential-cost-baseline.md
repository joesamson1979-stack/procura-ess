---
name: Residential cost baseline (ex VAT)
description: Agreed real-supplier cost basis for the residential calculator and VAT treatment rule
---
The residential calculator's capital-cost basis is the agreed real Onninen starter-account baseline (2026): 20 kWh reference package (Dyness battery + 10 kW Solis hybrid inverter) = €6,250 ex VAT equipment + €1,200 ex VAT standard installation = €7,450 ex VAT installed.

**Why:** User explicitly approved this real pricing ("yes lets use this and apply to calculator") to replace the older inflated market-survey range (€700–1,400/kWh) which made 20 kWh systems look like €15k–€30k.

**How to apply:**
- All baseline constants live in `residentialCostBaseline` in the calculator data file and are EX VAT. Finnish 25.5% VAT is applied only where a consumer-facing incl-VAT figure is explicitly shown (helpers `baselineInstalledCostExVat/InclVat` in the engine).
- Equipment scales per kWh from the 20 kWh reference; installation is a fixed component — do not scale installation per kWh.
- Indicative upper bound = baseline × 1.30 site-complexity uplift (judgement constant).
- Kotitalousvähennys labour estimate is anchored to the installation component (min of that and the legacy 35%-of-total proxy) — a %-of-total labour proxy overstates the credit now that equipment dominates.
- Any new UI copy quoting typical system prices must derive from the baseline helpers, never hardcode ranges.
- Commercial/industrial calculators do NOT use this baseline.
