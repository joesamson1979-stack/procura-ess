# Procura ESS™ — English Master Glossary

**Status: Frozen v1.0 — English source of truth for all localisations.**

This glossary defines the canonical English terminology used across all customer-facing copy, UI labels, metadata, and structured data. All translations must preserve the intent and meaning of these terms. Do not introduce synonyms, abbreviations, or brand-deviant phrasing without updating this glossary first.

---

## Product & Brand

| Canonical term | Usage | Avoid |
|---|---|---|
| **Procura ESS™** | Brand name (always include ™ in display copy) | ProcuraESS, Procura, procura ess |
| **battery storage system** | Consumer-facing general term | energy storage system (for consumers) |
| **BESS** | Technical / C&I contexts only (Battery Energy Storage System) | ESS alone in technical contexts |
| **ESS** | Knowledge articles only, when covering the category broadly | BESS in consumer purchase contexts |
| **battery storage marketplace** | Platform description in metadata/footers | battery market, storage platform |
| **battery energy storage procurement platform** | Long-form platform description | energy marketplace |

---

## User Journeys & Roles

| Canonical term | Definition | Avoid |
|---|---|---|
| **verified installer** | An installation company that has passed individual credential review | vetted installer, approved contractor, certified installer |
| **individually verified** | Modifier emphasising per-application review (not batch/auto-approve) | individually vetted, pre-approved |
| **installation company** | A business that installs BESS systems | installer company, contractor |
| **homeowner** | A private residential customer | householder, home owner (two words) |
| **housing company** | Finnish taloyhtiö / co-operative apartment building | apartment building, strata, housing association |
| **commercial customer** | A business customer ≤ 1 MW | business customer, SME |
| **C&I customer** | Commercial and Industrial customer > 1 MW | industrial customer alone |

---

## Procurement Process

| Canonical term | Definition | Avoid |
|---|---|---|
| **sealed tender** | The procurement mechanism where installers submit bids that remain hidden from each other | open tender, competitive bid, closed tender |
| **sealed proposal** | An individual installer's submission to a sealed tender | quote (C&I context), bid, offer |
| **installation quote** | A residential-context price/scope document from an installer | proposal (residential context), quotation |
| **tender round** | The period during which installers submit sealed proposals | bidding period, quotation window |
| **invitation-only** | Projects are offered to pre-selected verified installers only | exclusive, by invitation |
| **project specification** | Customer's detailed project brief submitted to Procura ESS | RFQ, project brief, tender document |
| **quote request** | The customer's initial request to receive installation quotes (residential) | RFQ (in customer-facing copy), enquiry |
| **RFQ** | Internal/technical abbreviation for Request for Quotation — use "quote request" in UI | quotation request |

---

## Feasibility & Financial

| Canonical term | Definition | Avoid |
|---|---|---|
| **feasibility screening** | The C&I engine output — indicative investment case, not bankable figures | feasibility study, bankable analysis |
| **indicative** | Output qualifier: for screening only, not investment-grade | approximate, estimated (without qualifier) |
| **NPV** | Net Present Value — spell out on first use per article | net present value (lowercase in running text after first use) |
| **IRR** | Internal Rate of Return | internal rate of return (in running text) |
| **simple payback** | Years to recover invested capital from savings/revenue alone | payback period (acceptable but less precise) |
| **scenario bands** | Conservative / Base case / Upside outputs from a single model run | best/worst case, low/mid/high |
| **Conservative** | Lower-bound scenario label | Pessimistic, Worst case |
| **Base case** | Mid-point scenario label | Expected, Average |
| **Upside** | Upper-bound scenario label | Optimistic, Best case |

---

## Grid & Market Services

| Canonical term | Definition | Avoid |
|---|---|---|
| **FCR-D** | Frequency Containment Reserve for Disturbances (Fingrid term) | frequency reserve, primary reserve |
| **FCR-N** | Frequency Containment Reserve for Normal operation (Fingrid term) | normal frequency reserve |
| **mFRR** | Manual Frequency Restoration Reserve | manual reserve |
| **VPP** | Virtual Power Plant — acceptable abbreviation for consumer contexts | virtual network, smart grid aggregation |
| **peak shaving** | Reducing the peak demand drawn from the grid | demand reduction, load clipping |
| **demand charge** | Tariff component based on peak demand (kW) | capacity charge (may overlap with network tariff term) |
| **spot-price arbitrage** | Charging cheap, discharging expensive — price-shifting strategy | price arbitrage, energy arbitrage |
| **self-consumption** | Using solar or stored energy instead of purchasing grid electricity | own consumption, on-site consumption |
| **aggregator** | Third party that pools multiple assets for grid services | VPP operator, balancing provider |
| **Fingrid** | Finnish transmission system operator — always capitalised | fingrid, TSO (without spelling it out first) |

