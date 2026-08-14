/** Finnish (Suomi) — full translation for all navigable surfaces. */

const fi = {
  nav: {
    solutions:      'Ratkaisut',
    howItWorks:     'Miten toimii',
    learn:          'Oppiminen',
    calculate:      'Laskurit',
    ciFeasibility:  'T&T-kannattavuus',
    forInstallers:  'Asentajille',
    installerLogin: 'Asentajan kirjautuminen',
    myQuotes:       'Tarjoukseni',
    getAQuote:      'Pyydä tarjous',
  },

  cookie: {
    notice: 'Tämä sivusto käyttää välttämättömiä istuntoevästeita todennukseen ja perustoimintoihin. Analytiikka- tai markkinointievästeitä ei käytetä.',
    policyLink: 'Evästekäytäntö',
    ok: 'OK',
  },

  footer: {
    tagline: 'Suomen riippumaton akkuenergiavarastoinnin hankintapalvelu. Vertaa energiavarastointiratkaisuja ja kilpailutettuja asennustarjouksia — kotitalouksille, taloyhtiöille ja yrityksille.',
    getQuotes: {
      heading:      'Hanki tarjouksia',
      installation: 'Pyydä asennustarjouksia',
      bess:         'Pyydä BESS-tarjous',
      howItWorks:   'Miten se toimii',
    },
    learn: {
      heading:     'Opi ja laske',
      making:      'Ymmärrä akkuenergiavarastointi',
      residential: 'Kotitalouden takaisinmaksulaskuri',
      commercial:  'Yrityksen takaisinmaksulaskuri',
      ci:          'T&T-kannattavuusarvio',
      glossary:    'ESS-sanasto',
    },
    installers: {
      heading:  'Asentajille',
      register: 'Rekisteröidy asentajaksi',
      portal:   'Asentajan portaali',
    },
  },

  home: {
    hero: {
      badge:       'Suomen riippumaton BESS-hankintapalvelu',
      h1:          'Riippumaton kannattavuusarvio ja kilpailutus Suomen akkuenergiavarastoinnille',
      description: 'Arvioi BESS-projektisi taloudellinen kannattavuus julkisella laskurityökalullamme — ja kilpailuta hanke yksilöllisesti varmennettujen suomalaisten asentajien suljetuilla tarjouksilla. Saatavilla kaupallisille, teollisuus- ja kotitalouksien asiakkaille.',
      cta1: 'Tee kannattavuusarvio',
      cta2: 'Pyydä BESS-tarjous',
    },
    journeys: {
      heading:     'Kenelle palvelu sopii',
      description: 'Teollisuusmittakaavan BESS-hankkeista asuinkiinteistöjen asennuksiin — löydä tilanteesi mukainen polku.',
      ci: {
        badge:       'Teollisuus ja yritykset',
        title:       'Riippumaton BESS-kilpailutus',
        description: 'Arvioi investoinnin kannattavuus Fingrid-tiedoilla toimivalla laskurityökalullamme, sitten kilpailuta hanke suljetulla tarjouskilpailulla. Varmennetut asentajat jättävät luottamukselliset tarjouksensa — yksikään tarjoaja ei näe toisen hintaa.',
        cta:         'Tee T&T-kannattavuusarvio',
        primary:     '★ Ensisijainen käyttötapaus',
      },
      res: {
        badge:       'Kotitaloudet ja yritykset',
        title:       'Pyydä asennustarjouksia',
        description: 'Kerro kiinteistöstäsi ja energiatavoitteistasi. Yhdistämme sinut yksilöllisesti varmennettuihin paikallisiin asentajiin ja hallinnoimme kilpailutusprosessin puolestasi — ei velvoitteita, ei ennakkokustannuksia.',
        cta:         'Pyydä asennustarjouksia',
      },
      installer: {
        badge:       'Asennusyritykset',
        title:       'Liity asentajaverkostoomme',
        description: 'Hae yksilöllisesti varmennettuun asentajaverkostoomme. Hyväksytyt yritykset saavat kutsupohjaisia projektimahdollisuuksia ja jättävät suljetut tarjouksensa turvallisen portaalimme kautta — me hoidamme asiakashankinnan ja -arvioinnin.',
        cta:         'Rekisteröidy asentajaksi',
      },
    },
    ciCallout: {
      badge:       'Julkinen laskurityökalu — ei tiliä tarvita',
      title:       'T&T-kannattavuuslaskuri',
      description: 'Arvioi investoinnin kannattavuus ennen kuin sitoudut hankintaan. Laskuri käyttää Fingridin avoimen datan FCR-D- ja FCR-N-reservipalveluiden markkinahintoja, julkaistuja verkkotariffirakentteita sekä kuutta esiasennettua kohdetyyppiä — supermarketeille, varastoille, teollisuudelle, datakeskuksille, sähköautojen latausasemille ja kerrostaloille.',
      bullets: [
        'NPV, IRR ja yksinkertainen takaisinmaksuaika Pessimistinen/Perus/Optimistinen-skenaarioille',
        'Fingridin reservipalvelutulot rehellisyyskontrolleilla yhteisistä tehoresursseista',
        'Lataa 12 kuukauden mittausdata investointilaatuista tarkkuutta varten',
        'Kaikki tulokset merkitty selkeästi arvioiksi — eivät ole rahoituskelpoisia lukuja',
      ],
      stats: [
        { label: 'Kohdetyypit',           value: '6',       note: 'Supermarket, varasto, teollisuus, datakeskus, EV-latausasema, kerrostalo' },
        { label: 'Mallinnettuja tulovirtoja', value: '7+',  note: 'Arbitraasi, huippukulutuksen leikkaus, FCR-D ylös/alas, FCR-N, mFRR, VPP, tehomaksu' },
        { label: 'Skenaariotuloksia',     value: '3',       note: 'Pessimistinen, Perus, Optimistinen — yhdestä laskentaajosta' },
        { label: 'Markkinadatan lähde',   value: 'Fingrid', note: 'CC-BY 4.0 avoin data — provenanssijakso näkyy joka tuloksessa' },
      ],
      cta: 'Avaa T&T-kannattavuuslaskuri',
    },
    process: {
      heading:     'Miten hankintaprosessi toimii',
      description: 'Ensimmäisestä kannattavuusarviosta valmiiseen, sertifioituun asennukseen.',
      steps: [
        { number: '01', title: 'Arvioi kannattavuus',        description: 'Mallinna kohteesi julkisella laskurityökalullamme ennen sitoumuksia. Asuinkiinteistöille täytä lyhyt tarjouspyyntölomake. Tilin luominen ei ole tässä vaiheessa tarpeen.' },
        { number: '02', title: 'Jätä projektikuvaus',        description: 'Kuvaile hankkeesi yksityiskohtaisesti — kohde, tavoitteet, aikataulu ja mahdolliset mittaus- tai tariffi­tiedot. Tiimimme tarkistaa ja pakkaa tarjouspyynnön asentajille.' },
        { number: '03', title: 'Varmennetut asentajat tarjoavat', description: 'Yksilöllisesti varmennetut asentajat valitaan ja kutsutaan tarjoamaan. Jokainen jättää suljetun, luottamuksellisen tarjouksen — yksikään asentaja ei näe toisen hintoja tai henkilöllisyyttä.' },
        { number: '04', title: 'Vertaa, valitse ja asenna',  description: 'Tarkastele vertailukelpoisia tarjouksia ja valitse sopivimmaksi katsomasi asentaja. Koordinoimme prosessin valmiiseen, sertifioituun asennukseen asti.' },
      ],
    },
    standards: {
      heading:     'Toimintaperiaatteemme',
      description: 'Pidämme itsemme ja jokaisen verkostomme asentajan standardeihin, joita pystymme todella valvomaan.',
      pillars: [
        { title: 'Yksilöllinen pätevyyden tarkistus',  description: 'Jokainen asentajahakemus tarkistetaan yksilöllisesti: voimassa oleva suomalainen sähköurakointilupa, Tukes-rekisteröinti, todennettavissa oleva ESS-asennuskokemus ja riittävä ammatillinen vastuuvakuutus. Emme hyväksy hakemuksia automaattisesti.' },
        { title: 'Riippumaton kaikista valmistajista', description: 'Procura ESS ei ole yhteydessä, omistama tai taloudellisesti kannustanut minkään akkuvalmistajan, laitteistotoimittajan tai asennusyrityksen toimesta. Laskurityökalumme käyttää Fingridin julkisesti saatavilla olevaa markkinadataa CC-BY 4.0 -lisenssillä.' },
        { title: 'Suljettu kilpailutus',               description: 'Kutsutut asentajat jättävät tarjouksensa itsenäisesti. Yksikään asentaja ei näe toisen tarjouksen hintaa, sisältöä tai henkilöllisyyttä tarjousprosessin aikana. Hintojen luottamuksellisuus on alustoitu järjestelmätasolla, ei luottamuksen varaan.' },
      ],
    },
    installerCta: {
      heading:     'Oletko pätevä ESS-asentaja?',
      description: 'Hae varmennettuun verkostoomme ja vastaanota kutsupohjaisia BESS-projektimahdollisuuksia ympäri Suomea. Me hoidamme asiakashankinnan ja -arvioinnin — sinä keskityt laadukkaaseen asennustyöhön.',
      note:        'Hakemukset tarkistetaan yksilöllisesti: sähköurakointilupa, Tukes-rekisteröinti, ESS-kokemus ja ammatillinen vastuuvakuutus.',
      cta1:        'Rekisteröidy asentajaksi',
      cta2:        'Asentajan portaali',
    },
  },

  meta: {
    home: {
      title:       'Procura ESS™ — Akkuenergiavarastoinnin hankintapalvelu · Suomi',
      description: 'Suomen riippumaton akkuenergiavarastoinnin hankintapalvelu. Vertaa BESS-tarjouksia, arvioi kannattavuus ilmaisilla laskurityökaluilla ja hallinnoi hankintaasi — kotitalouksille, taloyhtiöille ja yrityksille.',
    },
    calculators: {
      industrial: {
        title:       'T&T BESS-kannattavuusarvio — Procura ESS™',
        description: 'Ilmainen teollisuuden ja kaupallisen akkuvarastoinnin kannattavuuslaskuri Suomeen. Mallinna NPV, IRR ja takaisinmaksuaika — Fingridin FCR-D, FCR-N, huippuleikkaus ja arbitraasi kuudella kohdetyypillä.',
      },
      residential: {
        title:       'Kotitalouden akkuvarastoinnin takaisinmaksulaskuri — Procura ESS™',
        description: 'Laske kotiaккuvarastoinnin takaisinmaksuaika ja vuosisäästöt Suomessa. Omakäyttö, huippuleikkaus, VPP-tulot ja spot-optimointi.',
      },
      commercial: {
        title:       'Kaupallisen akkuvarastoinnin takaisinmaksulaskuri — Procura ESS™',
        description: 'Arvioi kaupallisen akkuvarastointijärjestelmän takaisinmaksu ja tulot Suomessa. Huippukysynnän vähentäminen, omakäyttö, spot-arbitraasi ja reservipalvelut.',
      },
    },
    knowledge: {
      title:       'Akkuvarastoinnin tietopankki — Procura ESS™',
      description: 'Oppaat ja viiteartikkelit akkuenergiavarastoinnista Suomessa — mitoitus, laatu, verkkopalvelut, EU:n turvallisuusstandardit, FCR-D/FCR-N, VPP ja ESS-sanasto.',
    },
    rfq: {
      title:       'Pyydä akkuvarastoinnin tarjouksia — Procura ESS™',
      description: 'Lähetä akkuvarastointiprojektisi tiedot ja vastaanota kilpailullisia suljettuja tarjouksia yksilöllisesti varmennetuilta suomalaisilta asentajilta. Ei velvoitteita, ei ennakkokustannuksia.',
    },
    rfqSuccess: {
      title:       'Tarjouspyyntö vastaanotettu — Procura ESS™',
      description: 'Akkuvarastoinnin tarjouspyyntösi on vastaanotettu. Tiimimme tarkistaa projektisi tiedot ja yhdistää sinut varmennettuihin asentajiin.',
    },
    installer: {
      register: {
        title:       'Rekisteröidy BESS-asentajaksi — Procura ESS™',
        description: 'Hae Procura ESS:n varmennettuun asentajaverkostoon Suomessa. Hyväksytyt yritykset saavat kutsupohjaisia BESS-projektimahdollisuuksia.',
      },
      portal: {
        title:       'Asentajan portaali — Procura ESS™',
        description: 'Procura ESS asentajaportaali. Hallinnoi tarjouskutsuja ja jätä suljettuja tarjouksia akkuvarastointiprojekteista.',
      },
    },
    legal: {
      privacy: {
        title:       'Tietosuojakäytäntö — Procura ESS™',
        description: 'Procura ESS:n tietosuojakäytäntö. Miten keräämme, käsittelemme ja suojelemme henkilötietojasi EU:n yleisen tietosuoja-asetuksen (GDPR) mukaisesti.',
      },
      terms: {
        title:       'Käyttöehdot — Procura ESS™',
        description: 'Procura ESS:n käyttöehdot. Oikeudellinen sopimus, joka säätelee alustan käyttöä asiakkaana, asentajana tai vierailijana.',
      },
      cookie: {
        title:       'Evästekäytäntö — Procura ESS™',
        description: 'Procura ESS:n evästekäytäntö. Käytämme ainoastaan välttämättömiä istuntoevästeita. Analytiikka- tai markkinointievästeitä ei ole käytössä.',
      },
    },
  },
};

export default fi;
