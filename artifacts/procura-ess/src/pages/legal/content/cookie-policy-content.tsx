interface Props { locale: string }

export function CookiePolicyContent({ locale }: Props) {
  if (locale === "fi") return <CookieFi />;
  if (locale === "sv") return <CookieSv />;
  if (locale === "et") return <CookieEt />;
  if (locale === "da") return <CookieDa />;
  return <CookieEn />;
}

/* ─── English ────────────────────────────────────────────────────────────────── */
function CookieEn() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. What Are Cookies?</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Cookies are small text files stored on your device when you visit a website.
          They help websites remember your preferences and maintain your session.
          Some are set by us; others by third-party services we integrate.
          We also use browser <strong>localStorage</strong> for some preferences — these
          are never transmitted to a server.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Cookies We Always Set (Necessary)</h2>
        <p className="text-muted-foreground text-sm mb-4">
          The following cookies are strictly necessary for the service to function. They
          do not require your consent under the Finnish Act on Electronic Communications
          Services (917/2014, implementing the ePrivacy Directive 2002/58/EC).
        </p>
        <CookieTable />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Analytics Cookies — Google Analytics 4 (Consent Required)</h2>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          With your explicit consent, we use <strong>Google Analytics 4 (GA4)</strong>{" "}
          with measurement ID <code className="font-mono text-xs bg-muted px-1 rounded">G-HQN9RQ0RBW</code> to
          understand how visitors use Procura ESS — which pages are visited, how users navigate,
          and which calculator features are used most.
        </p>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          <strong>Google Analytics 4 is NOT loaded until you explicitly accept analytics.</strong>{" "}
          We implement Google's <em>Consent Mode v2</em>, which starts with all analytics storage
          signals denied and only activates them after you grant consent.
        </p>
        <GA4Table />
        <GA4LegalBasis locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Local Storage (Not Cookies)</h2>
        <LocalStorageTable locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Cookies We Do Not Set</h2>
        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
          <li>No Google Ads, remarketing, or conversion tracking cookies</li>
          <li>No ad personalisation or audience targeting</li>
          <li>No social media tracking pixels (Facebook, LinkedIn, etc.)</li>
          <li>No third-party marketing or profiling cookies</li>
          <li>No cross-site tracking cookies</li>
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Your Rights &amp; How to Manage Consent</h2>
        <p className="text-muted-foreground text-sm leading-relaxed mb-3">
          You can accept or reject analytics at any time via the cookie banner, the
          Manage preferences link in the footer, or the button on this page.
        </p>
        <p className="text-muted-foreground text-xs mt-3 leading-relaxed">
          If you withdraw consent, analytics storage is denied via Google Consent Mode v2.
          Previously collected aggregate statistics are anonymised and not linked to you individually.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Browser-Level Controls</h2>
        <BrowserLinks />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Changes to This Policy</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          If we add new analytics tools or change how we use cookies, we will update this page.
          Where required by law, we will seek fresh consent before activating any new non-essential cookies.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Contact</h2>
        <p className="text-muted-foreground text-sm">
          Cookie and privacy questions:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Finnish ────────────────────────────────────────────────────────────────── */
