/** Danish (Dansk) — navigation, CTAs, hero, and meta. Body falls back to English. */

const da = {
  nav: {
    solutions:      'Løsninger',
    howItWorks:     'Sådan fungerer det',
    learn:          'Lær mere',
    calculate:      'Beregnere',
    ciFeasibility:  'E&I gennemførlighed',
    forInstallers:  'Til installatører',
    installerLogin: 'Installatørportal',
    myQuotes:       'Mine tilbud',
    getAQuote:      'Anmod om tilbud',
  },

  cookie: {
    notice: 'Dette websted bruger nødvendige sessionscookies til godkendelse og kernefunktionalitet. Ingen analyse- eller marketingcookies anvendes.',
    policyLink: 'Cookiepolitik',
    ok: 'OK',
  },

  footer: {
    tagline: 'Finlands uafhængige markedsplads for batterilagring. Sammenlign energilagringsløsninger og tilbud fra godkendte installatører — for husejere, boligselskaber og erhverv.',
    getQuotes: {
      heading:      'Anmod om tilbud',
      installation: 'Anmod om installationstilbud',
      bess:         'Anmod om et BESS-tilbud',
      howItWorks:   'Sådan fungerer det',
    },
    learn: {
      heading:     'Lær og beregn',
      making:      'Forstå batterilagring',
      residential: 'Boligberegner for tilbagebetaling',
      commercial:  'Erhvervsberegner for tilbagebetaling',
      ci:          'E&I gennemførligheds-screening',
      glossary:    'ESS-ordliste',
    },
    installers: {
      heading:  'Installatører',
      register: 'Registrer dig som installatør',
      portal:   'Installatørportal',
    },
  },

  home: {
    hero: {
      badge:       'Finlands uafhængige BESS-indkøbsplatform',
      h1:          'Uafhængig gennemførligheds-screening og konkurrencepræget udbud af batterilagring i Finland',
      description: 'Screen din BESS-investerings økonomi med vores offentlige gennemførligheds­motor — og udbyd derefter konkurrencepræget via fortrolige lukkede bud fra individuelt verificerede finske installatører. Tilgængeligt for kommercielle, industrielle og private kunder.',
      cta1: 'Foretag en gennemførligheds-screening',
      cta2: 'Anmod om et BESS-tilbud',
    },
    journeys: {
      heading:     'Hvem vi arbejder med',
      description: 'Fra industrielt skaleret BESS-projekter til boliginstallationer — find den vej, der passer til din situation.',
      ci: {
        badge:       'Erhverv & industri',
        title:       'Uafhængigt BESS-udbud',
        description: 'Screen investeringscasen med vores Fingrid-refererede gennemførligheds­motor og gennemfør derefter et konkurrencepræget lukket udbud. Verificerede installatører indgiver fortrolige tilbud — ingen budgiver ser en andens pris.',
        cta:         'Foretag E&I gennemførligheds-screening',
        primary:     '★ Primær anvendelse',
      },
      res: {
        badge:       'Husejere og virksomheder',
        title:       'Anmod om installationstilbud',
        description: 'Fortæl os om din ejendom og dine energimål. Vi matcher dig med individuelt verificerede lokale installatører og administrerer en konkurrencepræget tilbudsproces på dine vegne.',
        cta:         'Anmod om installationstilbud',
      },
      installer: {
        badge:       'Installationsvirksomheder',
        title:       'Bliv en del af vores installatørnetværk',
        description: 'Ansøg om optagelse i vores individuelt verificerede installatørnetværk. Godkendte virksomheder modtager invitationsbaserede projektmuligheder og indgiver lukkede bud via vores sikre portal.',
        cta:         'Registrer dig som installatør',
      },
    },
    ciCallout: {
      badge: 'Offentligt gennemførligheds­værktøj — ingen konto krævet',
      title: 'E&I gennemførligheds-screeningsmotor',
      description: 'Screen investeringscasen uafhængigt, inden du forpligter dig til et udbud. Motoren anvender Fingrids åbne data for FCR-D og FCR-N reservetjenester samt seks forudkonfigurerede anlægsarketyper.',
      bullets: [
        'NPV, IRR og simpel tilbagebetalingstid for Pessimistisk / Basis / Optimistisk scenarier',
        'Fingrid reservetjeneste-indtægtsstack med ærligheds­begrænsninger på delte effektbudgetter',
        'Upload 12 måneders måleintervaldata for investeringskvalitets­nøjagtighed',
        'Alle outputs tydeligt mærket som vejledende screeningsskøn — ikke bankbare tal',
      ],
      stats: [
        { label: 'Anlægsarketyper',         value: '6',       note: 'Supermarked, lager, produktion, datacenter, EV-opladning, lejlighed' },
        { label: 'Modellerede indtægtsstrøm', value: '7+',    note: 'Arbitrage, spidsbelastningsbeskæring, FCR-D Op/Ned, FCR-N, mFRR, VPP, effektafgift' },
        { label: 'Scenarieresultater',       value: '3',       note: 'Pessimistisk, Basis, Optimistisk — alt fra én modelkørsel' },
        { label: 'Markedsdatakilde',         value: 'Fingrid', note: 'CC-BY 4.0 åbne data — provenansperiode vist ved hvert resultat' },
      ],
      cta: 'Åbn E&I gennemførligheds­motor',
    },
    process: {
      heading:     'Sådan fungerer udbudsprocessen',
      description: 'Fra din første gennemførligheds-screening til en færdig, certificeret installation.',
      steps: [
        { number: '01', title: 'Screen økonomien',                description: 'Brug vores offentlige gennemførligheds­motor til at modellere dit anlæg, inden du forpligter dig til noget. Ingen konto krævet på dette tidspunkt.' },
        { number: '02', title: 'Indsend din specifikation',       description: 'Beskriv dit projekt i detaljer — anlæg, mål, tidslinje og relevante måledata.' },
        { number: '03', title: 'Verificerede installatører byder', description: 'Individuelt verificerede installatører udvælges og inviteres til at byde. Hvert tilbud er forseglet og fortroligt.' },
        { number: '04', title: 'Sammenlign, vælg og installer',   description: 'Gennemgå sammenlignelige tilbud og vælg din foretrukne installatør. Vi koordinerer processen til en færdig, certificeret installation.' },
      ],
    },
    standards: {
      heading:     'Vores standarder',
      description: 'Vi holder os selv og hver installatør i netværket op på standarder, vi faktisk kan verificere.',
      pillars: [
        { title: 'Individuel akkrediteringsverifikation', description: 'Hver installatøropsøgning gennemgås individuelt for en gyldig finsk el-entreprenørlicens, Tukes-registrering, dokumenteret ESS-installationserfaring og tilstrækkelig erhvervsansvarsforsikring.' },
        { title: 'Uafhængig af alle producenter',        description: 'Procura ESS er ikke tilknyttet, ejet af eller finansielt incitamenteret af nogen batteriproducent, udstyrsleverandør eller installationsvirksomhed. Vores gennemførligheds­værktøj bruger Fingrid offentlige data under CC-BY 4.0.' },
        { title: 'Forseglet konkurrencepræget udbud',    description: 'Inviterede installatører afgiver tilbud uafhængigt af hinanden. Ingen installatør ser en andens bud, pris eller identitet under udbudsprocessen.' },
      ],
    },
    installerCta: {
      heading:     'Er du en kvalificeret ESS-installatør?',
      description: 'Ansøg om at tilslutte dig vores verificerede netværk og modtag invitationsbaserede BESS-projektmuligheder i hele Finland. Vi håndterer kundeopkøb og -kvalificering — du fokuserer på installationsarbejdet.',
      note:        'Ansøgninger gennemgås individuelt for el-entreprenørlicens, Tukes-registrering, ESS-erfaring og erhvervsansvarsforsikring.',
      cta1:        'Registrer dig som installatør',
      cta2:        'Installatørportal',
    },
  },

  meta: {
    home: {
      title:       'Procura ESS™ — Batterilagringsmarkedsplads · Finland',
      description: 'Finlands uafhængige markedsplads for batterienergilagring. Sammenlign tilbud fra verificerede installatører, screen gennemførlighed med gratis BESS-beregnere og administrer dit udbud.',
    },
    calculators: {
      industrial: {
        title:       'E&I BESS-gennemførligheds-screening — Procura ESS™',
        description: 'Gratis industriel og kommerciel batterilagrings­screeningsværktøj til Finland. Modelér NPV, IRR og tilbagebetaling med Fingrid FCR-D, FCR-N og seks anlægsarketyper.',
      },
      residential: {
        title:       'Boligers batterilagringsberegner — Procura ESS™',
        description: 'Beregn tilbagebetalingstiden og de årlige besparelser for et hjemme­batterilager i Finland.',
      },
      commercial: {
        title:       'Kommerciel batterilagringsberegner — Procura ESS™',
        description: 'Estimér tilbagebetaling og indtægter for et kommercielt batterilager i Finland.',
      },
    },
    knowledge: {
      title:       'Batterilagringsinformations-hub — Procura ESS™',
      description: 'Vejledninger og referencerartikler om batterienergilagring i Finland — dimensionering, kvalitet, nettjenester, EU-sikkerhedsstandarder og ESS-ordliste.',
    },
    rfq: {
      title:       'Anmod om batterilagringstilbud — Procura ESS™',
      description: 'Indsend dine projektoplysninger og modtag konkurrencepræget lukkede bud fra individuelt verificerede finske installatører.',
    },
    rfqSuccess: {
      title:       'Tilbudsanmodning modtaget — Procura ESS™',
      description: 'Din batterilagrings­tilbudsanmodning er modtaget. Vores team gennemgår din projektspecifikation.',
    },
    installer: {
      register: {
        title:       'Registrer dig som BESS-installatør — Procura ESS™',
        description: 'Ansøg om optagelse i Procura ESS verificerede installatørnetværk i Finland.',
      },
      portal: {
        title:       'Installatørportal — Procura ESS™',
        description: 'Procura ESS installatørportal. Administrer dine budinvitationer.',
      },
    },
    legal: {
      privacy: { title: 'Privatlivspolitik — Procura ESS™', description: 'Procura ESS privatlivspolitik og GDPR-databehandling.' },
      terms:   { title: 'Brugsvilkår — Procura ESS™',       description: 'Procura ESS brugsvilkår for platformen.' },
      cookie:  { title: 'Cookiepolitik — Procura ESS™',     description: 'Procura ESS cookiepolitik. Vi bruger kun nødvendige sessionscookies.' },
    },
  },
};

export default da;
