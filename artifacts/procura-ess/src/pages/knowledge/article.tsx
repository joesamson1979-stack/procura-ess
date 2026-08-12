import { useEffect, ReactNode } from "react";
import { Link, useParams } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock, Calendar, ExternalLink } from "lucide-react";
import { MARKET_DATA } from "@/lib/calculator-data";

// ─── Article data ─────────────────────────────────────────────────────────────

interface ArticleMeta {
  title: string;
  description: string;
  category: string;
  readingMinutes: number;
  updatedAt: string;
  related: string[];
  content: () => ReactNode;
}

const D = MARKET_DATA;

const ARTICLES: Record<string, ArticleMeta> = {
  "vpp-demand-response": {
    title: "VPP, Demand Response & Fingrid Grid Services",
    description: "How Virtual Power Plants work, what Fingrid's FCR-D and FCR-N reserve markets pay, and what your battery could realistically earn in Finland.",
    category: "Revenue & Grid",
    readingMinutes: 8,
    updatedAt: "January 2025",
    related: ["battery-sizing-guide", "payback-roi-explained", "spot-price-arbitrage"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">Your battery can do more than just store electricity for later — it can earn money by helping to balance the national grid. In Finland, this happens through Fingrid's reserve markets and Virtual Power Plant (VPP) aggregator programmes.</p>

        <h2>How the Finnish grid works</h2>
        <p>Fingrid operates the Finnish transmission grid as part of the Nordic synchronous electricity area (along with Sweden, Norway, and Denmark). The grid must maintain a stable frequency of exactly 50 Hz. When frequency drops — because generation falls short of demand — reserves are activated automatically or manually to restore balance.</p>
        <p>Battery storage systems are uniquely suited for this: they can respond in milliseconds, far faster than any thermal generator. That speed commands a premium in Fingrid's reserve markets.</p>

        <h2>Fingrid's reserve markets</h2>
        <div className="bg-muted/40 rounded-xl p-5 my-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { name: "FCR-N", full: "Frequency Containment Reserve – Normal", desc: "Symmetric reserve activating continuously as frequency deviates ±0.1 Hz from 50 Hz. Procured in 4-hour blocks. Well-suited to batteries.", revenue: "~€1,600/MW/year (2024 est.)" },
              { name: "FCR-D", full: "Frequency Containment Reserve – Disturbance", desc: "Activates within 30 seconds of a major frequency disturbance (e.g. a power plant trip). Largest reserve product in Finland. Highest historic revenues.", revenue: "~€8,200/MW/year (2024 est.)" },
              { name: "aFRR", full: "Automatic Frequency Restoration Reserve", desc: "Restores frequency to 50 Hz automatically after a disturbance. Requires ±5 MW minimum bid — typically only viable for commercial/utility storage.", revenue: "~€4,500/MW/year (2024 est.)" },
              { name: "FFR", full: "Fast Frequency Reserve", desc: "Ultra-fast reserve (0.3–1.3 Hz droop in 250 ms). Specifically designed for battery storage. Relatively new and still developing.", revenue: "Variable — contact aggregator" },
            ].map(r => (
              <div key={r.name} className="bg-background border border-border rounded-lg p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="font-bold text-primary text-sm">{r.name}</span>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{r.revenue}</span>
                </div>
                <p className="text-xs font-medium text-foreground mb-1">{r.full}</p>
                <p className="text-xs text-muted-foreground">{r.desc}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">* Revenue estimates based on Fingrid open data averages (2024, provisional). Source: <a href="https://www.fingrid.fi/en/electricity-market/reserves-and-balancing/" target="_blank" rel="noopener noreferrer" className="underline">Fingrid reserve market publications</a>. Past revenues do not guarantee future results.</p>
        </div>

        <h2>Recent FCR-D revenue history</h2>
        <p>FCR-D prices surged during the 2021–2023 energy crisis as electricity price volatility increased and fewer generation assets were available to provide fast reserves. Prices have since normalised as more battery storage and flexible demand have entered the market:</p>
        <div className="grid grid-cols-3 gap-3 my-4">
          {[
            { year: "2022", eur: "~€38,000", note: "Energy crisis peak" },
            { year: "2023", eur: "~€14,800", note: "Normalising" },
            { year: "2024", eur: "~€8,200", note: "Provisional (est.)" },
          ].map(r => (
            <div key={r.year} className="bg-muted/50 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-foreground">{r.eur}</div>
              <div className="text-xs font-medium text-muted-foreground">/MW/year · {r.year}</div>
              <div className="text-xs text-muted-foreground mt-1">{r.note}</div>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground italic">Source: Fingrid Open Data (avoin.fingrid.fi), CC-BY 4.0. Figures are annual averages of published reserve procurement prices.</p>

        <h2>What this means for residential batteries</h2>
        <p>Residential batteries — typically 5–20 kWh with 3–10 kW inverters — are too small to bid directly into Fingrid's reserve markets. The minimum bid size is 1 MW. However, aggregators pool many residential batteries together and bid their combined capacity as a single resource.</p>
        <p>In practice, a 10 kWh residential battery with a 5 kW inverter participating through an aggregator programme (such as those offered by Tibber, Sympower, Fortum, or similar) could expect:</p>
        <div className="grid grid-cols-3 gap-3 my-4">
          {[
            { label: "Conservative", eur: `€${D.vpp.residential_10kWh_low_EUR_year}/yr`, desc: "Low market prices, limited availability window" },
            { label: "Base case", eur: `€${D.vpp.residential_10kWh_base_EUR_year}/yr`, desc: "Average market conditions, good availability" },
            { label: "Higher return", eur: `€${D.vpp.residential_10kWh_high_EUR_year}/yr`, desc: "High volatility periods, full participation" },
          ].map(s => (
            <div key={s.label} className="bg-muted/50 rounded-lg p-3 text-center">
              <div className="text-sm font-medium text-muted-foreground mb-1">{s.label}</div>
              <div className="text-xl font-bold text-primary">{s.eur}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.desc}</div>
            </div>
          ))}
        </div>
        <p>Note that aggregators typically retain {D.vpp.aggregatorSharePct}% of reserve market revenue as their fee. The figures above represent your estimated net share.</p>

        <h2>How participation works in practice</h2>
        <ol>
          <li><strong>Install a compatible battery</strong> — most modern hybrid inverter systems (Huawei, SMA, Fronius, SolarEdge, etc.) can participate via software integration.</li>
          <li><strong>Sign up with an aggregator</strong> — they handle the market bidding and grid compliance on your behalf.</li>
          <li><strong>Your battery shares availability windows</strong> — typically overnight and early morning when household demand is low.</li>
          <li><strong>Revenue arrives monthly</strong> — usually credited to your electricity account or paid directly.</li>
        </ol>

        <h2>The grid efficiency caveat</h2>
        <p>The grid operator and aggregators have noted that as more battery storage connects to the Finnish grid, the reserve markets will become more competitive and prices may continue to fall. This is a natural market dynamic — more supply of a service reduces its price. Calculating VPP revenue using 2021–2022 peak figures for a system installed today would significantly overstate realistic returns.</p>

        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-5 my-6">
          <h3 className="font-semibold text-amber-900 dark:text-amber-200 mt-0">Important Disclaimer</h3>
          <p className="text-sm text-amber-800 dark:text-amber-300 mb-0">{D.meta.disclaimer} VPP revenue is not guaranteed and will vary with market conditions. As grid flexibility participation increases, future reserve market revenues may be lower than historical averages.</p>
        </div>

        <h2>Further reading</h2>
        <ul>
          <li><a href="https://www.fingrid.fi/en/electricity-market/reserves-and-balancing/" target="_blank" rel="noopener noreferrer" className="text-primary">Fingrid — Reserves and Balancing <ExternalLink className="w-3 h-3 inline ml-1" /></a></li>
          <li><a href="https://avoin.fingrid.fi/" target="_blank" rel="noopener noreferrer" className="text-primary">Fingrid Open Data Portal (avoin.fingrid.fi) <ExternalLink className="w-3 h-3 inline ml-1" /></a></li>
        </ul>
      </div>
    ),
  },

  "battery-sizing-guide": {
    title: "How to Size Your Battery Storage System",
    description: "From daily energy needs to peak-demand shaving — a practical guide to choosing the right kWh and kW rating for your home or business.",
    category: "Buying Guide",
    readingMinutes: 7,
    updatedAt: "January 2025",
    related: ["vpp-demand-response", "solar-battery-combo", "battery-quality-tier-1"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">Battery sizing involves two separate numbers: <strong>kWh</strong> (how much energy it stores) and <strong>kW</strong> (how fast it can charge or discharge). Getting both right is essential for a system that meets your goals.</p>

        <h2>kWh vs kW: understanding the difference</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-5">
            <h3 className="text-blue-800 dark:text-blue-200 mt-0">kWh — Capacity (the tank)</h3>
            <p className="text-sm text-blue-700 dark:text-blue-300">How much energy the battery can store. Determines how long you can run loads from the battery — or how much cheap off-peak electricity you can shift to peak times.</p>
            <p className="text-sm text-blue-700 dark:text-blue-300 mb-0"><strong>Example:</strong> 10 kWh can power a 1 kW load for 10 hours.</p>
          </div>
          <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-xl p-5">
            <h3 className="text-green-800 dark:text-green-200 mt-0">kW — Power (the tap)</h3>
            <p className="text-sm text-green-700 dark:text-green-300">How fast the battery can deliver or absorb electricity. Determines whether it can supply large instantaneous loads like heat pumps, ovens, or EV chargers.</p>
            <p className="text-sm text-green-700 dark:text-green-300 mb-0"><strong>Example:</strong> A 5 kW inverter cannot simultaneously run a 7 kW EV charger and a 2 kW oven.</p>
          </div>
        </div>

        <h2>Residential sizing guide</h2>
        <div className="overflow-x-auto my-6">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-left p-3 border border-border rounded-tl-lg">Property size</th>
                <th className="text-left p-3 border border-border">Annual use</th>
                <th className="text-left p-3 border border-border">Recommended kWh</th>
                <th className="text-left p-3 border border-border rounded-tr-lg">Recommended kW</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["1–2 bedroom flat / small home", "3,000–5,000 kWh", "5–10 kWh", "3–5 kW"],
                ["2–3 bedroom home", "5,000–10,000 kWh", "10–15 kWh", "5 kW"],
                ["3–4 bedroom home, heat pump", "10,000–15,000 kWh", "15–20 kWh", "5–10 kW"],
                ["Large home, EV + heat pump", "15,000–20,000+ kWh", "20–30 kWh", "10 kW+"],
              ].map(([size, usage, kwh, kw], i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                  <td className="p-3 border border-border font-medium">{size}</td>
                  <td className="p-3 border border-border text-muted-foreground">{usage}</td>
                  <td className="p-3 border border-border">{kwh}</td>
                  <td className="p-3 border border-border">{kw}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>Usable capacity vs nominal capacity</h2>
        <p>Manufacturers quote <em>nominal</em> capacity, but batteries should not be fully cycled 0–100% every day — doing so dramatically shortens their lifespan. The <strong>usable depth of discharge (DoD)</strong> is typically 80–95% for modern lithium iron phosphate (LFP) batteries.</p>
        <p>For example: a battery with 10 kWh nominal capacity at 90% DoD delivers approximately <strong>9 kWh usable</strong> per cycle.</p>

        <h2>Future-proofing: size for tomorrow, not just today</h2>
        <ul>
          <li>If you plan to buy an EV in the next 3–5 years, factor in overnight charging load.</li>
          <li>Heat pump adoption increases winter consumption — especially relevant in Finnish winters.</li>
          <li>Modular battery systems (such as LFP stacks) allow capacity to be added later, though at a higher per-kWh cost than buying larger upfront.</li>
          <li>Grid export limitations — some Finnish DNOs cap export — may make larger batteries more valuable for self-consumption.</li>
        </ul>

        <h2>Commercial sizing: adding demand management</h2>
        <p>For commercial sites, sizing also considers <strong>peak demand reduction</strong>. Finnish distribution network operators (DSOs) charge a demand fee based on your peak kW draw, typically on a monthly 15-minute peak basis. A battery sized to shave peak demand can deliver significant demand-charge savings in addition to energy arbitrage.</p>
        <p>The general rule: the battery kW rating should equal or exceed the peak demand you want to reduce. The kWh capacity should cover the duration of peak demand periods (typically 1–4 hours for commercial sites).</p>

        <div className="bg-muted/40 rounded-xl p-5 my-6">
          <h3 className="mt-0">Commercial sizing example</h3>
          <p className="mb-2 text-sm">A food production facility with 500 kW peak demand wants to reduce its peak by 20%:</p>
          <ul className="text-sm mb-0">
            <li>Target peak reduction: 100 kW</li>
            <li>Peak duration: 3 hours (morning production ramp)</li>
            <li>Battery sizing: <strong>100 kW / 300 kWh minimum</strong></li>
            <li>Annual demand-charge saving at €{D.commercial.demandCharge_EUR_kW_month}/kW/month: approximately €{(100 * D.commercial.demandCharge_EUR_kW_month * 12).toLocaleString()}/year</li>
          </ul>
        </div>
      </div>
    ),
  },

  "battery-quality-tier-1": {
    title: "Understanding Battery Quality & 'Tier 1' Ratings",
    description: "What Tier 1 actually means, how BloombergNEF rates manufacturers, and why quality goes beyond the rating system.",
    category: "Buying Guide",
    readingMinutes: 6,
    updatedAt: "January 2025",
    related: ["battery-brands-comparison", "eu-standards-safety", "battery-sizing-guide"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">Sales pitches for battery storage systems often include the phrase "Tier 1" as if it were a quality guarantee. It isn't — and understanding what it actually means helps you ask better questions.</p>

        <h2>What "Tier 1" actually measures</h2>
        <p>The Tier 1 classification comes from <strong>BloombergNEF's annual solar and energy storage module supply rankings</strong>. A manufacturer reaches Tier 1 status by demonstrating:</p>
        <ul>
          <li><strong>Financial stability</strong> — sufficient balance sheet to be considered bankable by project finance lenders</li>
          <li><strong>Production volume</strong> — having supplied a minimum number of projects above a defined size threshold</li>
          <li><strong>Market presence</strong> — a track record of supplying utility-scale projects in multiple markets</li>
        </ul>
        <p className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4 text-amber-800 dark:text-amber-300 text-sm"><strong>Important:</strong> Tier 1 is a <em>financial and volume</em> rating — not a quality rating. A Tier 1 manufacturer is considered creditworthy and large enough to be a reliable long-term supplier. It says nothing directly about cell chemistry, cycle life, warranty terms, or product reliability.</p>

        <h2>Why it still matters</h2>
        <p>Even though Tier 1 isn't a quality certification, it does provide meaningful assurance:</p>
        <ul>
          <li>The manufacturer is likely to exist in 10 years when you need to claim a warranty</li>
          <li>They have the production scale to maintain competitive pricing for spare parts and replacements</li>
          <li>They are subject to more scrutiny from institutional investors and are less likely to misrepresent specifications</li>
        </ul>

        <h2>What actually determines battery quality</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
          {[
            { label: "Cell chemistry", text: "LFP (LiFePO₄) vs NMC vs others. LFP has lower energy density but excellent cycle life and inherent thermal stability. NMC is denser but requires more careful thermal management." },
            { label: "Cycle life", text: "How many full charge/discharge cycles before capacity falls to 80% of nominal (typically 3,000–6,000 cycles for quality LFP). Expressed as 'cycles at x% DoD'." },
            { label: "Warranty terms", text: "Read carefully: some warranties cover years (e.g. 10 years), others cover cycles, and others cover throughput (MWh). Check what capacity degradation is covered." },
            { label: "BMS quality", text: "The Battery Management System controls charging, discharging, thermal management, and cell balancing. A poor BMS can destroy a high-quality cell stack." },
            { label: "Thermal management", text: "Passive (air-cooled) vs active (liquid-cooled). In cold Finnish winters, battery performance can degrade significantly without proper thermal conditioning." },
            { label: "Certifications", text: "IEC 62619, UN 38.3, CE marking, and optionally TÜV or UL certification. These verify independent safety testing — not just the manufacturer's own claims." },
          ].map(item => (
            <div key={item.label} className="bg-muted/30 rounded-lg p-4">
              <h4 className="font-semibold mt-0 mb-1 text-sm">{item.label}</h4>
              <p className="text-sm text-muted-foreground mb-0">{item.text}</p>
            </div>
          ))}
        </div>

        <h2>Questions to ask your installer</h2>
        <ol>
          <li>What is the cell chemistry (LFP or NMC)?</li>
          <li>What is the warranted cycle life, and at what depth of discharge?</li>
          <li>Does the warranty cover capacity degradation, and to what threshold?</li>
          <li>Who handles warranty claims in Finland — the manufacturer, importer, or installer?</li>
          <li>Is the system certified to IEC 62619 and CE marked?</li>
          <li>Does the battery management system support remote monitoring?</li>
          <li>What is the thermal management approach for cold Finnish winters?</li>
        </ol>
      </div>
    ),
  },

  "battery-brands-comparison": {
    title: "ESS Battery Brands: Established vs. Emerging",
    description: "A manufacturer-neutral look at the brands available in Finland — technology types, warranty structures, and what questions to ask.",
    category: "Buying Guide",
    readingMinutes: 6,
    updatedAt: "January 2025",
    related: ["battery-quality-tier-1", "eu-standards-safety"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <div className="bg-primary/10 border border-primary/20 rounded-xl p-5 mb-8">
          <p className="text-sm font-medium text-primary mb-1">Manufacturer-neutral guidance</p>
          <p className="text-sm text-muted-foreground mb-0">Procura ESS™ does not endorse or recommend any specific battery brand. This article provides factual, publicly available information to help you evaluate options. Installers on our platform supply from multiple manufacturers and can recommend products suited to your specific requirements and budget.</p>
        </div>

        <h2>Technology categories</h2>
        <p>Before comparing brands, understand that the battery storage market divides broadly into two installation approaches:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
          <div className="border border-border rounded-xl p-5">
            <h3 className="mt-0">All-in-one / AC-coupled</h3>
            <p className="text-sm text-muted-foreground">Battery, inverter, and BMS in a single unit. Simpler to install, often lower installation cost. Works standalone or alongside existing solar. Examples: Tesla Powerwall, Sonnen eco, BYD HVM + compatible inverter.</p>
          </div>
          <div className="border border-border rounded-xl p-5">
            <h3 className="mt-0">DC-coupled hybrid systems</h3>
            <p className="text-sm text-muted-foreground">Battery DC connects directly to a hybrid inverter that handles both solar and battery. More efficient (avoids AC–DC conversion). Requires a compatible hybrid inverter. Examples: Huawei LUNA 2000, SMA SBS, Fronius BYD.</p>
          </div>
        </div>

        <h2>Brand categories in the Finnish market</h2>

        <h3>Established global manufacturers</h3>
        <p>These companies have been manufacturing battery storage products for many years and have significant installed bases globally. Their warranties are generally well-backed, spare parts are available, and they have established Finnish or Nordic distribution.</p>
        <p>Typical characteristics: higher price point, longer warranty periods (10 years+), established service networks, comprehensive BMS and monitoring software.</p>

        <h3>Chinese manufacturers (exported globally)</h3>
        <p>Several large Chinese battery manufacturers — some among the world's largest cell producers — sell products in Finland either directly branded or via OEM relationships with European inverter brands. They often offer competitive pricing with comparable cell quality to established brands.</p>
        <p>Key considerations: warranty service logistics, European support availability, and whether the Finnish distributor will be present for the full warranty period.</p>

        <h3>Emerging / newer entrants</h3>
        <p>Newer brands entering the market may offer attractive pricing and innovative features. Evaluate carefully: how long have they been operating, what is their financial backing, and who handles Finnish warranty claims?</p>

        <h2>What to compare — a structured framework</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse my-6">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-left p-3 border border-border">Factor</th>
                <th className="text-left p-3 border border-border">Why it matters</th>
                <th className="text-left p-3 border border-border">Ask for...</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Cell chemistry", "LFP = safer, longer cycle life. NMC = denser, more energy per kg.", "Datasheet confirming cell type"],
                ["Warranted cycle life", "More cycles = longer economic life", "Cycles at stated DoD (e.g. 6,000 @ 80% DoD)"],
                ["Capacity warranty", "Guarantee minimum usable capacity at year 10", "End-of-warranty capacity (e.g. ≥70% at year 10)"],
                ["Round-trip efficiency", "Higher = less energy wasted per cycle", "AC–AC efficiency (not DC–DC)"],
                ["Cold weather rating", "Finland routinely sees −20°C or below", "Minimum operating temperature"],
                ["Finnish warranty support", "Who handles claims locally", "Named Finnish distributor or direct manufacturer support"],
                ["Safety certifications", "Independent verification of safety", "IEC 62619 certificate, CE declaration"],
              ].map(([f, w, a], i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                  <td className="p-3 border border-border font-medium">{f}</td>
                  <td className="p-3 border border-border text-muted-foreground">{w}</td>
                  <td className="p-3 border border-border">{a}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>When comparing quotes from multiple installers through Procura ESS™, you'll receive specifications in a standardised format so you can compare like-for-like — regardless of brand.</p>
      </div>
    ),
  },

  "eu-standards-safety": {
    title: "EU Standards & Safety for Battery Storage",
    description: "IEC 62619, CE marking, the Low Voltage Directive, and what installation compliance means in the Finnish regulatory environment.",
    category: "Safety & Standards",
    readingMinutes: 5,
    updatedAt: "January 2025",
    related: ["battery-quality-tier-1", "choosing-installer"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">Battery energy storage systems installed in Finnish homes and businesses must comply with EU regulations and Finnish electrical safety requirements. Here's what the key certifications mean and why they matter.</p>

        <h2>Core product standards</h2>
        <div className="space-y-4 my-6">
          {[
            { std: "IEC 62619:2022", title: "Safety requirements for secondary lithium cells and batteries for use in industrial applications", detail: "The primary safety standard for stationary battery storage. Covers electrical, mechanical, environmental, and abuse testing. Look for this on the product specification sheet." },
            { std: "UN 38.3", title: "Transport of Dangerous Goods — battery safety", detail: "Required for international transport. All properly imported battery systems should be certified to this standard. Verifies the battery can withstand vibration, shock, and temperature extremes during shipping." },
            { std: "IEC 61960", title: "Performance standard for secondary lithium cells", detail: "Specifies how capacity, cycle life, and efficiency are measured — ensuring the specifications on the datasheet mean the same thing regardless of manufacturer." },
            { std: "IEC 62933", title: "Electrical energy storage systems — grid integration", detail: "Covers the interface between the battery system and the grid, including grid-forming capability, safety disconnects, and anti-islanding protection." },
          ].map(s => (
            <div key={s.std} className="border border-border rounded-xl p-5">
              <div className="flex items-start gap-3">
                <span className="bg-primary/10 text-primary font-mono text-xs px-2 py-1 rounded flex-shrink-0 mt-0.5">{s.std}</span>
                <div>
                  <p className="font-semibold text-sm mb-1">{s.title}</p>
                  <p className="text-sm text-muted-foreground mb-0">{s.detail}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <h2>CE marking and EU directives</h2>
        <p>Battery storage systems sold in Finland must carry a CE mark, which declares the product meets applicable EU directives including:</p>
        <ul>
          <li><strong>Low Voltage Directive (2014/35/EU)</strong> — electrical safety for equipment operating between 50–1,000 V AC or 75–1,500 V DC</li>
          <li><strong>EMC Directive (2014/30/EU)</strong> — electromagnetic compatibility</li>
          <li><strong>RoHS Directive (2011/65/EU)</strong> — restriction of hazardous substances</li>
          <li><strong>Battery Regulation (EU) 2023/1542</strong> — new EU regulation replacing the battery directive, progressively phasing in requirements including carbon footprint declarations and digital battery passports</li>
        </ul>

        <h2>Finnish installation requirements</h2>
        <p>In addition to product certification, the <em>installation</em> itself must comply with Finnish electrical safety legislation:</p>
        <ul>
          <li>All electrical installation work must be performed by a <strong>licensed electrical contractor (sähköurakoitsija)</strong> registered with Tukes</li>
          <li>The responsible person must hold an appropriate <strong>electrical work qualification (sähkötöiden johtaja)</strong></li>
          <li>Completed installations must be <strong>inspected and certified</strong> — either self-certified by the contractor or inspected by an authorised inspection body for larger systems</li>
          <li>Grid-connected systems must meet the <strong>Finnish Distribution Network Code</strong> and the inverter must be approved for Finnish grid connection</li>
        </ul>

        <h2>Why this matters when choosing an installer</h2>
        <p>Always verify that your installer is registered with Tukes. You can search the Tukes register at <a href="https://www.tukes.fi" target="_blank" rel="noopener noreferrer" className="text-primary">tukes.fi</a>. Unregistered electrical contractors operate illegally, and work they perform may not be covered by your home insurance.</p>
        <p>All installers on the Procura ESS™ network have their Tukes registration and Sähköurakoitsijalupa verified as part of our onboarding process.</p>
      </div>
    ),
  },

  "ess-glossary": {
    title: "Complete ESS Glossary",
    description: "Plain-English definitions for every term you'll encounter: DoD, C-rate, BMS, SoC, inverter types, VPP, FCR, aFRR, and more.",
    category: "Reference",
    readingMinutes: 10,
    updatedAt: "January 2025",
    related: ["battery-sizing-guide", "vpp-demand-response"],
    content: () => {
      const terms = [
        { term: "AC Coupling", def: "Connecting a battery to a solar or grid system through an AC inverter. Flexible — works with existing solar inverters — but slightly less efficient than DC coupling due to extra AC–DC conversion." },
        { term: "aFRR", def: "Automatic Frequency Restoration Reserve. A Fingrid reserve market product that automatically restores grid frequency after a disturbance. Typically requires ±5 MW minimum bid size — mostly accessible to commercial/utility storage via aggregators." },
        { term: "BMS (Battery Management System)", def: "The electronics and software that monitor and control the battery: cell voltages, temperatures, state of charge, charge/discharge limits, and communications to the inverter." },
        { term: "C-rate", def: "A measure of charge/discharge speed relative to capacity. 1C means the battery fully charges or discharges in 1 hour. 0.5C means 2 hours. Higher C-rates stress the battery more. Most residential batteries operate at 0.5C–1C." },
        { term: "Capacity (kWh)", def: "The total amount of energy a battery can store. Nominal capacity is the manufacturer's headline figure. Usable capacity accounts for depth-of-discharge limits." },
        { term: "Cycle life", def: "The number of full charge/discharge cycles a battery can complete before capacity falls to a specified level (typically 80% of nominal). Quality LFP batteries: 3,000–6,000+ cycles." },
        { term: "DC Coupling", def: "Connecting a battery's DC terminals directly to a hybrid inverter, which handles both the solar DC input and the battery. More efficient than AC coupling but requires a compatible hybrid inverter." },
        { term: "Demand charge", def: "A component of commercial electricity tariffs based on peak power demand (kW) in a billing period, typically measured as the highest 15-minute average. Batteries reduce this by shaving demand peaks." },
        { term: "DoD (Depth of Discharge)", def: "The percentage of a battery's capacity used in a cycle. 100% DoD means fully draining the battery — harsh on cycle life. Most manufacturers recommend 80–95% DoD for daily cycling." },
        { term: "DSO (Distribution System Operator)", def: "The company that operates the local electricity distribution network (Finnish: jakeluverkkoyhtiö). Examples in Finland: Caruna, Elenia, Helen Electricity Network, PKS." },
        { term: "FCR-D", def: "Frequency Containment Reserve – Disturbance. A Fingrid reserve market product that activates within 30 seconds of a major grid frequency disturbance. Historically the highest-paying reserve market for batteries." },
        { term: "FCR-N", def: "Frequency Containment Reserve – Normal. A symmetric reserve that continuously responds to small frequency deviations around 50 Hz. More accessible to smaller batteries due to symmetric activation." },
        { term: "FFR (Fast Frequency Reserve)", def: "A Fingrid reserve product activating within 250 milliseconds of a large frequency disturbance. Specifically designed to leverage the fast response capability of battery storage." },
        { term: "Grid-forming / Grid-following", def: "Grid-following inverters synchronise to the existing grid frequency. Grid-forming inverters can establish the grid voltage and frequency themselves — important for islanding/backup applications." },
        { term: "Hybrid inverter", def: "A single inverter unit that handles both solar PV DC input and battery DC, outputting AC to the home and grid. More integrated and efficient than separate inverters for each source." },
        { term: "Islanding", def: "Operating the battery and local loads independently from the public grid — useful during grid outages. Anti-islanding protection prevents accidental islanding when the grid is live." },
        { term: "kVA vs kW", def: "kW is real (active) power. kVA is apparent power. For resistive loads they're equal. For motor loads, kVA may exceed kW. Inverter ratings are often in kVA — check the power factor." },
        { term: "LFP (LiFePO₄)", def: "Lithium Iron Phosphate — the dominant cell chemistry for stationary storage. Advantages: excellent cycle life (3,000–6,000+), high thermal stability (safer), good cold-weather performance. Disadvantage: lower energy density than NMC." },
        { term: "mFRR", def: "Manual Frequency Restoration Reserve. Manually activated balancing reserve, typically within 15 minutes. Batteries can participate but the long activation time reduces the advantage of fast response." },
        { term: "NMC", def: "Nickel Manganese Cobalt — a lithium cell chemistry with higher energy density than LFP. Used in EVs and some residential batteries. Requires more careful thermal management." },
        { term: "Nominal capacity", def: "The manufacturer's stated total capacity in kWh. Actual usable capacity is lower due to DoD limits and efficiency losses. Always compare usable capacity, not nominal." },
        { term: "Power (kW)", def: "The rate of energy flow. A battery's power rating (kW) determines how fast it can charge or discharge — and therefore which loads it can serve simultaneously." },
        { term: "Round-trip efficiency", def: "The percentage of energy put into the battery that you get back out. A 92% efficient battery wastes 8% as heat. Measured AC–AC (most meaningful) or DC–DC." },
        { term: "SoC (State of Charge)", def: "The battery's current charge level, expressed as a percentage of usable capacity. Displayed in most monitoring apps." },
        { term: "Spot contract (pörssisähkö)", def: "An electricity tariff where you pay the Nord Pool hourly spot price plus a distribution fee and taxes. Price varies hourly — batteries earn from this by charging at cheap hours and discharging at expensive hours." },
        { term: "Throughput warranty", def: "A warranty expressed in total MWh cycled rather than years. E.g., '40 MWh throughput' means the battery is warranted for 40,000 kWh of total energy flow — which translates to roughly 4,000 cycles at 10 kWh per cycle." },
        { term: "Tukes", def: "Finnish Safety and Chemicals Agency (Turvallisuus- ja kemikaalivirasto). Maintains the register of licensed electrical contractors. All ESS installation work in Finland requires a Tukes-registered contractor." },
        { term: "Usable capacity", def: "The actual kWh available for use in daily cycling, after applying the DoD limit. Usable = Nominal × DoD%. E.g., 10 kWh nominal at 90% DoD = 9 kWh usable." },
        { term: "VPP (Virtual Power Plant)", def: "An aggregation of distributed energy assets (batteries, EVs, smart appliances) coordinated by software to provide grid services collectively — without any single asset being large enough to participate alone." },
      ];
      return (
        <div className="prose prose-slate max-w-none">
          <p className="lead text-lg text-muted-foreground">{terms.length} terms — from cell chemistry to grid markets — explained in plain English.</p>
          <div className="space-y-2 not-prose">
            {terms.map(({ term, def }) => (
              <div key={term} className="border border-border rounded-lg p-4">
                <span className="font-semibold text-foreground text-sm">{term}</span>
                <p className="text-sm text-muted-foreground mt-1 mb-0">{def}</p>
              </div>
            ))}
          </div>
        </div>
      );
    },
  },

  "nordic-market-statistics": {
    title: "Nordic & Global ESS Market Statistics",
    description: "How Finland, Sweden, and Australia compare on battery adoption — market size, growth rates, and what it means for prices and installer availability.",
    category: "Market Data",
    readingMinutes: 5,
    updatedAt: "January 2025",
    related: ["vpp-demand-response", "payback-roi-explained"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">The global battery storage market is growing faster than almost any other energy technology. Understanding where Finland sits in this context helps predict future pricing, installer availability, and grid revenue opportunities.</p>

        <h2>Global context (2023–2024)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 my-6">
          {[
            { label: "Global new storage (2023)", value: "42 GWh", sub: "Utility + residential" },
            { label: "Annual growth rate", value: "~80%", sub: "2022 → 2023 (BNEF)" },
            { label: "Battery price decline", value: "−90%", sub: "Li-ion, 2013–2024" },
            { label: "Projected 2030 market", value: "600+ GWh", sub: "Annual installations" },
          ].map(s => (
            <div key={s.label} className="bg-muted/50 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-primary">{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
              <div className="text-xs text-muted-foreground">{s.sub}</div>
            </div>
          ))}
        </div>

        <h2>Australia: the world benchmark</h2>
        <p>Australia has the world's highest per-capita rate of residential battery storage installation — driven by high retail electricity prices, excellent solar resource, mature installer networks, and early government incentive schemes (particularly the South Australian Home Battery Scheme and the Victorian Battery Loan scheme).</p>
        <div className="bg-muted/40 rounded-xl p-5 my-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-2xl font-bold text-primary">3.5%</div>
              <div className="text-sm text-muted-foreground">of Australian homes with solar also have a battery (2024 est.)</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-primary">~250,000</div>
              <div className="text-sm text-muted-foreground">residential battery systems installed as of 2024</div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3 mb-0">Sources: ARENA, Clean Energy Council, SunWiz. Australia's Virtual Power Plant programmes (AGL Virtual Peaker, Origin Loop, Tesla Energy Plan) are among the world's most developed.</p>
        </div>
        <p>The Australian market is approximately 5–8 years ahead of Finland in residential battery adoption, making it a useful leading indicator for what the Finnish market may look like in the late 2020s and 2030s.</p>

        <h2>Nordic comparison</h2>
        <div className="overflow-x-auto my-6">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-left p-3 border border-border">Country</th>
                <th className="text-left p-3 border border-border">Residential storage</th>
                <th className="text-left p-3 border border-border">Key driver</th>
                <th className="text-left p-3 border border-border">Outlook</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Sweden", "Fast-growing; ROT (tax deduction) applies to battery storage from 2025", "Tax incentives + high retail electricity prices", "Strong — installer capacity growing rapidly"],
                ["Finland", "Early growth phase; reserve market revenue strong driver", "Fingrid FCR markets + spot price volatility", "Accelerating — reserve market premium attractive"],
                ["Norway", "Slower uptake due to low spot prices (large hydropower share)", "Mainly backup power interest", "Moderate — low average spot prices limit arbitrage value"],
                ["Denmark", "Growing, driven by high solar + spot volatility", "Solar + offshore wind integration", "Strong — advanced flexibility market"],
              ].map(([c, s, d, o], i) => (
                <tr key={i} className={i % 2 === 0 ? "bg-background" : "bg-muted/20"}>
                  <td className="p-3 border border-border font-medium">{c}</td>
                  <td className="p-3 border border-border text-muted-foreground">{s}</td>
                  <td className="p-3 border border-border">{d}</td>
                  <td className="p-3 border border-border">{o}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>Battery price trajectory and what it means</h2>
        <p>Li-ion battery pack prices fell approximately 90% between 2013 and 2024. Bloomberg NEF's 2024 annual battery price survey reported an average utility-scale pack price of approximately US$115/kWh — down from over US$1,200/kWh in 2013.</p>
        <p>For consumers, this means that waiting for prices to fall further has historically not been the optimal strategy: the savings generated in the years of waiting typically exceed the cost reduction. However, if you have specific needs that are better served by a technology not yet available (e.g., very high-cycle LFP at lower cost), it may make sense to review the market in 12–18 months.</p>
        <p className="text-sm text-muted-foreground italic">Statistics sourced from: BNEF Energy Storage Market Outlook 2024, IEA Electricity Market Report 2024, Clean Energy Council (Australia), Fingrid Annual Report 2023.</p>
      </div>
    ),
  },

  "payback-roi-explained": {
    title: "ESS Payback Period & ROI Explained",
    description: "How to read a payback calculation, what assumptions matter most, and why scenario ranges beat single-number promises.",
    category: "Finance",
    readingMinutes: 5,
    updatedAt: "January 2025",
    related: ["vpp-demand-response", "spot-price-arbitrage", "battery-sizing-guide"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">A payback calculator is only as good as its assumptions. Learn which numbers matter most — and why a range of scenarios is always more honest than a single promised return.</p>

        <h2>The basic payback formula</h2>
        <div className="bg-muted/40 rounded-xl p-5 my-6 font-mono text-sm">
          <p className="mb-2">Payback years = Total installed cost ÷ Annual net benefit</p>
          <p className="mb-2">Annual net benefit = Spot arbitrage savings + Solar self-consumption savings + VPP revenue + Demand charge savings</p>
          <p className="mb-0">10-year ROI = (Cumulative 10yr benefit − Cost) ÷ Cost × 100%</p>
        </div>

        <h2>Which assumptions matter most</h2>
        <div className="space-y-3 my-6">
          {[
            { factor: "Electricity tariff & spot price", impact: "High", detail: "Your tariff type (spot vs fixed) and the spread between peak and off-peak spot prices drives most of the arbitrage calculation. A difference of €0.02/kWh in the assumed spread can change payback by 1–2 years." },
            { factor: "VPP / FCR revenue", impact: "High", detail: "Reserve market prices are volatile and declining. Using 2022 peak FCR-D prices (€38,000/MW/year) vs 2024 estimates (€8,200/MW/year) produces dramatically different results. Always use current data." },
            { factor: "Battery efficiency", impact: "Medium", detail: "A 90% efficient battery loses 10% of every cycle as heat. Over thousands of cycles, this is meaningful — but the difference between 88% and 94% efficiency has a modest impact on total return." },
            { factor: "Annual degradation rate", impact: "Medium", detail: "Most LFP batteries lose 2–3% capacity per year. At year 10, usable capacity may be 75–80% of original — reducing annual benefit by the same proportion." },
            { factor: "Solar production", impact: "Medium", detail: "Self-consumption savings depend heavily on actual solar yield, which varies year-to-year by ±15–20% due to weather. Always use location-adjusted estimates, not generic European averages." },
            { factor: "Installation cost", impact: "High", detail: "The most controllable variable — which is why getting multiple comparable quotes matters. A €2,000 difference in installation cost can change payback by 1–2 years at typical benefit levels." },
          ].map(({ factor, impact, detail }) => (
            <div key={factor} className="flex gap-4 border border-border rounded-xl p-4">
              <div className="flex-shrink-0">
                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${impact === "High" ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400" : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"}`}>{impact}</span>
              </div>
              <div>
                <p className="font-semibold text-sm mb-1">{factor}</p>
                <p className="text-sm text-muted-foreground mb-0">{detail}</p>
              </div>
            </div>
          ))}
        </div>

        <h2>Why scenarios beat point estimates</h2>
        <p>Any tool that gives you a single payback number (e.g., "7.3 years") is overstating its precision. The honest approach is three scenarios:</p>
        <ul>
          <li><strong>Conservative:</strong> lower electricity price spread, lower VPP revenue, average battery degradation — assumes market conditions remain challenging</li>
          <li><strong>Base case:</strong> current market conditions, typical assumptions based on recent Finnish data</li>
          <li><strong>Higher return:</strong> above-average spot price volatility, sustained VPP revenue, favorable solar conditions</li>
        </ul>
        <p>If the payback is acceptable even in the conservative scenario, the investment is robust. If you only break even in the higher-return scenario, proceed with caution.</p>

        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-5 my-6">
          <h3 className="text-amber-900 dark:text-amber-200 mt-0">Disclaimer</h3>
          <p className="text-sm text-amber-800 dark:text-amber-300 mb-0">{D.meta.disclaimer}</p>
        </div>
      </div>
    ),
  },

  "spot-price-arbitrage": {
    title: "How Spot Price Arbitrage Works",
    description: "Buy cheap at night, sell or avoid buying at peak — the mechanics of price arbitrage and when it makes economic sense.",
    category: "Revenue & Grid",
    readingMinutes: 5,
    updatedAt: "January 2025",
    related: ["vpp-demand-response", "battery-sizing-guide", "payback-roi-explained"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">If you're on a spot electricity tariff (pörssisähkö), your price changes every hour. A battery lets you buy cheap and use expensive — earning the difference.</p>

        <h2>How spot prices work in Finland</h2>
        <p>Finland is part of the Nordic electricity market (Nord Pool). Spot prices are set hourly by market clearing between supply (generators) and demand (consumers). Prices vary from negative (when there's too much generation — common in summer nights with high wind/hydro) to several hundred euros per MWh during winter cold snaps or unplanned outages.</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-6">
          {[
            { label: "2024 FI area average", value: `~€${D.spot.avg2024_EUR_MWh}/MWh`, sub: "~€0.04–0.05/kWh (excl. tax & distribution)" },
            { label: "Typical peak hours", value: `~€${D.spot.peakHours_EUR_MWh}/MWh`, sub: "07:00–09:00, 17:00–21:00 weekdays" },
            { label: "Typical off-peak", value: `~€${D.spot.offpeakHours_EUR_MWh}/MWh`, sub: "23:00–06:00, weekends" },
          ].map(s => (
            <div key={s.label} className="bg-muted/50 rounded-lg p-4">
              <div className="text-xl font-bold text-foreground">{s.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
              <div className="text-xs text-muted-foreground">{s.sub}</div>
            </div>
          ))}
        </div>

        <h2>The arbitrage calculation</h2>
        <p>The battery charges during cheap hours and discharges (or avoids drawing from the grid) during expensive hours. The value per cycle is:</p>
        <div className="bg-muted/40 rounded-xl p-5 my-4 font-mono text-sm">
          <p className="mb-2">Value per kWh discharged = Peak price − (Off-peak charge price ÷ Round-trip efficiency)</p>
          <p className="mb-0 text-muted-foreground">Example: (€0.08/kWh − €0.024/kWh) × 0.925 efficiency ≈ €0.052/kWh arbitrage value</p>
        </div>
        <p>Over 250 full arbitrage cycles per year (approximately the number of weekdays with usable price differentials), a 10 kWh battery with 90% DoD could earn approximately:</p>
        <p className="bg-primary/10 text-primary font-semibold rounded-lg p-4">10 kWh × 90% DoD × 250 days × €0.052/kWh × 92.5% efficiency ≈ <strong>~€108–150/year</strong> in spot arbitrage savings</p>

        <h2>When arbitrage is most valuable</h2>
        <ul>
          <li><strong>High-price-spread days</strong> (winter cold snaps, wind droughts): the battery captures larger differentials on perhaps 30–45 days per year that have very high peak prices</li>
          <li><strong>Combined with solar:</strong> solar charges the battery for free during the day, displacing the cheap off-peak charge cost — the battery then discharges at expensive evening peak hours</li>
          <li><strong>Combined with VPP:</strong> when not committed to FCR reserves, the battery can still arbitrage — most aggregators schedule both services</li>
        </ul>

        <h2>Fixed tariff users: no arbitrage, but still value</h2>
        <p>If you're on a fixed electricity tariff, the spot spread doesn't directly apply. But you still benefit from:</p>
        <ul>
          <li>Reducing grid consumption at all times → saving the fixed per-kWh rate + distribution fee</li>
          <li>VPP revenue (if participating)</li>
          <li>Maximising solar self-consumption (avoiding both grid purchase and low export rates)</li>
        </ul>
        <p>For most fixed-tariff users in Finland, solar self-consumption improvement and VPP revenue are the primary financial drivers — not spot arbitrage.</p>
      </div>
    ),
  },

  "solar-battery-combo": {
    title: "Solar + Battery: How They Work Together",
    description: "AC coupling vs DC coupling, self-consumption rates with and without storage, and how to size the battery for your solar array.",
    category: "Technology",
    readingMinutes: 6,
    updatedAt: "January 2025",
    related: ["battery-sizing-guide", "spot-price-arbitrage"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">Solar panels produce electricity when the sun shines — often when you're not home to use it. A battery stores that excess production for use in the evening, at night, or during cloudy periods.</p>

        <h2>The self-consumption problem</h2>
        <p>A typical Finnish household without a battery self-consumes approximately <strong>25–35%</strong> of their solar production directly. The rest is exported to the grid at a low buy-back rate (typically €0.04–0.07/kWh). A well-sized battery can raise self-consumption to <strong>65–80%</strong>.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
          <div className="bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-xl p-5">
            <h3 className="text-orange-800 dark:text-orange-200 mt-0">Without battery</h3>
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">~30%</div>
            <p className="text-sm text-orange-700 dark:text-orange-300 mb-0">solar production used on-site. 70% exported at low buy-back rates.</p>
          </div>
          <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-xl p-5">
            <h3 className="text-green-800 dark:text-green-200 mt-0">With correctly sized battery</h3>
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">~70%</div>
            <p className="text-sm text-green-700 dark:text-green-300 mb-0">solar production used on-site. Significant reduction in grid electricity purchases.</p>
          </div>
        </div>

        <h2>AC coupling vs DC coupling</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
          <div className="border border-border rounded-xl p-5">
            <h3 className="mt-0">AC coupling</h3>
            <p className="text-sm text-muted-foreground">Solar has its own inverter; battery has a separate AC inverter. Energy flows: Solar DC → Solar inverter → AC → Battery inverter → Battery DC.</p>
            <p className="text-sm font-medium">Pros: works with any existing solar system; more flexible</p>
            <p className="text-sm font-medium mb-0">Cons: two conversion losses; slight efficiency penalty (~5%)</p>
          </div>
          <div className="border border-border rounded-xl p-5">
            <h3 className="mt-0">DC coupling (hybrid inverter)</h3>
            <p className="text-sm text-muted-foreground">A single hybrid inverter handles both solar DC and battery DC. Energy flows: Solar DC → Hybrid inverter → Battery DC or AC output.</p>
            <p className="text-sm font-medium">Pros: higher efficiency; simpler system; better integration</p>
            <p className="text-sm font-medium mb-0">Cons: requires replacing existing solar inverter if upgrading; less flexibility</p>
          </div>
        </div>

        <h2>Sizing the battery for your solar system</h2>
        <p>A useful starting point: <strong>battery kWh ≈ 1× your daily solar production in kWh</strong>.</p>
        <p>For a 10 kWp system in southern Finland producing approximately 9,000 kWh/year (≈25 kWh/day average in summer, far less in winter), a 10–15 kWh battery captures most of a summer day's excess production. A larger battery only adds marginal value unless you have high evening consumption or want backup capacity.</p>
        <p>Remember: Finland's solar production is highly seasonal. In June/July, a 10 kWp system may produce 50+ kWh on a sunny day — far exceeding any residential battery capacity. In November–January, production may be near zero. The battery primarily earns its keep in the spring (April–May) and autumn (August–September) shoulder seasons.</p>

        <h2>Grid export limitations</h2>
        <p>Some Finnish DSOs limit or do not allow excess solar export — particularly for older grid connections. In this case, a larger battery becomes more valuable (storing production that cannot be exported), but also means the economics depend more heavily on self-consumption than on export.</p>
      </div>
    ),
  },

  "choosing-installer": {
    title: "How to Choose a Battery Storage Installer",
    description: "Tukes registration, Sähköurakoitsijalupa, insurance requirements, and the questions every customer should ask before signing.",
    category: "Buying Guide",
    readingMinutes: 5,
    updatedAt: "January 2025",
    related: ["eu-standards-safety", "battery-brands-comparison"],
    content: () => (
      <div className="prose prose-slate max-w-none">
        <p className="lead text-lg text-muted-foreground">Choosing the right installer is as important as choosing the right battery. A poorly installed system can be unsafe, void your warranty, and leave you without recourse.</p>

        <h2>Legal requirements for installers in Finland</h2>
        <p>All electrical installation work in Finland — including battery storage systems — must be performed by a company holding a <strong>Sähköurakoitsijalupa</strong> (Electrical Contractor Licence) from <strong>Tukes</strong> (Finnish Safety and Chemicals Agency). The company must also employ a responsible person holding the appropriate electrical work qualification (sähkötöiden johtaja).</p>
        <p>Verify any installer's licence at <a href="https://sahkourakoitsijat.tukes.fi" target="_blank" rel="noopener noreferrer" className="text-primary">sahkourakoitsijat.tukes.fi</a> before signing any contract. Unregistered contractors operate illegally.</p>

        <h2>The Procura ESS™ verification process</h2>
        <p>Every installer on our network has been vetted for:</p>
        <ul>
          <li>Valid Tukes electrical contractor registration</li>
          <li>Current public liability insurance (minimum €1M coverage)</li>
          <li>Professional indemnity insurance</li>
          <li>Proven track record of ESS installations</li>
          <li>Ability to provide Finnish-language documentation and warranty support</li>
        </ul>

        <h2>Questions to ask any installer</h2>
        <ol>
          <li><strong>Can you confirm your Tukes registration number?</strong> Any legitimate installer will provide this immediately.</li>
          <li><strong>What insurance do you carry, and what are the limits?</strong> Ask for the certificate, not just a verbal assurance.</li>
          <li><strong>How many battery storage systems have you installed?</strong> Battery installations have specific requirements different from general electrical work.</li>
          <li><strong>Who handles warranty claims — you or the manufacturer?</strong> Ideally both, with a clear escalation path.</li>
          <li><strong>Will you provide a commissioning report and electrical safety certificate?</strong> Required by Finnish law for all fixed electrical installations.</li>
          <li><strong>Do you offer ongoing monitoring and maintenance?</strong> Most battery systems benefit from annual health checks.</li>
          <li><strong>What is your payment schedule?</strong> Avoid paying 100% upfront. A staged payment (deposit → delivery → completion → sign-off) is standard.</li>
        </ol>

        <h2>Red flags to watch for</h2>
        <ul>
          <li>Cannot or will not provide a Tukes registration number</li>
          <li>Quotes a single price without itemising equipment vs. labour</li>
          <li>Proposes brands you cannot find independently reviewed or certified</li>
          <li>Cannot provide references from previous battery storage customers in Finland</li>
          <li>Requests full payment before installation begins</li>
          <li>Offers unusually large discounts contingent on signing immediately</li>
        </ul>
      </div>
    ),
  },
};

// ─── Related article titles ───────────────────────────────────────────────────
const ARTICLE_TITLES: Record<string, string> = Object.fromEntries(
  Object.entries(ARTICLES).map(([slug, a]) => [slug, a.title])
);

// ─── Article page ─────────────────────────────────────────────────────────────

export default function KnowledgeArticlePage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug ?? "";
  const article = ARTICLES[slug];

  useEffect(() => {
    if (!article) { document.title = "Article not found — Procura ESS™"; return; }
    document.title = `${article.title} — Procura ESS™ Knowledge Centre`;
    // Meta description
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name','description'); document.head.appendChild(meta); }
    meta.setAttribute('content', article.description);
    // JSON-LD Article schema
    const schema = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": article.title,
      "description": article.description,
      "dateModified": "2025-01-15",
      "publisher": { "@type": "Organization", "name": "Procura ESS™", "url": window.location.origin },
      "breadcrumb": {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": window.location.origin },
          { "@type": "ListItem", "position": 2, "name": "Knowledge Centre", "item": window.location.origin + "/knowledge" },
          { "@type": "ListItem", "position": 3, "name": article.title },
        ]
      }
    };
    let ld = document.getElementById('article-ld');
    if (!ld) { ld = document.createElement('script'); ld.id = 'article-ld'; ld.setAttribute('type','application/ld+json'); document.head.appendChild(ld); }
    ld.textContent = JSON.stringify(schema);
    return () => { document.title = "Procura ESS™"; ld?.remove(); };
  }, [slug, article]);

  if (!article) {
    return (
      <PublicLayout>
        <div className="container mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Article not found</h1>
          <p className="text-muted-foreground mb-8">The article you're looking for doesn't exist yet.</p>
          <Button asChild><Link href="/knowledge">← Back to Knowledge Centre</Link></Button>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      {/* Breadcrumb */}
      <div className="border-b bg-muted/20">
        <div className="container mx-auto max-w-4xl px-4 md:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <span>/</span>
            <Link href="/knowledge" className="hover:text-foreground transition-colors">Knowledge Centre</Link>
            <span>/</span>
            <span className="text-foreground font-medium truncate">{article.title}</span>
          </nav>
        </div>
      </div>

      <article className="py-10 md:py-16">
        <div className="container mx-auto max-w-4xl px-4 md:px-8">
          {/* Back */}
          <Button variant="ghost" asChild className="mb-6 -ml-4 text-muted-foreground hover:text-foreground">
            <Link href="/knowledge"><ArrowLeft className="w-4 h-4 mr-2" />Knowledge Centre</Link>
          </Button>

          {/* Header */}
          <header className="mb-10">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-xs font-medium bg-primary/10 text-primary px-3 py-1 rounded-full">{article.category}</span>
              <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> {article.readingMinutes} min read</span>
              <span className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="w-3 h-3" /> Updated {article.updatedAt}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">{article.title}</h1>
            <p className="text-lg text-muted-foreground leading-relaxed">{article.description}</p>
          </header>

          {/* Content */}
          <div className="mb-12">
            {article.content()}
          </div>

          {/* Related articles */}
          {article.related.length > 0 && (
            <div className="border-t pt-10">
              <h2 className="text-xl font-bold mb-5">Related Articles</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {article.related.map(slug => (
                  <Link key={slug} href={`/knowledge/${slug}`}
                    className="group block border border-border rounded-xl p-4 hover:shadow-md hover:border-primary/30 transition-all">
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{ARTICLE_TITLES[slug] ?? slug}</h3>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* CTAs */}
          <div className="mt-12 bg-primary/5 border border-primary/20 rounded-2xl p-8 text-center">
            <h2 className="text-xl font-bold mb-2">Ready to get quotes?</h2>
            <p className="text-muted-foreground mb-6">Compare verified installers and receive standardised, like-for-like proposals.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="font-semibold">
                <Link href="/quote-request">Get Installation Quotes</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="font-semibold">
                <Link href="/calculators/residential">Estimate My Payback</Link>
              </Button>
            </div>
          </div>
        </div>
      </article>
    </PublicLayout>
  );
}