function CookieFi() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Mitä evästeet ovat?</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Evästeet ovat pieniä tekstitiedostoja, jotka tallennetaan laitteellesi sivustolle
          vieraillessasi. Ne auttavat sivustoja muistamaan asetuksesi ja ylläpitämään istuntoasi.
          Osa evästeistä on meidän asettamiamme, osa kolmansien osapuolten palvelujen asettamia.
          Käytämme myös selaimen <strong>localStorage</strong>-tallennusta joihinkin asetuksiin —
          näitä ei koskaan lähetetä palvelimelle.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Aina asettamamme evästeet (välttämättömät)</h2>
        <p className="text-muted-foreground text-sm mb-4">
          Seuraavat evästeet ovat välttämättömiä palvelun toiminnan kannalta. Ne eivät edellytä
          suostumustasi sähköisen viestinnän palveluista annetun lain (917/2014) nojalla
          (implementoi sähköisen viestinnän tietosuojadirektiivin 2002/58/EC).
        </p>
        <CookieTable />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Analytiikkaevästeet — Google Analytics 4 (edellyttää suostumusta)</h2>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          Nimenomaisella suostumuksellasi käytämme <strong>Google Analytics 4 (GA4)</strong> -palvelua
          mittaustunnisteella <code className="font-mono text-xs bg-muted px-1 rounded">G-HQN9RQ0RBW</code>{" "}
          ymmärtääksemme, miten kävijät käyttävät Procura ESS -palvelua — mitä sivuja vieraillaan,
          miten käyttäjät navigoivat, ja mitä laskuri- tai työkaluominaisuuksia käytetään eniten.
        </p>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          <strong>Google Analytics 4 ei lataudu ennen kuin hyväksyt analytiikan nimenomaisesti.</strong>{" "}
          Käytämme Googlen <em>Consent Mode v2</em> -tilaa, joka aloittaa kaikki analytiikkasignaalit
          kiellettynä ja aktivoi ne vasta suostumuksesi jälkeen.
        </p>
        <GA4Table />
        <GA4LegalBasis locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Paikallinen tallennus (ei evästeitä)</h2>
        <LocalStorageTable locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Evästeet, joita emme aseta</h2>
        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
          <li>Ei Google Ads-, uudelleenmarkkinointi- tai konversioseurantaevästeitä</li>
          <li>Ei mainosten personointia tai kohdentamista</li>
          <li>Ei sosiaalisen median seurantapikseleitä (Facebook, LinkedIn jne.)</li>
          <li>Ei kolmansien osapuolten markkinointi- tai profilointievästeitä</li>
          <li>Ei sivustojen välistä seurantaa</li>
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Oikeutesi ja suostumuksen hallinta</h2>
        <p className="text-muted-foreground text-sm leading-relaxed mb-3">
          Voit hyväksyä tai hylätä analytiikan milloin tahansa evästebannerin, alatunnisteessa
          olevan Hallitse asetuksia -linkin tai tällä sivulla olevan painikkeen kautta.
        </p>
        <p className="text-muted-foreground text-xs mt-3 leading-relaxed">
          Jos peruutat suostumuksesi, analytiikan tallennus kielletään Google Consent Mode v2
          -tilan kautta. Aiemmin kerätyt tilastot ovat anonymisoituja eivätkä ole yhdistettävissä sinuun henkilökohtaisesti.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Selaimen tason asetukset</h2>
        <BrowserLinks />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Muutokset tähän käytäntöön</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Jos lisäämme uusia analytiikkatyökaluja tai muutamme evästeiden käyttöä, päivitämme tätä sivua.
          Uusien ei-välttämättömien evästeiden aktivoinnista pyydämme uuden suostumuksen lain vaatiessa.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Yhteystiedot</h2>
        <p className="text-muted-foreground text-sm">
          Evästeitä ja tietosuojaa koskevat kysymykset:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Swedish ────────────────────────────────────────────────────────────────── */
