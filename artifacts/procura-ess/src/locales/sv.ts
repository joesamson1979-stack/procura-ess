/** Swedish (Svenska) — navigation, CTAs, and meta. Homepage hero translated; body falls back to English. */

const sv = {
  nav: {
    solutions:      'Lösningar',
    howItWorks:     'Hur det fungerar',
    learn:          'Lär dig',
    calculate:      'Kalkylatorer',
    ciFeasibility:  'N&I-lönsamhet',
    forInstallers:  'För installatörer',
    installerLogin: 'Installatörsportal',
    myQuotes:       'Mina offerter',
    getAQuote:      'Begär offert',
  },

  cookie: {
    notice: 'Den här webbplatsen använder nödvändiga sessionscookies för autentisering och grundläggande funktionalitet. Inga analys- eller marknadsföringscookies används.',
    policyLink: 'Cookiepolicy',
    ok: 'OK',
  },

  footer: {
    tagline: 'Finlands oberoende marknadsplats för batterilagring. Jämför energilagringslösningar och offerter från godkända installatörer — för hushåll, bostadsbolag och företag.',
    getQuotes: {
      heading:      'Begär offerter',
      installation: 'Begär installationsofferter',
      bess:         'Begär ett BESS-anbud',
      howItWorks:   'Hur det fungerar',
    },
    learn: {
      heading:     'Lär dig & beräkna',
      making:      'Förstå batterilagring',
      residential: 'Kalkylator för bostäder',
      commercial:  'Kalkylator för företag',
      ci:          'N&I-lönsamhetsscreening',
      glossary:    'ESS-ordlista',
    },
    installers: {
      heading:  'Installatörer',
      register: 'Registrera dig som installatör',
      portal:   'Installatörsportal',
    },
  },

  home: {
    hero: {
      badge:       'Finlands oberoende BESS-upphandlingsplattform',
      h1:          'Oberoende lönsamhetsscreening och konkurrensutsatt upphandling av batterilagring i Finland',
      description: 'Screena din BESS-investering med vårt publika lönsamhetsverktyg — upphandla sedan konkurrensutsatt via konfidentiella slutna anbud från individuellt verifierade finska installatörer. Tillgängligt för kommersiella, industriella och bostadskunder.',
      cta1: 'Genomför en lönsamhetsscreening',
      cta2: 'Begär ett BESS-anbud',
    },
    journeys: {
      heading:     'Vilka vi arbetar med',
      description: 'Från industriella BESS-projekt till bostadsinstallationer — hitta rätt väg för din situation.',
      ci: {
        badge:       'Näringsliv & industri',
        title:       'Oberoende BESS-upphandling',
        description: 'Screena investeringskalkylen med vårt Fingrid-refererade lönsamhetsverktyg och genomför sedan ett konkurrensutsatt slutet anbudsförfarande. Verifierade installatörer lämnar konfidentiella anbud — ingen anbudsgivare ser en annans pris.',
        cta:         'Genomför N&I-lönsamhetsscreening',
        primary:     '★ Primär användning',
      },
      res: {
        badge:       'Husägare och företag',
        title:       'Begär installationsofferter',
        description: 'Berätta om din fastighet och dina energimål. Vi matchar dig med individuellt verifierade lokala installatörer och hanterar ett konkurrensutsatt offerteringsförfarande — utan förpliktelser eller förskottskostnad.',
        cta:         'Begär installationsofferter',
      },
      installer: {
        badge:       'Installationsföretag',
        title:       'Gå med i vårt installatörsnätverk',
        description: 'Ansök till vårt individuellt verifierade installatörsnätverk. Godkända företag får inbjudningsbaserade projektmöjligheter och lämnar slutna anbud via vår säkra portal.',
        cta:         'Registrera dig som installatör',
      },
    },
    ciCallout: {
      badge: 'Publikt lönsamhetsverktyg — inget konto krävs',
      title: 'N&I-lönsamhetsscreeningverktyg',
      description: 'Screena din investeringskalkyl oberoende innan du förbinder dig till en upphandling. Verktyget använder Fingrid öppen data för FCR-D och FCR-N reservtjänster, publicerade nättariffstrukturer och sex förkonfigurerade arketyper.',
      bullets: [
        'NPV, IRR och enkel återbetalningstid för Pessimistisk / Bas / Optimistisk',
        'Fingrid reservtjänsteintäkter med ärlighetsrestriktioner på delade effektbudgetar',
        'Ladda upp 12 månaders mätdata för investeringskvalitativ noggrannhet',
        'Alla resultat tydligt märkta som indikativa screeninguppskattningar — inte bankbara siffror',
      ],
      stats: [
        { label: 'Webbplatsarketyper',     value: '6',       note: 'Snabbköp, lager, tillverkning, datacenter, EV-laddning, lägenhet' },
        { label: 'Modellerade intäktsströmmar', value: '7+', note: 'Arbitrage, topplastskärning, FCR-D Upp/Ned, FCR-N, mFRR, VPP, effektavgift' },
        { label: 'Scenarioutfall',          value: '3',       note: 'Pessimistisk, Bas, Optimistisk — allt från en enda modellkörning' },
        { label: 'Marknadsdata-källa',      value: 'Fingrid', note: 'CC-BY 4.0 öppen data — provenansperiod visas för varje resultat' },
      ],
      cta: 'Öppna N&I-lönsamhetsverktyget',
    },
    process: {
      heading:     'Hur upphandlingsprocessen fungerar',
      description: 'Från din första lönsamhetsscreening till en slutförd, certifierad installation.',
      steps: [
        { number: '01', title: 'Screena ekonomin',              description: 'Använd vårt publika lönsamhetsverktyg för att modellera din anläggning utan åtaganden. Inget konto krävs i detta steg.' },
        { number: '02', title: 'Lämna din specifikation',       description: 'Beskriv ditt projekt i detalj — anläggning, mål, tidslinje och relevant mätdata. Vårt team granskar och paketerar briefen till installatörerna.' },
        { number: '03', title: 'Verifierade installatörer anbudar', description: 'Individuellt verifierade installatörer väljs ut och bjuds in att offerera. Varje installatör lämnar ett slutet, konfidentiellt anbud.' },
        { number: '04', title: 'Jämför, välj och installera',   description: 'Granska jämförbara anbud och välj din föredragna installatör. Vi koordinerar processen fram till slutförd, certifierad installation.' },
      ],
    },
    standards: {
      heading:     'Våra standarder',
      description: 'Vi håller oss själva och varje installatör i nätverket till standarder vi faktiskt kan verifiera.',
      pillars: [
        { title: 'Individuell behörighetsverifiering', description: 'Varje installatörsansökan granskas individuellt för en giltig finsk elentreprenörslicens, Tukes-registrering, dokumenterad ESS-installationserfarenhet och tillräcklig yrkesansvarsförsäkring.' },
        { title: 'Oberoende av alla tillverkare',      description: 'Procura ESS är inte associerat med, ägt av eller ekonomiskt incitamenterat av någon batteritillverkare, utrustningsleverantör eller installationsbolag. Vår lönsamhetsverktygslåda använder Fingrid öppen data under CC-BY 4.0.' },
        { title: 'Slutet konkurrensutsatt upphandling', description: 'Inbjudna installatörer lämnar anbud oberoende av varandra. Ingen installatör ser en annans bud, pris eller identitet under anbudsprocessen. Priskonfidentialitet upprätthålls av plattformen.' },
      ],
    },
    installerCta: {
      heading:     'Är du en kvalificerad ESS-installatör?',
      description: 'Ansök om att gå med i vårt verifierade nätverk och ta emot inbjudningsbaserade BESS-projektmöjligheter i hela Finland. Vi hanterar kundanskaffning och -kvalificering — du fokuserar på installationsarbetet.',
      note:        'Ansökningar granskas individuellt för elentreprenörslicens, Tukes-registrering, ESS-erfarenhet och yrkesansvarsförsäkring.',
      cta1:        'Registrera dig som installatör',
      cta2:        'Installatörsportal',
    },
  },

  meta: {
    home: {
      title:       'Procura ESS™ — Batterilagringsmarknadsplats · Finland',
      description: 'Finlands oberoende marknadsplats för batterienergilagring. Jämför offerter från verifierade installatörer, screena lönsamhet med gratis BESS-kalkylatorer och hantera din upphandling.',
    },
    calculators: {
      industrial: {
        title:       'N&I BESS-lönsamhetsscreening — Procura ESS™',
        description: 'Gratis industriellt och kommersiellt batterilagringsscreeningverktyg för Finland. Modellera NPV, IRR och återbetalningstid med Fingrid FCR-D, FCR-N och sex anläggningsarketyper.',
      },
      residential: {
        title:       'Bostäders batterilagringskalkylator — Procura ESS™',
        description: 'Beräkna återbetalningstiden och de årliga besparingarna för ett hemmabaserat batterilager i Finland.',
      },
      commercial: {
        title:       'Kommersiell batterilagringskalkylator — Procura ESS™',
        description: 'Uppskatta återbetalningstid och intäkter för ett kommersiellt batterilager i Finland.',
      },
    },
    knowledge: {
      title:       'Batterilagringsinformationscentrum — Procura ESS™',
      description: 'Guider och referensartiklar om batterienergilagring i Finland — dimensionering, kvalitet, grid services, EU-säkerhetsstandarder, FCR-D/FCR-N, VPP och ESS-ordlista.',
    },
    rfq: {
      title:       'Begär batterilagringsofferter — Procura ESS™',
      description: 'Skicka in dina projektuppgifter och ta emot konkurrensutsatta slutna anbud från individuellt verifierade finska installatörer.',
    },
    rfqSuccess: {
      title:       'Offertbegäran mottagen — Procura ESS™',
      description: 'Din batterilagringsbegäran har mottagits. Vårt team granskar din projektspecifikation.',
    },
    installer: {
      register: {
        title:       'Registrera dig som BESS-installatör — Procura ESS™',
        description: 'Ansök om att gå med i Procura ESS verifierade installatörsnätverk i Finland.',
      },
      portal: {
        title:       'Installatörsportal — Procura ESS™',
        description: 'Procura ESS installatörsportal. Hantera dina anbudsinbjudningar.',
      },
    },
    legal: {
      privacy: { title: 'Integritetspolicy — Procura ESS™', description: 'Procura ESS integritetspolicy och hantering av personuppgifter.' },
      terms:   { title: 'Användarvillkor — Procura ESS™',   description: 'Procura ESS användarvillkor för plattformen.' },
      cookie:  { title: 'Cookiepolicy — Procura ESS™',      description: 'Procura ESS cookiepolicy. Vi använder endast nödvändiga sessionscookies.' },
    },
  },
};

export default sv;
