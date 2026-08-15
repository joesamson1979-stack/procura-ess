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

  // ── Cookie notice ──────────────────────────────────────────────────────────
  cookie: {
    notice:     'This site uses essential session cookies for authentication and core functionality. No analytics or marketing cookies are used.',
    policyLink: 'Cookie Policy',
    ok:         'OK',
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
        description: 'Procura ESS cookie policy. We use only essential session cookies. No analytics or marketing cookies are deployed on this platform.',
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

} as const;

// Deep partial type used by locale files to declare partial translations.
export type DeepPartial<T> = T extends object
  ? { [P in keyof T]?: DeepPartial<T[P]> }
  : T;

/** TypeScript type of the English source — all keys present. */
export type TranslationSchema = typeof en;
export default en;