function CookieSv() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Vad är cookies?</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Cookies är små textfiler som lagras på din enhet när du besöker en webbplats.
          De hjälper webbplatser att komma ihåg dina inställningar och upprätthålla din session.
          En del sätts av oss, andra av tredjepartstjänster vi använder.
          Vi använder även webbläsarens <strong>localStorage</strong> för vissa inställningar —
          dessa skickas aldrig till en server.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Cookies vi alltid anger (nödvändiga)</h2>
        <p className="text-muted-foreground text-sm mb-4">
          Följande cookies är strikt nödvändiga för att tjänsten ska fungera. De kräver inte
          ditt samtycke enligt finsk lag om elektroniska kommunikationstjänster (917/2014).
        </p>
        <CookieTable />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Analyticscookies — Google Analytics 4 (kräver samtycke)</h2>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          Med ditt uttryckliga samtycke använder vi <strong>Google Analytics 4 (GA4)</strong>{" "}
          med mätnings-ID <code className="font-mono text-xs bg-muted px-1 rounded">G-HQN9RQ0RBW</code>{" "}
          för att förstå hur besökare använder Procura ESS — vilka sidor besöks, hur användare
          navigerar och vilka kalkylator- eller verktygsfunktioner som används mest.
        </p>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          <strong>Google Analytics 4 laddas INTE förrän du uttryckligen accepterar analytics.</strong>{" "}
          Vi implementerar Googles <em>Consent Mode v2</em>, som inleder med alla analyticssignaler
          nekade och aktiverar dem först efter att du gett ditt samtycke.
        </p>
        <GA4Table />
        <GA4LegalBasis locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Lokal lagring (inte cookies)</h2>
        <LocalStorageTable locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Cookies vi inte anger</h2>
        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
          <li>Inga Google Ads-, remarketing- eller konverteringsspårningscookies</li>
          <li>Ingen annonspersonalisering eller målgruppsanpassning</li>
          <li>Inga spårningspixlar från sociala medier (Facebook, LinkedIn m.fl.)</li>
          <li>Inga tredjeparts marknadsförings- eller profilerings-cookies</li>
          <li>Inga cookies för spårning mellan webbplatser</li>
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Dina rättigheter och hantering av samtycke</h2>
        <p className="text-muted-foreground text-sm leading-relaxed mb-3">
          Du kan acceptera eller avvisa analytics när som helst via cookie-bannern, länken
          Hantera inställningar i sidfoten eller knappen på den här sidan.
        </p>
        <p className="text-muted-foreground text-xs mt-3 leading-relaxed">
          Om du återkallar samtycke nekas analyticslagring via Google Consent Mode v2.
          Tidigare insamlad aggregerad statistik är anonymiserad och kan inte kopplas till dig personligen.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Webbläsarkontroller</h2>
        <BrowserLinks />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Ändringar av denna policy</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Om vi lägger till nya analysverktyg eller ändrar hur vi använder cookies uppdaterar vi
          den här sidan. Där lag kräver det kommer vi att begära nytt samtycke innan vi aktiverar
          nya icke-nödvändiga cookies.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          Frågor om cookies och integritet:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Estonian ───────────────────────────────────────────────────────────────── */
