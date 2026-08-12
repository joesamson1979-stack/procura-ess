---
name: Residential calculator honesty constraints
description: Rules the residential battery calculator must obey so benefit streams are never double-counted or overstated
---

**Rule:** Residential benefit streams must never be summed at full independent value — the battery's single daily cycle and inverter kW are shared resources.

**Why:** A code-review pass found the first corrected engine still overstated economics: solar charging + grid arbitrage competed for the same cycles, VPP assumed 8760 h reserve duty and unverified eligibility in the headline, and capacity-tariff + VPP both claimed full inverter power.

**How to apply (current model, keep consistent):**
- Solar stored-energy is a band (×0.82/×1.12 weather driver); arbitrage deducts the MATCHING band's solar cycles per scenario point.
- Solar: seasonal utilisation 0.75, RTE loss on discharge, export revenue foregone on all charged kWh.
- VPP: all band points × 0.8 availability; VPP checkbox is OFF by default (eligibility unverified) and labelled conditional when on.
- Capacity tariff derated ×0.8 when VPP also on (shared inverter kW).
- Any new stream must state which shared resource (cycles or kW) it consumes and be derated for overlap.