---

## Navigation & UI Labels

| Canonical label | Where used | Avoid |
|---|---|---|
| **Solutions** | Main nav — dropdown anchor | Products, Services |
| **How It Works** | Main nav | Process, About |
| **Learn** | Main nav — knowledge section | Resources, Blog |
| **Calculate** | Main nav — residential/commercial calculators | Estimate, Tools |
| **C&I Feasibility** | Main nav — industrial engine shortcut | Industrial, Screening |
| **For Installers** | Main nav | Installer Area |
| **Installer Login** | Nav — compact auth link | Sign in (too generic) |
| **My Quotes** | Customer portal nav link | My Projects, Dashboard |
| **Get a Quote** | Primary nav CTA (residential journey) | Request a Quote |
| **Get Installation Quotes** | Residential CTA — quote request form | Request Quotes |
| **Request a BESS Proposal** | C&I CTA — commercial/industrial journey | Get a Quote (C&I context) |
| **Run a Feasibility Screen** | C&I hero CTA | Try the Calculator, Screen Now |
| **Register as an Installer** | Installer acquisition CTA | Join, Sign Up, Apply Now |
| **Installer Portal Login** | Installer auth link (footer / section) | Installer Sign In |
| **OK** | Cookie notice dismiss | Accept, Close, Got it |

---

## Form & Account Labels

| Canonical label | Context | Avoid |
|---|---|---|
| **Quote request** | The residential form (URL: /quote-request) | RFQ form, enquiry form |
| **Project specification** | C&I submission form | RFQ, tender document |
| **Your reference number** | RFQ/application confirmation number displayed to user | Reference ID, Case number |
| **Installer Portal** | The authenticated installer dashboard | Installer Dashboard, Partner Portal |
| **My Quotes** | The authenticated customer dashboard | My Projects, My Requests |
| **Submit** | Form submission buttons | Send, Request, Go |
| **Save progress** | Draft save action | Save draft, Save |
| **Back** | Navigation to previous step | Previous, Go back |
| **Next** | Navigation to next step | Continue, Proceed |

---

## Style & Spelling Conventions

- **English variant**: British English (en-GB) for all customer copy.
  - Spellings: *optimisation*, *modelled*, *standardised*, *serialised*, *centre*, *licence* (noun), *practice* (noun)
  - Exception: technical acronyms (NPV, IRR, BESS) follow their established international forms.
- **Numbers**: Use SI formatting — comma as thousands separator (10,000 kWh), decimal point (0.16 €/kWh). In metadata (plain text) write out where space permits.
- **Currency**: Euro symbol prefix with space (€ 7,450), or postfix in technical tables (7,450 €). Consistency within a section.
- **Dates**: ISO 8601 (YYYY-MM-DD) in structured data; "14 August 2026" in body copy.
- **Em dash**: Use — (spaced em dash) for parenthetical clauses in body copy.
- **Ellipsis**: Use … (Unicode U+2026), not three periods `...`.
- **Capitalisation**: Title Case for H1/H2 headings; Sentence case for body subheadings and labels.
- **™ symbol**: Always present in "Procura ESS™" in display copy; omit in plain-text technical contexts (schema values, alt attributes).

---

## Localisation Readiness Notes

| Item | Status |
|---|---|
| All customer-facing nav/footer/homepage/meta strings routed through `useTranslation()` | ✅ Complete |
| Calculator UI strings (residential/commercial/industrial) | ⚠️ Hardcoded — defer to translation pass |
| Knowledge article body content | ⚠️ Hardcoded — defer to content translation pass |
| Legal page body content | ⚠️ Hardcoded — defer to translation pass |
| hreflang emitted for ACTIVE_LOCALES only | ✅ Complete |
| canonicalPath strips all 14 locale prefixes | ✅ Complete |
| Routing configured for all 14 locales | ✅ Complete (stubs for 9 pending locales) |
| Translation stub files present for all 14 locales | ✅ Complete |
| sitemap/hreflang scoped to ACTIVE_LOCALES only | ✅ Complete |
| JSON-LD schema consistent and cleanup on SPA navigation | ✅ Complete |
| Date/number/currency helpers locale-aware | ⚠️ Hardcoded — add Intl.NumberFormat/DateTimeFormat in translation pass |
| Direction (RTL) support | ℹ️ Not needed for current 14 locales |

---

*Last updated: 2026-08-14 · English Master v1.0*
