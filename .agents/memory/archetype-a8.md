---
name: Archetype version a8 + reserve bleed fix
description: Pass #2 — data_centre/ev_charging/apartment now explicitly zero all reserve services; version 2026.08-a8
---

**Rule:** Every industrial archetype MUST have an explicit `reserveServices` array in its `revenue` defaults, with all products `enabled: false` and `committedMW: 0`. Without it, the archetype inherits the INDUSTRIAL_DEFAULTS FCR-N (2 MW active) — a phantom commitment that inflates all screening economics for small BESS.

**Why:** data_centre (1 MW), ev_charging (0.4 MW), and apartment (0.06 MW) were missing the block. hotel and warehouse had already been patched after their benchmarks were frozen; the three remaining archetypes were corrected in Pass #2.

**How to apply:**
- When adding a new archetype, always include the full 7-product reserveServices array.
- See warehouse or manufacturing archetype for the exact shape.
- Bump ARCHETYPE_ASSUMPTIONS_VERSION (in industrial-archetypes.ts) on every archetype default change.
- The frozen benchmark scripts (benchmark6-hotel-validation.ts etc.) hardcode ARCH_VER as a display label — they do NOT assert against the live constant. A version bump does not break frozen benchmarks.

**Current version:** `"2026.08-a8"` (in artifacts/procura-ess/src/lib/industrial-archetypes.ts)