function CookieEt() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Mis on küpsised?</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Küpsised on väikesed tekstifailid, mis salvestatakse teie seadmesse veebisaidi
          külastamisel. Need aitavad veebisaitidel meeles pidada teie eelistusi ja säilitada
          seanssi. Mõned küpsised pärinevad meilt, teised kolmandatest teenustest.
          Kasutame ka brauseri <strong>localStorage</strong> mõnede eelistuste jaoks —
          neid ei edastata kunagi serverile.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Küpsised, mida alati seame (vajalikud)</h2>
        <p className="text-muted-foreground text-sm mb-4">
          Järgmised küpsised on teenuse toimimiseks hädavajalikud. Need ei nõua teie nõusolekut
          Soome elektroonilise side teenuste seaduse (917/2014) kohaselt.
        </p>
        <CookieTable />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Analüütikaküpsised — Google Analytics 4 (nõuab nõusolekut)</h2>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          Teie sõnaselge nõusolekul kasutame <strong>Google Analytics 4 (GA4)</strong>{" "}
          mõõtmistunnusega <code className="font-mono text-xs bg-muted px-1 rounded">G-HQN9RQ0RBW</code>,{" "}
          et mõista, kuidas külastajad Procura ESS-i kasutavad — milliseid lehti külastatakse,
          kuidas navigeeritakse ja milliseid kalkulaatori funktsioone kasutatakse kõige rohkem.
        </p>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          <strong>Google Analytics 4 ei laadita enne, kui te analüütika sõnaselgelt aktsepteerite.</strong>{" "}
          Kasutame Google <em>Consent Mode v2</em>, mis alustab kõigi analüütikasignaalide keelamisega
          ning aktiveerib need alles pärast nõusoleku andmist.
        </p>
        <GA4Table />
        <GA4LegalBasis locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Kohalik salvestus (mitte küpsised)</h2>
        <LocalStorageTable locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Küpsised, mida me ei sea</h2>
        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
          <li>Ei Google Ads, remarketing ega konversiooni jälgimise küpsiseid</li>
          <li>Ei reklaami personaliseerimist ega sihtrühma kohandamist</li>
          <li>Ei sotsiaalmeedia jälgimispiksleid (Facebook, LinkedIn jne)</li>
          <li>Ei kolmandate osapoolte turundus- ega profileerimisküpsiseid</li>
          <li>Ei saitidevahelisi jälgimisküpsiseid</li>
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Teie õigused ja nõusoleku haldamine</h2>
        <p className="text-muted-foreground text-sm leading-relaxed mb-3">
          Saate analüütika igal ajal aktsepteerida või tagasi lükata küpsisebänneri, jaluses
          oleva Halda eelistusi lingi või sellel lehel oleva nupu kaudu.
        </p>
        <p className="text-muted-foreground text-xs mt-3 leading-relaxed">
          Nõusoleku tagasivõtmisel keelatakse analüütika salvestamine Google Consent Mode v2 kaudu.
          Varem kogutud koondstatistika on anonüümne ega ole seotud teiega isiklikult.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Brauseri taseme juhtelemendid</h2>
        <BrowserLinks />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Muudatused selles poliitikas</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Kui lisame uusi analüütikavahendeid või muudame küpsiste kasutamist, uuendame seda lehte.
          Seaduse nõudel küsime enne uute mittevajalike küpsiste aktiveerimist uut nõusolekut.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          Küpsiste ja privaatsusega seotud küsimused:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Danish ─────────────────────────────────────────────────────────────────── */
function CookieDa() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Hvad er cookies?</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Cookies er små tekstfiler, der gemmes på din enhed, når du besøger et websted.
          De hjælper websteder med at huske dine præferencer og opretholde din session.
          Nogle sættes af os, andre af tredjepartstjenester. Vi bruger også browserens{" "}
          <strong>localStorage</strong> til visse præferencer — disse overføres aldrig til en server.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Cookies vi altid sætter (nødvendige)</h2>
        <p className="text-muted-foreground text-sm mb-4">
          Følgende cookies er strengt nødvendige for, at tjenesten kan fungere. De kræver ikke
          dit samtykke i henhold til finsk lov om elektroniske kommunikationstjenester (917/2014).
        </p>
        <CookieTable />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Analytics-cookies — Google Analytics 4 (kræver samtykke)</h2>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          Med dit udtrykkelige samtykke bruger vi <strong>Google Analytics 4 (GA4)</strong>{" "}
          med målings-ID <code className="font-mono text-xs bg-muted px-1 rounded">G-HQN9RQ0RBW</code>{" "}
          for at forstå, hvordan besøgende bruger Procura ESS — hvilke sider der besøges, hvordan
          brugerne navigerer, og hvilke kalkulator-funktioner der bruges mest.
        </p>
        <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
          <strong>Google Analytics 4 indlæses IKKE, før du udtrykkeligt accepterer analytics.</strong>{" "}
          Vi implementerer Googles <em>Consent Mode v2</em>, der starter med alle analytics-signaler
          afvist og kun aktiverer dem, efter du har givet samtykke.
        </p>
        <GA4Table />
        <GA4LegalBasis locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Lokal lagring (ikke cookies)</h2>
        <LocalStorageTable locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Cookies vi ikke sætter</h2>
        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
          <li>Ingen Google Ads-, remarketing- eller konverteringssporingscookies</li>
          <li>Ingen annoncepersonalisering eller målretning</li>
          <li>Ingen sporings-pixels fra sociale medier (Facebook, LinkedIn osv.)</li>
          <li>Ingen tredjeparts markedsførings- eller profileringscookies</li>
          <li>Ingen cookies til sporing på tværs af websteder</li>
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Dine rettigheder og samtykkestyring</h2>
        <p className="text-muted-foreground text-sm leading-relaxed mb-3">
          Du kan til enhver tid acceptere eller afvise analytics via cookie-banneret, linket
          Administrer præferencer i sidefoden eller knappen på denne side.
        </p>
        <p className="text-muted-foreground text-xs mt-3 leading-relaxed">
          Hvis du trækker samtykket tilbage, afvises analyticslagring via Google Consent Mode v2.
          Tidligere indsamlet aggregeret statistik er anonymiseret og ikke knyttet til dig personligt.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Browserkontroller</h2>
        <BrowserLinks />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Ændringer til denne politik</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Hvis vi tilføjer nye analyseværktøjer eller ændrer vores brug af cookies, opdaterer vi
          denne side. Hvor loven kræver det, indhenter vi nyt samtykke, inden vi aktiverer nye
          ikke-nødvendige cookies.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          Spørgsmål om cookies og privatliv:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Shared sub-components (locale-independent structure, locale-specific labels) ── */

