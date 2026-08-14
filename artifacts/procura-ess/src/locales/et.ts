/** Estonian (Eesti) — navigation, CTAs, hero, and meta. Body falls back to English. */

const et = {
  nav: {
    solutions:      'Lahendused',
    howItWorks:     'Kuidas see toimib',
    learn:          'Teabekeskus',
    calculate:      'Kalkulaatorid',
    ciFeasibility:  'Ärisfääri tasuvus',
    forInstallers:  'Paigaldajatele',
    installerLogin: 'Paigaldaja portaal',
    myQuotes:       'Minu pakkumised',
    getAQuote:      'Küsi pakkumist',
  },

  cookie: {
    notice: 'See veebisait kasutab autentimiseks ja põhifunktsioonideks vajalikke seansiküpsiseid. Analüütika- ega turundusküpsiseid ei kasutata.',
    policyLink: 'Küpsisepoliitika',
    ok: 'OK',
  },

  footer: {
    tagline: 'Soome sõltumatu aku­energia­salvestuse turg. Võrdle lahendusi ja sertifitseeritud paigaldajate hinnapakkumisi — kodumajapidamistele, korteriühistutele ja ettevõtetele.',
    getQuotes: {
      heading:      'Küsi pakkumisi',
      installation: 'Küsi paigalduspakkumisi',
      bess:         'Taotle BESS-pakkumist',
      howItWorks:   'Kuidas see toimib',
    },
    learn: {
      heading:     'Õpi ja arvuta',
      making:      'Aku­salvestuse mõistmine',
      residential: 'Elamute tagasimaksekalkulaator',
      commercial:  'Äri tagasimaksekalkulaator',
      ci:          'Ärisfääri tasuvus-screening',
      glossary:    'ESS-sõnastik',
    },
    installers: {
      heading:  'Paigaldajatele',
      register: 'Registreeru paigaldajana',
      portal:   'Paigaldaja portaal',
    },
  },

  home: {
    hero: {
      badge:       'Soome sõltumatu BESS-hankeplatvorm',
      h1:          'Sõltumatu teostatavuse hindamine ja konkurentsipõhine hange Soome akusalvestuse jaoks',
      description: 'Hinda BESS-projekti tasuvust meie avaliku kalkulaatori abil — seejärel korraldage hange konfidentsiaalsete suletud pakkumiste kaudu individuaalselt kontrollitud Soome paigaldajatelt. Saadaval äri-, tööstus- ja eramajapidamiste klientidele.',
      cta1: 'Tee teostatavuse hindamine',
      cta2: 'Taotle BESS-pakkumist',
    },
    journeys: {
      heading:     'Kellele teenus sobib',
      description: 'Tööstusliku mastaabiga BESS-projektidest elamupaigaldisteni — leia oma olukorrale sobiv tee.',
      ci: {
        badge:       'Äri ja tööstus',
        title:       'Sõltumatu BESS-hange',
        description: 'Hinda investeeringu tasuvust Fingrid-andmetega kalkulaatoriga, seejärel korraldage suletud hanke konkurss. Kontrollitud paigaldajad esitavad konfidentsiaalseid pakkumisi — ükski pakkuja ei näe teise hinda.',
        cta:         'Tee ärisfääri tasuvus-screening',
        primary:     '★ Esmane kasutusjuhtum',
      },
      res: {
        badge:       'Kodumajapidamised ja ettevõtted',
        title:       'Küsi paigalduspakkumisi',
        description: 'Räägi meile oma kinnistust ja energiaeesmärkidest. Sobitame sind individuaalselt kontrollitud kohalike paigaldajatega ja haldame konkurentsipõhist pakkumisprotsessi sinu nimel.',
        cta:         'Küsi paigalduspakkumisi',
      },
      installer: {
        badge:       'Paigaldusettevõtted',
        title:       'Liitu meie paigaldajate võrgustikuga',
        description: 'Kandideeri meie individuaalselt kontrollitud paigaldajate võrgustikku. Heakskiidetud ettevõtted saavad kutsel põhinevaid projektivõimalusi ja esitavad suletud pakkumisi turvalise portaali kaudu.',
        cta:         'Registreeru paigaldajana',
      },
    },
    ciCallout: {
      badge: 'Avalik tasuvuskalkulaator — kontot pole vaja',
      title: 'Ärisfääri tasuvuse hindamise mootor',
      description: 'Hinda investeeringu tasuvust sõltumatult enne hanke alustamist. Mootor kasutab Fingrid avaliku andmete FCR-D ja FCR-N reservteenuste turguhindu ning kuut eelkonfigureeritud asukohaarhetüüpi.',
      bullets: [
        'NPV, IRR ja lihtne tagasimakseperiood Pessimistlik/Alus/Optimistlik stsenaariumite jaoks',
        'Fingrid reservteenuste tuluvoog aususe piirangutega jagatud võimsuseelarvetele',
        'Laadi üles 12 kuu mõõtmisandmed investeerimiskvaliteedi täpsuse saavutamiseks',
        'Kõik tulemused selgelt märgitud orienteerivate hinnangutena — mitte pangandatavatele vastavad arvud',
      ],
      stats: [
        { label: 'Asukohaarheetüübid',        value: '6',       note: 'Supermarket, ladu, tootmine, andmekeskus, EV-laadimisjaam, kortermaja' },
        { label: 'Modelleeritud tuluvood',     value: '7+',      note: 'Arbitraaž, tiputarbimise vähendamine, FCR-D üles/alla, FCR-N, mFRR, VPP, võimsusmaks' },
        { label: 'Stsenaariumite väljundid',   value: '3',       note: 'Pessimistlik, Alus, Optimistlik — kõik ühest mudeli käivitusest' },
        { label: 'Turuandmete allikas',        value: 'Fingrid', note: 'CC-BY 4.0 avatud andmed — igal tulemusel näidatakse provenants-periood' },
      ],
      cta: 'Ava ärisfääri tasuvuskalkulaator',
    },
    process: {
      heading:     'Kuidas hankeprotsess toimib',
      description: 'Esimesest teostatavuse hindamisest valmis, sertifitseeritud paigalduseni.',
      steps: [
        { number: '01', title: 'Hinda tasuvust',                  description: 'Kasuta meie avalikku kalkulaatorit asukoha modelleerimiseks ilma kohustusi võtmata. Elamute jaoks täida lühike pakkumissoovi vorm.' },
        { number: '02', title: 'Esita spetsifikatsioon',          description: 'Kirjelda projekti üksikasjalikult — asukoht, eesmärgid, ajakava ja asjakohased mõõtmisandmed.' },
        { number: '03', title: 'Kontrollitud paigaldajad pakuvad', description: 'Individuaalselt kontrollitud paigaldajad valitakse ja kutsutakse pakkuma. Iga paigaldaja esitab suletud konfidentsiaalse pakkumise.' },
        { number: '04', title: 'Võrdle, vali ja paigalda',        description: 'Vaata läbi võrreldavad pakkumised ja vali eelistatud paigaldaja. Koordineerime protsessi valmis sertifitseeritud paigalduseni.' },
      ],
    },
    standards: {
      heading:     'Meie standardid',
      description: 'Peame end ja iga võrgustiku paigaldajat standardite järgi, mida suudame tegelikult kontrollida.',
      pillars: [
        { title: 'Individuaalne pädevuse kontroll',    description: 'Iga paigaldajataotlus vaadatakse individuaalselt läbi: kehtiv Soome elektriettevõtjaluba, Tukesi registreerimine, tõendatav ESS-paigalduskogemus ja piisav kutsevastutuskindlustus.' },
        { title: 'Kõigist tootjatest sõltumatu',      description: 'Procura ESS ei ole seotud, omatav ega rahalise stiimuliga ühegi akutootja, seadmete tarnija ega paigaldusettevõttega. Meie tasuvusvahendid kasutavad Fingrid avalikke andmeid CC-BY 4.0 litsentsi alusel.' },
        { title: 'Suletud konkurentsipõhine hange',   description: 'Kutsutud paigaldajad esitavad pakkumisi iseseisvalt. Ükski paigaldaja ei näe teise pakkumist, hinda ega identiteeti hankeprotsessi ajal.' },
      ],
    },
    installerCta: {
      heading:     'Kas oled kvalifitseeritud ESS-paigaldaja?',
      description: 'Kandideeri meie kontrollitud võrgustikku ja saa kutsel põhinevaid BESS-projektivõimalusi üle Soome. Haldame kliendihanget ja -kvalifikatsiooni — sina fookused kvaliteetsel paigaldustööl.',
      note:        'Taotlused vaadatakse individuaalselt läbi: elektriettevõtjaluba, Tukesi registreerimine, ESS-kogemus ja kutsvastutuskindlustus.',
      cta1:        'Registreeru paigaldajana',
      cta2:        'Paigaldaja portaal',
    },
  },

  meta: {
    home: {
      title:       'Procura ESS™ — Akusalvestuse turg · Soome',
      description: 'Soome sõltumatu aku­energia­salvestuse turg. Võrdle BESS-pakkumisi, hinda tasuvust tasuta kalkulaatoritega ja halda oma hanget.',
    },
    calculators: {
      industrial: {
        title:       'Ärisfääri BESS-tasuvuse hindamine — Procura ESS™',
        description: 'Tasuta tööstuslik ja äriline akusalvestuse tasuvuskalkulaator Soome jaoks. Modelleeri NPV, IRR ja tagasimakseperiood kuue asukohaarhetüübiga.',
      },
      residential: {
        title:       'Elamute akusalvestuse tagasimaksekalkulaator — Procura ESS™',
        description: 'Arvuta koduakusalvestuse tagasimakseperiood ja aastased säästud Soomes.',
      },
      commercial: {
        title:       'Ärilise akusalvestuse tagasimaksekalkulaator — Procura ESS™',
        description: 'Hinda ärilise akusalvestuse tagasimaksu ja tulusid Soomes.',
      },
    },
    knowledge: {
      title:       'Akusalvestuse teabekeskus — Procura ESS™',
      description: 'Juhendid ja viiteartiklid aku­energia­salvestuse kohta Soomes — suuruse määramine, kvaliteet, võrguteenused, EL ohutusstandardid ja ESS-sõnastik.',
    },
    rfq: {
      title:       'Küsi akusalvestuse pakkumisi — Procura ESS™',
      description: 'Esita oma projekti andmed ja saa konkurentsipõhiseid suletud pakkumisi individuaalselt kontrollitud Soome paigaldajatelt.',
    },
    rfqSuccess: {
      title:       'Pakkumistaotlus vastu võetud — Procura ESS™',
      description: 'Teie akusalvestuse pakkumistaotlus on vastu võetud. Meie meeskond vaatab teie projekti spetsifikatsiooni läbi.',
    },
    installer: {
      register: {
        title:       'Registreeru BESS-paigaldajana — Procura ESS™',
        description: 'Kandideeri Procura ESS kontrollitud paigaldajate võrgustikku Soomes.',
      },
      portal: {
        title:       'Paigaldaja portaal — Procura ESS™',
        description: 'Procura ESS paigaldaja portaal. Halda oma pakkumiskutseid.',
      },
    },
    legal: {
      privacy: { title: 'Privaatsuspoliitika — Procura ESS™',  description: 'Procura ESS andmekaitsepõhimõtted vastavalt ELi GDPR-ile.' },
      terms:   { title: 'Kasutustingimused — Procura ESS™',    description: 'Procura ESS kasutustingimused.' },
      cookie:  { title: 'Küpsisepoliitika — Procura ESS™',     description: 'Procura ESS küpsisepoliitika. Kasutame ainult vajalikke seansiküpsiseid.' },
    },
  },
};

export default et;
