/** English (default) — source of truth for all localisations. */
const en = {

  // ── Navigation ─────────────────────────────────────────────────────────────
  nav: {
    solutions:      'Solutions',
    howItWorks:     'How It Works',
    learn:          'Learn',
    calculate:      'Calculate',
    ciFeasibility:  'C&I Feasibility',
    forInstallers:  'For Installers',
    installerLogin: 'Installer Login',
    myQuotes:       'My Quotes',
    getAQuote:      'Get a Quote',
  },

  // ── Cookie / consent banner (legacy key kept for compat; banner now uses consent.*) ──
  cookie: {
    notice:     'This site uses essential session cookies for authentication and core functionality.',
    policyLink: 'Cookie Policy',
    ok:         'OK',
  },

  // ── Analytics consent banner & settings modal ─────────────────────────────
  consent: {
    bannerAriaLabel:  'Cookie consent',
    bannerTitle:      'We use cookies to improve your experience',
    bannerBody:       'We use essential cookies for authentication and site functionality. With your permission, we also use Google Analytics 4 to measure how visitors use this site — no personal data is sent to Google.',
    acceptAnalytics:  'Accept analytics',
    rejectAnalytics:  'Reject analytics',
    settingsLink:     'Cookie settings',
    manageLink:       'Manage preferences',
    settingsTitle:    'Cookie Preferences',
    settingsIntro:    'Choose which optional cookies you allow. Necessary cookies are always active — the site cannot function without them.',
    policyLink:       'Cookie Policy',
    savePreferences:  'Save preferences',
    cancel:           'Cancel',
    alwaysOn:         'Always on',
    withdrawNote:     'You can change your analytics preference at any time using Cookie settings in the footer.',
    necessary: {
      label: 'Necessary',
      desc:  'Essential session cookies for authentication and site functionality. Cannot be disabled.',
    },
    analytics: {
      label: 'Analytics (Google Analytics 4)',
      desc:  'Helps us understand how visitors use Procura ESS so we can improve the service. Uses Google Analytics 4 with privacy-safe settings. No personal data, email addresses, or form content is collected. Active only when you accept.',
    },
  },

  // ── Layout aria-labels and footer legal copy ───────────────────────────────
  layout: {
    ariaLabels: {
      home:       'Procura ESS™ — home',
      mainNav:    'Main navigation',
      mobileNav:  'Mobile navigation',
      openMenu:   'Open navigation menu',
      closeMenu:  'Close navigation menu',
      footer:     'Site footer',
      legalNav:   'Legal links',
      ciFeatures: 'C&I feasibility engine capabilities',
    },
    footer: {
      privacyPolicy:  'Privacy Policy',
      termsOfService: 'Terms of Service',
      cookiePolicy:   'Cookie Policy',
      // {{year}} is replaced at runtime with the current year.
      copyright: '© {{year}} Procura ESS™ · Business ID 3469684-3. All rights reserved.',
    },
  },

  // ── Footer ─────────────────────────────────────────────────────────────────
  footer: {
    tagline: "Finland's independent battery storage procurement platform. Free feasibility tools and competitive sealed tenders from individually verified Finnish installers — for homeowners, housing companies, and commercial sites.",
    getQuotes: {
      heading:      'Get Quotes',
      installation: 'Get Installation Quotes',
      bess:         'Request a BESS Proposal',
      howItWorks:   'How It Works',
    },
    learn: {
      heading:     'Learn & Calculate',
      making:      'Making Sense of ESS',
      residential: 'Residential Payback Calculator',
      commercial:  'Commercial Payback Calculator',
      ci:          'C&I Feasibility Screening',
      glossary:    'ESS Glossary',
    },
    installers: {
      heading:  'Installers',
      register: 'Register as an Installer',
      portal:   'Installer Portal Login',
    },
  },

  // ── Home page ──────────────────────────────────────────────────────────────
  home: {
    hero: {
      badge:       "Finland's independent BESS procurement platform",
      h1:          'Independent Feasibility Screening and Competitive Procurement for Finnish Battery Storage',
      description: 'Screen the economics of a BESS project with our public feasibility engine — then procure competitively through confidential sealed tenders from individually verified Finnish installers. Available to commercial, industrial, and residential customers.',
      cta1:        'Run a Feasibility Screen',
      cta2:        'Request a BESS Proposal',
    },
    journeys: {
      heading:     'Who We Work With',
      description: 'From industrial-scale BESS projects to residential installations — find the path that fits your situation.',
      ci: {
        badge:       'Commercial & Industrial',
        title:       'Independent BESS procurement',
        description: "Screen the investment case using our Fingrid-referenced feasibility engine, then run a competitive sealed tender. Verified installers submit confidential proposals against your specification — no bidder sees another's price.",
        cta:         'Run C&I Feasibility Screen',
        primary:     '★ Primary use case',
      },
      res: {
        badge:       'Homeowners & Businesses',
        title:       'Get installation quotes',
        description: 'Tell us about your property and energy goals. We match you with individually verified local installers and manage a competitive quoting process on your behalf — no obligation, no upfront cost.',
        cta:         'Request Installation Quotes',
      },
      installer: {
        badge:       'Installation Companies',
        title:       'Join our installer network',
        description: 'Apply to our individually verified installer network. Approved companies receive invitation-only project opportunities and submit sealed tenders through our secure portal — we handle customer sourcing and qualification.',
        cta:         'Register as an Installer',
      },
    },
    ciCallout: {
      badge:       'Public feasibility tool — no account required',
      title:       'C&I Feasibility Screening Engine',
      description: 'Before committing to procurement, screen the investment case independently. The engine uses Fingrid open-data market prices for FCR-D and FCR-N reserve services, published network tariff structures, and six pre-configured site archetypes — covering supermarkets, warehouses, manufacturing, data centres, EV hubs, and apartments.',
      bullets: [
        'NPV, IRR, and simple payback across Conservative / Base / Upside scenarios',
        'Fingrid reserve-service revenue stack with honesty constraints on shared power budgets',
        'Upload 12 months of metered interval data for site-specific modelling accuracy',
        'All outputs clearly labelled as indicative screening estimates — not bankable figures',
      ],
      stats: [
        { label: 'Site archetypes',            value: '6',       note: 'Supermarket, warehouse, manufacturing, data centre, EV hub, apartment' },
        { label: 'Revenue streams modelled',   value: '7+',      note: 'Arbitrage, peak shaving, FCR-D Up/Down, FCR-N, mFRR, VPP, demand charge' },
        { label: 'Scenario outputs',           value: '3',       note: 'Conservative, Base, Upside — all from a single model run' },
        { label: 'Market data source',         value: 'Fingrid', note: 'CC-BY 4.0 open data — provenance period shown on every result' },
      ],
      cta: 'Open C&I Feasibility Engine',
    },
    process: {
      heading:     'How the Procurement Process Works',
      description: 'From your first feasibility screen to a completed, commissioned installation.',
      steps: [
        { number: '01', title: 'Screen the Economics',                       description: 'Use our public feasibility engine to model your site before committing to anything. For residential projects, complete a short quote request form. No account required at this stage.' },
        { number: '02', title: 'Submit Your Specification',                  description: 'Describe your project in detail — site, objectives, timeline, and any relevant interval or tariff data. Our team reviews and packages the brief for installers.' },
        { number: '03', title: 'Verified Installers Submit Sealed Proposals', description: 'Individually verified installers are selected and invited to tender. Each submits a sealed, confidential proposal — no installer sees another\'s pricing or identity during the process.' },
        { number: '04', title: 'Compare, Choose & Install',                  description: 'Review comparable proposals and select your preferred installer. We coordinate right through to your completed, commissioned installation.' },
      ],
    },
    standards: {
      heading:     'Our Standards',
      description: 'We hold ourselves and every installer in the network to standards we can actually verify.',
      pillars: [
        { title: 'Individual credential verification', description: 'Each installer application is reviewed individually for a valid Finnish electrical contractor licence, Tukes registration, demonstrated ESS installation experience, and adequate professional indemnity insurance. We do not auto-approve applications.' },
        { title: 'Independent of all manufacturers',  description: 'Procura ESS is not affiliated with, owned by, or financially incentivised by any battery manufacturer, equipment supplier, or installation company. Our feasibility tooling uses publicly available Fingrid market data under CC-BY 4.0.' },
        { title: 'Sealed competitive procurement',    description: "Invited installers submit proposals independently. No installer sees any other installer's bid, price, or identity during the tender process. Pricing confidentiality is enforced by the platform, not by honour." },
      ],
    },
    installerCta: {
      heading:     'Are You a Verified ESS Installer?',
      description: 'Apply to join our verified network and receive invitation-only BESS project opportunities across Finland. We manage customer acquisition and qualification — you focus on high-quality installation work.',
      note:        'Applications individually reviewed for electrical contractor licence, Tukes registration, ESS experience, and professional indemnity insurance.',
      cta1:        'Register as an Installer',
      cta2:        'Installer Portal Login',
    },
  },

  // ── Knowledge hub page ─────────────────────────────────────────────────────
  knowledge: {
    hero: {
      badge:          'Knowledge Centre',
      h1:             'Making Sense of ESS',
      description:    'Unbiased guides, real Finnish market data, and plain-English explanations — so you can evaluate quotes and proposals with confidence.',
      ctaResidential: 'Residential Payback Calculator',
      ctaQuotes:      'Get Installation Quotes',
    },
    featuredSection: {
      heading:    'Start Here',
      subheading: 'The three articles most customers read first.',
    },
    allSection: {
      heading:    'All Articles',
      // {{count}} is replaced at runtime with the article count.
      subheading: '{{count}} articles covering every aspect of battery storage in Finland.',
    },
    calcsCta: {
      heading:        'Ready to run the numbers?',
      description:    'Use our free calculators — built on live Finnish market data — to estimate payback, revenue, and ROI for your site.',
      ctaResidential: 'Residential Calculator',
      ctaCommercial:  'Commercial Calculator',
    },
    articles: [
      { title: 'VPP, Demand Response & Fingrid Grid Services',     description: "How Virtual Power Plants work, what Fingrid's FCR-D and FCR-N reserve markets pay, and what your battery could realistically earn in Finland.",          category: 'Revenue & Grid'     },
      { title: 'How to Size Your Battery Storage System',          description: 'From daily energy needs to peak-demand shaving — a practical guide to choosing the right kWh and kW rating for your home or business.',                  category: 'Buying Guide'       },
      { title: "Understanding Battery Quality & 'Tier 1' Ratings", description: "What Tier 1 actually means, how BloombergNEF rates manufacturers, and why quality goes beyond the rating system.",                                         category: 'Buying Guide'       },
      { title: 'ESS Battery Brands: Established vs. Emerging',     description: 'A manufacturer-neutral look at the brands available in Finland — technology types, warranty structures, and what questions to ask.',                       category: 'Buying Guide'       },
      { title: 'EU Standards & Safety for Battery Storage',        description: 'IEC 62619, CE marking, the Low Voltage Directive, and what installation compliance means in the Finnish regulatory environment.',                         category: 'Safety & Standards' },
      { title: 'Complete ESS Glossary',                            description: "Plain-English definitions for every term you'll encounter: DoD, C-rate, BMS, SoC, inverter types, VPP, FCR, aFRR, and more.",                           category: 'Reference'          },
      { title: 'Nordic & Global ESS Market Statistics',            description: 'How Finland, Sweden, and Australia compare on battery adoption — market size, growth rates, and what it means for prices and installer availability.',     category: 'Market Data'        },
      { title: 'ESS Payback Period & ROI Explained',               description: 'How to read a payback calculation, what assumptions matter most, and why scenario ranges beat single-number promises.',                                   category: 'Finance'            },
      { title: 'How Spot Price Arbitrage Works',                   description: 'Buy cheap at night, sell or avoid buying at peak — the mechanics of price arbitrage and when it makes economic sense.',                                   category: 'Revenue & Grid'     },
      { title: 'Solar + Battery: How They Work Together',          description: 'AC coupling vs DC coupling, self-consumption rates with and without storage, and how to size the battery for your solar array.',                          category: 'Technology'         },
      { title: 'How to Choose a Battery Storage Installer',        description: 'Tukes registration, Sähköurakoitsijalupa, insurance requirements, and the questions every customer should ask before signing.',                           category: 'Buying Guide'       },
    ],
    categories: ['All', 'Revenue & Grid', 'Buying Guide', 'Safety & Standards', 'Reference', 'Market Data', 'Finance', 'Technology'],
  },

  // ── Metadata ───────────────────────────────────────────────────────────────
  meta: {
    home: {
      title:       'Procura ESS™ — Battery Storage Procurement · Finland',
      description: "Finland's independent BESS procurement platform. Free feasibility tools, verified installer quotes, and competitive sealed tenders — for homeowners, housing companies, and commercial sites.",
    },
    calculators: {
      industrial: {
        title:       'C&I BESS Feasibility Screening — Procura ESS™',
        description: 'Free C&I battery storage feasibility tool for Finland. Model NPV, IRR, and payback across peak shaving, Fingrid reserve services (FCR-D, FCR-N), and arbitrage — six site archetypes included.',
      },
      residential: {
        title:       'Residential Battery Storage Payback Calculator — Procura ESS™',
        description: 'Calculate the payback period and annual savings of a home battery storage system in Finland. Free tool covering self-consumption, peak shaving, VPP income, and spot-price optimisation.',
      },
      commercial: {
        title:       'Commercial Battery Storage Payback Calculator — Procura ESS™',
        description: 'Estimate payback and revenue for a commercial battery system in Finland. Covers peak demand reduction, self-consumption, spot arbitrage, and reserve services — Fingrid data.',
      },
    },
    knowledge: {
      title:       'Battery Storage Knowledge Hub — Procura ESS™',
      description: 'Guides and reference articles on battery energy storage in Finland — sizing, quality, grid services, EU safety standards, FCR-D/FCR-N, VPP, and the ESS glossary.',
    },
    rfq: {
      title:       'Request Battery Storage Quotes — Procura ESS™',
      description: 'Submit your battery storage project details and receive competitive sealed proposals from individually verified Finnish installers. No obligation, no upfront cost.',
    },
    rfqSuccess: {
      title:       'Quote Request Received — Procura ESS™',
      description: 'Your battery storage quote request has been received. Our team will review your project specification and match you with verified installers.',
    },
    installer: {
      register: {
        title:       'Register as a BESS Installer — Procura ESS™',
        description: 'Apply to join the Procura ESS verified installer network in Finland. Approved companies receive invitation-only BESS project opportunities and access the sealed-tender portal.',
      },
      portal: {
        title:       'Installer Portal — Procura ESS™',
        description: 'Procura ESS installer portal. Manage your tender invitations and submit sealed proposals for battery storage projects.',
      },
    },
    legal: {
      privacy: {
        title:       'Privacy Policy — Procura ESS™',
        description: 'Procura ESS privacy policy. How we collect, process, and protect your personal data in accordance with the EU General Data Protection Regulation (GDPR).',
      },
      terms: {
        title:       'Terms of Service — Procura ESS™',
        description: 'Procura ESS terms of service. The legal agreement governing your use of the platform as a customer, installer, or visitor.',
      },
      cookie: {
        title:       'Cookie Policy — Procura ESS™',
        description: 'Procura ESS cookie policy. We use essential session cookies and, with your consent, Google Analytics 4. Learn what we collect, your rights, and how to manage or withdraw consent.',
      },
    },
    feasibility: {
      report: {
        title:       'Professional BESS Feasibility Report — Procura ESS™',
        description: 'Commission a Professional C&I Battery Storage Feasibility Report: validated load profile, Conservative/Base/Upside revenue stack, NPV/IRR/payback, data-quality score, and procurement specification. Provisional €199–€249.',
      },
    },
  },

  // ── Feasibility product page ────────────────────────────────────────────────
  feasibility: {
    report: {
      hero: {
        h1:          'From Indicative Screening to a Decision-Ready Feasibility Report',
        description: 'Your free Indicative Screening shows whether a project is worth pursuing. A Professional Feasibility Report documents exactly what to build, at what cost, and what each revenue stream is realistically worth — modelled on your actual site data.',
      },
      ladder: {
        heading:    'The Data Quality Ladder',
        subheading: 'Each tier builds on the one below. The economics do not change — confidence in the numbers does.',
      },
      included: {
        heading:    'What\'s in a Professional Feasibility Report',
        subheading: 'A structured, documented analysis of your project — not a generic template.',
      },
      provBadge:      'Professional Assessment · Procura ESS™',
      provDisclaimer: 'Provisional product — no payment collected from this page.',
      provNote:       'This page describes a professional assessment service in commercial development. Prices shown are indicative directions only, subject to final validation before activation. Registering interest does not create a contract or payment obligation. Revenue projections referenced in report deliverables are indicative estimates — not financial advice, engineering validation, or guaranteed outcomes.',
      heroCta1:       'See What\'s Included',
      heroCta2:       'Free Screening Calculator',
      tierLabels: {
        accuracy:     'Modelled accuracy',
        inputData:    'Input data',
        output:       'Output',
        suitableFor:  'Suitable for',
        accuracyNote: 'Accuracy ranges are engineering estimates for typical C&I projects with complete, well-structured input data. Actual accuracy depends on data quality, site complexity, and market conditions.',
      },
      tiers: [
        { badge: 'Tier 1 · Free',         label: 'Indicative Screening',         accuracy: '±30–50%', who: 'Archetype defaults and manual inputs',                                                     what: 'NPV / IRR direction, approximate kW / kWh range, revenue streams identified',                                                           suitable: 'Deciding whether to gather site data',                                       ctaLabel: 'Use Free Calculator'  },
        { badge: 'Tier 2 · Free',         label: 'Site-Specific Assessment',      accuracy: '±15–20%', who: 'Real 12-month metered interval data + confirmed tariff and connection details',           what: 'Measured load profile, accurate peak demand, real load factor, site-specific sizing',                                                  suitable: 'Scoping whether to commission a professional report',                        ctaLabel: 'Upload Your Data'     },
        { badge: 'Tier 3 · Professional', label: 'Procurement-Grade Assessment',  accuracy: '±8–12%',  who: 'Everything in Tier 2, documented and delivered as a professional report',                what: 'Full documented analysis: load profile, Conservative/Base/Upside stack, NPV/IRR/payback, data-quality score, procurement specification', suitable: 'Internal investment review, EPC tendering, project steering committee',        ctaLabel: 'See What\'s Included' },
      ],
      reportIncludes: [
        'Validated 12-month load profile analysis with seasonal decomposition',
        'Peak-duration curve and demand charge exposure (hours above contracted peak)',
        'Recommended BESS sizing: kW range, MWh range, C-rate rationale',
        'Conservative / Base / Upside revenue stack: FCR-D, FCR-N, spot arbitrage, peak shaving, grid capacity offset',
        '15-year financial model: NPV, IRR, simple and discounted payback, sensitivity table',
        'CAPEX / OPEX assumptions with source classification and confidence rating',
        'Data-quality score: coverage %, completeness %, resolution rating',
        'Methodology and data provenance: engine version, Fingrid data vintage, assumption log',
        'Risks and sensitivities: market-price sensitivity, degradation scenarios, volume risk',
        'Procurement specification: indicative tender range for EPC / system integration',
      ],
      notIncluded: {
        heading: 'Not included in this report',
        items: [
          'Bankability opinion or investment recommendation',
          'Engineering sign-off or grid connection confirmation',
          'Regulatory or prequalification advice',
          'On-site measurement or site visit',
        ],
      },
      dataReqs: 'Requires: validated 12-month interval data (15-minute preferred, hourly accepted as lower-resolution input) and confirmed tariff / connection details. Data submitted via the free C&I Screening Calculator — no separate upload needed.',
      pricing: {
        heading:     'Choose Your Assessment Level',
        description: 'Both assessment tiers are in commercial development. Prices are indicative directions only — no payment is collected from this page.',
      },
      tier3: {
        badge:      'Tier 3',
        mostCommon: 'Most common',
        heading:    'Professional Feasibility Report',
        priceNote:  'Provisional pricing — subject to final validation before activation. No payment today.',
        features: [
          'Full documented analysis — everything listed above',
          'PDF delivery within 5 working days of data validation',
          'One revision cycle included',
          'Requires: validated 12-month interval data + confirmed tariff',
        ],
        ctaInterest: 'Register Interest',
        ctaNote:     'You\'ll be contacted to confirm your data and project details. No payment collected.',
      },
      tier4: {
        badge:          'Tier 4',
        largerProjects: 'Larger projects',
        heading:        'Procurement-Ready Assessment',
        priceNote:      'Directional range only — scope varies significantly by project size. Custom quote after project review. No payment today.',
        features: [
          'Everything in the Professional Report',
          'Procurement-ready technical specification for EPC tendering',
          'Pre-qualified contractor shortlist criteria',
          'Scope confirmed in a project review call',
          'Suitable for projects ≥ 250 kW / 500 kWh',
        ],
        ctaCustom: 'Request a Custom Quote',
        ctaNote:   'Scope and custom pricing confirmed after a project review call.',
      },
      reassurance: [
        'No payment collected from this page',
        'No contract created by registering interest',
        'Uses the same free calculator engine — no duplicate analysis',
      ],
      funnel: {
        heading:     'From Report to Competitive Procurement',
        description: 'Once you have your feasibility report, Procura ESS manages the competitive sealed procurement — individually verified EPC contractors and integrators submit sealed proposals against your specification. No bidder sees competing figures.',
        ctaStart:    'Start Sealed Procurement',
        ctaBack:     'Back to Free Screening',
        note:        'Procurement is open to all C&I projects regardless of whether you have commissioned a report.',
      },
      future: {
        badge:       'Future Service — Not Currently Available',
        heading:     'Ongoing Performance Optimisation',
        description: 'Dispatch analytics, revenue tracking against Fingrid benchmark prices, rebalancing recommendations, and performance benchmarking. Planned for a future release — no timeline confirmed. Details will be announced when available.',
      },
      breadcrumb: { home: 'Home', ci: 'C&I BESS Feasibility', report: 'Professional Report' },
    },
  },

  // ── 404 not-found page ────────────────────────────────────────────────────
  notFound: {
    heading:     'Page not found',
    description: "The page you're looking for doesn't exist or may have been moved. Check the URL, or return to the homepage to continue.",
    goHome:      'Go to Homepage',
    goBack:      'Go Back',
    helpText:    'Need help?',
    contactUs:   'Contact us',
  },

  // ── RFQ success page ──────────────────────────────────────────────────────
  rfqSuccess: {
    heading:        'Quote Request Submitted',
    description:    "Your project specification is in. Verified installers will be matched and invited to submit their best prices — no back-and-forth needed.",
    referenceLabel: 'Your reference number',
    referenceNote:  'Keep this for your records',
    viewQuotes:     'View in My Quotes',
    submitAnother:  'Submit another',
    whatsNext:      'What happens next',
    footerNote:     'Timings above are indicative. Commercial and industrial projects may require additional review time depending on complexity and project scope. If we need further information before proceeding, we will contact you directly at the email address you provided.',
    questions:      'Questions? Email us at',
    steps: [
      { title: 'Request received',            desc: 'Your project specification is securely saved and confirmed.',                                         timing: 'Right now'              },
      { title: 'Specification review',        desc: 'Our team reviews your requirements and may reach out with any questions.',                            timing: 'Within 5 business days' },
      { title: 'Verified installers invited', desc: 'Qualified local installers are matched to your project and invited to quote.',                       timing: '2–5 business days'      },
      { title: 'Sealed quotes collected',     desc: "Installers submit their best prices independently — they never see each other's bids.",               timing: 'During tender window'   },
      { title: 'You receive your quotes',     desc: "You'll be notified by email when all quotes are ready to review in your portal.",                     timing: 'Tender closing date'    },
    ],
  },

  // ── RFQ form content ──────────────────────────────────────────────────────
  rfq: {
    commercial: {
      steps: ['Organisation', 'Project Scope', 'ESS Sizing', 'Solar PV', 'Energy Profile', 'Infrastructure & Site', 'Backup & Objectives', 'Documents', 'Review & Submit'],
      options: {
        projectStages:         ['Exploring options', 'Budgeting (cost estimates needed)', 'Approved (budget confirmed, ready to plan)', 'Ready to tender (immediate procurement)'],
        ownership:             ['Owned', 'Leased', 'Not sure'],
        scope: [
          { label: 'Commercial Energy Storage System (ESS)', desc: '50–1,000 kW battery storage' },
          { label: 'Solar PV',                               desc: 'Commercial rooftop or ground-mount' },
          { label: 'EV charging infrastructure',             desc: 'Fleet, staff or visitor charging' },
          { label: 'Backup / resilience power',              desc: 'Uninterruptible supply for critical loads' },
          { label: 'Peak demand reduction',                  desc: 'Reduce demand charges / capacity fees' },
          { label: 'Energy cost optimisation',               desc: 'Time-of-use arbitrage, self-consumption' },
          { label: 'VPP / Grid flexibility services',        desc: 'FCR, FFR, balancing market revenue' },
          { label: 'Other',                                  desc: '' },
        ],
        essPowerBands:         ['50–100 kW', '101–250 kW', '251–500 kW', '501–750 kW', '751–1,000 kW', '>1,000 kW (large-scale — custom project)', 'Not sure — advise me'],
        essEnergyBands:        ['100–250 kWh', '251–500 kWh', '501 kWh–1 MWh', '1–2 MWh', '2–4 MWh', 'Over 4 MWh', 'Not sure — advise me'],
        solarKwp:              ['Up to 100 kWp', '100–250 kWp', '250–500 kWp', '500+ kWp', 'Not sure — size for us'],
        operatingHours:        ['24 / 7 continuous', 'Mon–Fri daytime (8–18 h)', 'Shift operations', 'Seasonal / variable', 'Other'],
        supplyVoltage:         ['230 V single-phase', '400 V three-phase LV', 'Medium voltage (MV/HV)', 'Not sure'],
        networkLevel:          ['Low voltage (LV < 1 kV)', 'Medium voltage (MV 1–36 kV)', 'Not sure'],
        spareCapacity:         ['>50% spare capacity', '25–50% spare', '<25% spare', 'No spare capacity', 'Not sure'],
        essSiteTypes:          ['Indoor (within existing building)', 'Outdoor (open area / pad)', 'Pre-assembled cabinet / containerised', 'Other', 'Not sure'],
        vehicleAccess:         ['Yes — large vehicles and crane access', 'Yes — standard vehicles', 'Limited access', 'No vehicle access', 'Not sure'],
        groundTypes:           ['Concrete slab', 'Other hard standing', 'Soil / soft ground (foundation needed)', 'Roof / elevated', 'Not sure'],
        solarInstallLocations: ['Rooftop', 'Ground mount', 'Carport / canopy', 'Other', 'Not sure'],
        solarRoofTypes:        ['Flat roof', 'Pitched — tile / slate', 'Pitched — metal / corrugated', 'Ground (clear)', 'Ground (uneven / sloped)', 'Not sure'],
        buildingHeights:       ['Up to 6 m (1 storey)', '6–12 m (2–3 storeys)', '12–20 m (4–6 storeys)', 'Over 20 m', 'Not sure'],
        roofLoading:           ['Roof loading assessment available', 'Not available — will need assessment', 'Not sure'],
        essDistances:          ['0–10 m', '10–25 m', '25–50 m', '50–100 m', 'Over 100 m', 'Not sure'],
        trenching:             ['Yes', 'No', 'Likely needed', 'Not sure'],
        cableTrays:            ['Yes — trays / containment in place', 'No — not in place', 'Partial', 'Not sure'],
        backupDurations:       ['1–4 hours', '4–8 hours', '8–24 hours', 'More than 24 hours', 'Not sure'],
        backupScopes:          ['Critical loads only', 'Whole facility / site', 'Not sure'],
        existingBackup:        ['None', 'Generator (diesel/gas)', 'UPS system', 'Both generator and UPS', 'Not sure'],
        atsOptions:            ['Yes — automatic transfer switch in place', 'No', 'To be installed', 'Not sure'],
        budgetRanges:          ['Exploring — no budget yet', 'Under €100,000', '€100,000–€250,000', '€250,000–€500,000', '€500,000–€1 million', 'Over €1 million', 'Prefer not to say'],
        objectives:            ['Reduce electricity bills', 'Peak demand charge reduction', 'Maximise solar self-consumption', 'Grid resilience / backup power', 'VPP / flexibility revenue', 'Increase on-site EV charging capacity', 'Grid capacity optimisation (avoid network upgrades)', 'Carbon reduction / sustainability targets'],
      },
    },
    residential: {
      steps: ['Property & Goals', 'Quick Estimate', 'Contact Details', 'Battery Storage', 'Solar PV', 'Cabling & Distances', 'EV & Revenue', 'Documents & Photos', 'Recommendation', 'Review & Submit'],
      options: {
        propertyTypes:     ['Detached house', 'Semi-detached / pair house', 'Terraced house', 'Apartment / flat', 'Small commercial premises', 'Farm / rural property', 'Other'],
        buildDecades:      ['Pre-1970', '1970–1990', '1991–2010', '2011–2020', '2021+', 'Not sure'],
        phaseOptions:      ['1-phase (230 V)', '3-phase (400 V)', 'Not sure'],
        fuseOptions:       ['25 A', '35 A', '50 A', '63 A', '100 A+', 'Not sure'],
        annualKwh:         ['Under 5,000 kWh', '5,000–10,000 kWh', '10,000–15,000 kWh', '15,000–20,000 kWh', 'Over 20,000 kWh', 'Not sure'],
        essCapacity:       ['5–10 kWh (1–2 bedroom)', '10–15 kWh (2–3 bedroom)', '15–20 kWh (3–4 bedroom)', '20–30 kWh (large home / small business)', '30+ kWh (large property / high use)', 'Not sure — advise me'],
        backupOptions:     ['Yes — I want backup power', 'No', 'Not sure / Tell me more'],
        essLocations:      ['Garage', 'Utility / technical room', 'Basement', 'Outdoors (weatherproof unit)', 'Separate outbuilding', 'Other', 'Not sure'],
        roofTypes:         ['Pitched — tile / slate', 'Pitched — metal / corrugated', 'Flat', 'Mixed (pitched + flat)', 'Not sure'],
        roofStoreys:       ['Single storey', 'Two storeys', 'Three+ storeys', 'Not sure'],
        orientations:      ['South', 'South-East', 'South-West', 'East–West split', 'North (limited)', 'Not sure'],
        shading:           ['None', 'Minor (small obstructions only)', 'Significant shading', 'Not sure'],
        obstructions:      ['Chimney', 'Skylights / rooflights', 'Satellite dish / aerials', 'Solar thermal panels', 'Dormer windows', 'None'],
        inverterDecisions: ['Retain if compatible', 'Replace with battery-ready inverter', "Installer's recommendation", 'Not sure'],
        cableDistances:    ['0–5 m', '5–10 m', '10–20 m', '20–30 m', '30+ m', 'Not sure'],
        cableRoutes:       ['Same room as main board (simplest)', 'Same floor, different room', 'Different floor — internal only', 'External run / through walls to outbuilding', 'Complex — multiple floors, external, or trenching likely', 'Not sure'],
        evOptions:         ['Already have an EV charger', 'Want an EV charger installed', 'Not needed'],
        vppOptions:        ['Yes — interested in earning from my battery', 'No', 'Tell me more first'],
      },
    },
  },

  // ── Calculator UI chrome ──────────────────────────────────────────────────
  calc: {
    common: {
      none:       'None',
      notSure:    'Not sure',
      dataLabel:  'Data',
      verified:   'Verified',
      compiled:   'Compiled',
      updated:    'Updated',
      marketData: 'Market data',
      source:     'Source',
      south:      'South',
      central:    'Central',
      north:      'North',
    },
    commercial: {
      eyebrow:     'Commercial Battery Storage Payback Calculator',
      h1:          'Commercial Battery Storage ROI',
      description: 'Model payback, demand charge savings, peak shaving, VPP revenue, and grid upgrade avoidance for commercial energy storage projects in Finland.',
      note:        'For systems above 1,000 kW, contact us for a custom analysis.',
      ctaProposal: 'Request a BESS Proposal →',
      faqHeading:  'How are these calculations made?',
      sections: {
        systemParams:      'System Parameters',
        demandGrid:        'Demand & Grid',
        solar:             'Solar PV',
        results:           'Estimated Results',
        baseCaseBreakdown: 'Base Case — Benefit Breakdown',
      },
      labels: {
        batteryCapacity:        'Battery capacity',
        inverterPower:          'Inverter / PCS power',
        installedCost:          'Total installed cost (excl. VAT)',
        installedCostHint:      'Indicative range: €700–€1,200/kWh installed (100–500 kWh systems).',
        annualConsumption:      'Annual electricity consumption (kWh)',
        annualOperatingHours:   'Annual operating hours',
        currentPeakDemand:      'Current peak demand',
        gridConnectionCapacity: 'Grid connection capacity',
        gridConnectionHint:     'If peak demand exceeds grid connection capacity, the battery avoids upgrade costs.',
        demandChargeSavings:    'Include demand charge savings',
        vppFcr:                 'VPP / FCR participation',
        vppFcrHint:             'Fingrid FCR-D/N reserve market revenue (via aggregator or direct).',
        solarCapacity:          'Solar capacity',
        location:               'Location',
        spotArbitrage:          'Spot price arbitrage',
        solarSelfConsumption:   'Solar self-consumption',
        vppFcrReserve:          'VPP / FCR reserve market',
        demandChargeReduction:  'Demand charge reduction',
        gridUpgradeAvoided:     'Grid upgrade avoided (amortised)',
        totalAnnualBenefit:     'Total annual benefit',
        capacityAtYear10:       'Capacity at year 10',
        costPerKwhInstalled:    'Cost per kWh installed',
      },
      cta1: 'Request a BESS Proposal',
      cta2: 'Residential Calculator',
    },
    residential: {
      eyebrow:     'Battery Opportunity Calculator',
      h1:          'What Could a Battery Do for Your Home?',
      description: 'See the recommended battery size for your household, your estimated annual electricity optimisation, potential flexibility revenue, and an indicative installed price range — based on published Finnish market data.',
      tabs:        { quick: 'Quick Estimate', advanced: 'Advanced' },
      faqHeading:  'How are these calculations made?',
      sections: {
        yourSystem:         'Your System',
        recommendedSize:    'Recommended Battery Size',
        annualOptimisation: 'Estimated Annual Electricity Optimisation',
        flexibilityVpp:     'Potential Flexibility / VPP Value',
        capacityTariff:     'Capacity Tariff Saving',
        combinedBenefit:    'Estimated Combined Annual Benefit',
        indicativePrice:    'Indicative Installed Price Range',
        financialDetails:   'Financial Details',
        estimateBands:      'Estimate Bands — stream by stream',
      },
      labels: {
        batteryCapacity:      'Battery capacity',
        inverterPower:        'Inverter power',
        inverterNote:         'Flexibility / VPP revenue scales with inverter power.',
        installedCost:        'Total installed cost (incl. VAT)',
        annualConsumption:    'Annual electricity consumption (kWh)',
        electricityTariff:    'Electricity tariff',
        spotTariff:           'Spot (pörssisähkö)',
        fixedPrice:           'Fixed price',
        fixedTariffNote:      'Fixed-price contracts have no hourly price variation, so battery price-shifting savings are not modelled. A spot contract unlocks the full optimisation value.',
        existingSolar:        'Existing solar panels',
        location:             'Location',
        vppRevenue:           'Include VPP / FCR reserve revenue',
        vppNote:              'Off by default because eligibility is not guaranteed: your battery model must prequalify and an aggregator must operate in your area. Tick to see the conditional revenue estimate.',
        taxCredit:            'Home improvement tax credit (kotitalousvähennys)',
        capacityTariff:       'My DSO charges a capacity / peak-demand tariff',
        capacityTariffNote:   'Only tick this if your network company bills you based on peak power (teholiittymä / tehotariffi).',
        capacityChargeRate:   'Capacity charge (€/kW/month)',
        priceShifting:        'Price-shifting on spot tariff',
        solarSelfConsumption: 'Solar self-consumption improvement',
        estimateRange:        'Estimate range',
        valueStream:          'Value stream',
        lower:                'Lower',
        expected:             'Expected',
        upper:                'Upper',
        totalPerYear:         'Total / yr',
        simplePayback:        'Simple payback (expected)',
        yearRange:            'yrs range',
        tenYearNet:           '10-yr net return (expected)',
        tenYearRoi:           '10-yr ROI (expected)',
        capacityAtYear10:     'Capacity at year 10',
        doNothingCost:        '10-yr extra electricity cost without battery',
      },
      cta1: 'Get Installation Quotes',
      cta2: 'Commercial Calculator',
      cta3: 'C&I Feasibility Engine',
    },
    industrial: {
      eyebrow:     'Industrial BESS Feasibility Engine',
      h1:          'Industrial BESS Feasibility Engine',
      badge1:      '≥1 MW projects',
      badge2:      'Investment Screening — Not a Quotation',
      description: 'Full financial feasibility model for grid-scale battery energy storage projects above 1 MW. Includes NPV, IRR, discounted payback, multi-scenario revenue stacking, degradation modelling, reserve market analysis and optimal sizing. For projects where precision matters.',
      disclaimer:  'All results are indicative screening estimates based on entered assumptions. Actual project economics depend on market prices, network tariffs, reserve clearing, battery performance, dispatch strategy, prequalification outcomes and regulatory changes. Not engineering design or financial advice.',
      faqHeading:  'Accuracy & Methodology',
      sections: {
        archetype:        'Site Archetype (Preliminary Defaults)',
        archetypeBadge:   'Screening only — replaced by your actual data',
        archetypeNote:    'Selecting an archetype pre-fills typical load, tariff and revenue-stream defaults for an Indicative Screening — it never substitutes for actual interval data, which is required for a Procurement-Grade Assessment.',
        screeningNotes:   'screening notes',
        screeningWarning: 'These defaults describe a typical site of this kind, not yours. Edit every value below to match your facility, and upload ~12 months of actual interval data before treating any result as decision-grade.',
        dcSection:        'Data Centre Engineering Inputs',
        dcBadge:          'Advanced / Engineering Review Required',
        dcWarning:        'These inputs govern the hard ring-fencing of protected UPS/resilience capacity before any commercial dispatch claim. Protected kW and kWh are reserved at a hard boundary — never counted as commercial revenue. All values must be confirmed by a qualified power systems or critical-facilities engineer before any investment decision.',
        siteLoad:         'Site & Load',
        batterySystem:    'Battery System',
      },
    },
  },

} as const;

// Deep partial type used by locale files to declare partial translations.
export type DeepPartial<T> = T extends object
  ? { [P in keyof T]?: DeepPartial<T[P]> }
  : T;

/** TypeScript type of the English source — all keys present. */
export type TranslationSchema = typeof en;
export default en;