function CookieTable() {
  return (
    <div className="space-y-4">
      <div className="border border-border rounded-xl overflow-hidden">
        <div className="bg-muted/40 px-4 py-2 border-b border-border">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Authentication Cookies (session)</span>
        </div>
        <div className="p-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
            <div>
              <p className="font-medium font-mono text-xs">session</p>
              <p className="text-muted-foreground text-xs mt-0.5">Signed session token (HttpOnly)</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs"><strong>Duration:</strong> Session</p>
              <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Procura ESS™</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">
                <strong>Purpose:</strong> Maintains your signed-in state in the customer or installer portal.
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="border border-border rounded-xl overflow-hidden">
        <div className="bg-muted/40 px-4 py-2 border-b border-border">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">UI State</span>
        </div>
        <div className="p-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
            <div>
              <p className="font-medium font-mono text-xs">sidebar:state</p>
              <p className="text-muted-foreground text-xs mt-0.5">Admin sidebar preference</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs"><strong>Duration:</strong> 7 days</p>
              <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Procura ESS™</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">
                <strong>Purpose:</strong> Remembers admin sidebar open/closed state.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function GA4Table() {
  return (
    <div className="border border-border rounded-xl overflow-hidden mb-4">
      <div className="bg-muted/40 px-4 py-2 border-b border-border">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Google Analytics 4 (only set after consent)</span>
      </div>
      <div className="p-4 space-y-3 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
          <div>
            <p className="font-medium font-mono text-xs">_ga</p>
            <p className="text-muted-foreground text-xs mt-0.5">GA4 client identifier</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs"><strong>Duration:</strong> 2 years</p>
            <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Google LLC</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">
              <strong>Purpose:</strong> Distinguishes unique visitors. Does not identify individuals.
            </p>
          </div>
        </div>
        <div className="border-t border-border/50 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
          <div>
            <p className="font-medium font-mono text-xs">_ga_HQN9RQ0RBW</p>
            <p className="text-muted-foreground text-xs mt-0.5">GA4 session state</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs"><strong>Duration:</strong> 2 years</p>
            <p className="text-muted-foreground text-xs"><strong>Provider:</strong> Google LLC</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">
              <strong>Purpose:</strong> Maintains session state and page-view counts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function GA4LegalBasis({ locale }: { locale: string }) {
  const texts: Record<string, { basis: string; collect: string; never: string; processor: string }> = {
    en: {
      basis: "Legal basis: Consent (GDPR Art. 6(1)(a) / ePrivacy Directive Art. 5(3)).",
      collect: "What we collect: Page URLs (no query strings with personal data), browser/device type, country-level location, session duration, and non-PII funnel events.",
      never: "What we never send: Email addresses, names, company names, form field content, or any other personal data.",
      processor: "Data processor: Google LLC, USA. Processed under EU Standard Contractual Clauses.",
    },
    fi: {
      basis: "Oikeusperuste: Suostumus (GDPR 6 art. 1 kohta a / sähköisen viestinnän tietosuojadirektiivi 5 art. 3 kohta).",
      collect: "Keräämme: sivujen URL-osoitteet (ilman henkilötietoja sisältäviä kyselymerkkijonoja), selaimen/laitteen tyyppi, maan tason sijainti, istunnon kesto ja ei-henkilökohtaiset suppiloitapahtumat.",
      never: "Emme koskaan lähetä: sähköpostiosoitteita, nimiä, yritysnimiä, lomakekentän sisältöä tai muita henkilötietoja.",
      processor: "Tietojen käsittelijä: Google LLC, Yhdysvallat. Käsittely EU:n vakiosopimuslausekkeiden nojalla.",
    },
    sv: {
      basis: "Rättslig grund: Samtycke (GDPR art. 6.1 a / ePrivacy-direktivet art. 5.3).",
      collect: "Vad vi samlar in: Sid-URL:er (inga frågesträngar med personuppgifter), webbläsar-/enhetstyp, platsinformation på landsnivå, sessionslängd och icke-PII-händelser.",
      never: "Vad vi aldrig skickar: E-postadresser, namn, företagsnamn, formulärinnehåll eller andra personuppgifter.",
      processor: "Personuppgiftsbiträde: Google LLC, USA. Behandlas enligt EU:s standardavtalsklausuler.",
    },
    et: {
      basis: "Õiguslik alus: Nõusolek (GDPR art 6(1)(a) / ePrivacy direktiiv art 5(3)).",
      collect: "Kogume: lehekülje URL-id (ilma isikuandmeid sisaldavate päringustringideta), brauseri/seadme tüüp, riigi taseme asukoht, seansi kestus ja mitte-isiklikud lehtritapahtumed.",
      never: "Ei saada kunagi: e-posti aadresse, nimesid, ärinimesid, vormivälja sisu ega muid isikuandmeid.",
      processor: "Andmetöötleja: Google LLC, USA. Töötlemine ELi standardlepingutingimuste alusel.",
    },
    da: {
      basis: "Retsgrundlag: Samtykke (GDPR art. 6(1)(a) / ePrivacy-direktivet art. 5(3)).",
      collect: "Hvad vi indsamler: Side-URL'er (ingen forespørgselsstrenge med persondata), browser-/enhedstype, placering på landsniveau, sessionsvarighed og ikke-PII-hændelses-tragtdata.",
      never: "Hvad vi aldrig sender: E-mailadresser, navne, firmanavne, formularfeltindhold eller andre persondata.",
      processor: "Databehandler: Google LLC, USA. Behandlet under EU's standardkontraktbestemmelser.",
    },
  };
  const c = texts[locale] ?? texts.en;
  return (
    <div className="mt-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-3 text-xs text-green-800 dark:text-green-300 space-y-1.5">
      <p><strong>{c.basis}</strong></p>
      <p>{c.collect}</p>
      <p>{c.never}</p>
      <p>{c.processor}</p>
    </div>
  );
}

function LocalStorageTable({ locale }: { locale: string }) {
  const labels: Record<string, { intro: string; consent: string; draft: string; snap: string }> = {
    en: {
      intro: "We use browser localStorage for the following. These are not cookies and are never transmitted to our servers or to Google.",
      consent: `Stores your analytics consent choice (\u201cgranted\u201d or \u201crejected\u201d) so we do not ask again on subsequent visits.`,
      draft: "Stores your unfinished quote request form data locally so you can resume it later. Cleared when you submit.",
      snap: "Stores calculator results temporarily to pre-fill a connected quote request form. Cleared once used.",
    },
    fi: {
      intro: "Käytämme selaimen localStorage-tallennusta seuraaviin tarkoituksiin. Nämä eivät ole evästeitä eikä niitä lähetetä palvelimillemme tai Googlelle.",
      consent: `Tallentaa analytiikkasuostumuksesi valinnan (\u201cmyönnetty\u201d tai \u201chylätty\u201d), jotta emme kysy uudelleen seuraavilla vierailuilla.`,
      draft: "Tallentaa keskeneräisen tarjouspyyntölomakkeen tiedot paikallisesti, jotta voit jatkaa myöhemmin. Poistetaan lähettämisen jälkeen.",
      snap: "Tallentaa laskurin tulokset väliaikaisesti tarjouspyyntölomakkeen esitäyttöä varten. Poistetaan käytön jälkeen.",
    },
    sv: {
      intro: "Vi använder webbläsarens localStorage för följande. Dessa är inte cookies och skickas aldrig till våra servrar eller till Google.",
      consent: `Lagrar ditt val av analyssamtycke (\u201cbeviljat\u201d eller \u201cavvisat\u201d) så att vi inte frågar igen vid efterföljande besök.`,
      draft: "Lagrar dina oavslutade offertformulärdata lokalt så att du kan fortsätta senare. Rensas när du skickar.",
      snap: "Lagrar kalkylatorresultat tillfälligt för att förfylla ett anslutet offertformulär. Rensas efter användning.",
    },
    et: {
      intro: "Kasutame brauseri localStorage-i järgmistel eesmärkidel. Need ei ole küpsised ja neid ei edastata kunagi meie serveritele ega Google'ile.",
      consent: `Salvestab teie analüütika nõusoleku valiku (\u201cantud\u201d või \u201ckeelatud\u201d), et me ei küsiks järgmistel külastustel uuesti.`,
      draft: "Salvestab teie lõpetamata hinnapäringunvormi andmed kohalikult, et saaksite hiljem jätkata. Kustutatakse esitamisel.",
      snap: "Salvestab kalkulaatori tulemused ajutiselt seotud hinnapäringunvormi eeltäitmiseks. Kustutatakse pärast kasutamist.",
    },
    da: {
      intro: "Vi bruger browserens localStorage til følgende. Disse er ikke cookies og overføres aldrig til vores servere eller til Google.",
      consent: `Gemmer dit valg af analysesamtykke (\u201cgivet\u201d eller \u201cafvist\u201d), så vi ikke spørger igen ved efterfølgende besøg.`,
      draft: "Gemmer dine ufærdige tilbudsformulardata lokalt, så du kan fortsætte senere. Slettes, når du indsender.",
      snap: "Gemmer kalkulator-resultater midlertidigt for at udfylde et tilknyttet tilbudsformular. Slettes efter brug.",
    },
  };
  const c = labels[locale] ?? labels.en;
  return (
    <>
      <p className="text-muted-foreground text-sm leading-relaxed mb-3">{c.intro}</p>
      <div className="border border-border rounded-xl overflow-hidden">
        <div className="p-4 text-sm space-y-3">
          <div>
            <p className="font-medium font-mono text-xs">procura_analytics_consent</p>
            <p className="text-xs text-muted-foreground mt-0.5">{c.consent}</p>
          </div>
          <div className="border-t border-border/50 pt-3">
            <p className="font-medium font-mono text-xs">procura_draft_residential / procura_draft_commercial</p>
            <p className="text-xs text-muted-foreground mt-0.5">{c.draft}</p>
          </div>
          <div className="border-t border-border/50 pt-3">
            <p className="font-medium font-mono text-xs">procura_calc_snap</p>
            <p className="text-xs text-muted-foreground mt-0.5">{c.snap}</p>
          </div>
        </div>
      </div>
    </>
  );
}

function BrowserLinks() {
  return (
    <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
      <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="text-primary underline">Google Chrome</a></li>
      <li><a href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer" target="_blank" rel="noopener noreferrer" className="text-primary underline">Mozilla Firefox</a></li>
      <li><a href="https://support.apple.com/en-gb/guide/safari/sfri11471/mac" target="_blank" rel="noopener noreferrer" className="text-primary underline">Apple Safari</a></li>
      <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer" className="text-primary underline">Microsoft Edge</a></li>
    </ul>
  );
}
