interface Props { locale: string }

export function TermsOfServiceContent({ locale }: Props) {
  if (locale === "fi") return <TermsFi />;
  if (locale === "sv") return <TermsSv />;
  if (locale === "et") return <TermsEt />;
  if (locale === "da") return <TermsDa />;
  return <TermsEn />;
}

/* ─── English ────────────────────────────────────────────────────────────────── */
function TermsEn() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. About This Service</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura ESS™ (Business ID 3469684-3, "we", "us", "Procura") operates an independent
          battery energy storage system (BESS) procurement platform connecting property owners and
          commercial organisations in Finland with verified installation companies.
          We are a procurement platform — we facilitate quotations but are not a party to any
          installation contract between a customer and an installer.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          This service is currently in invite-only beta. These terms apply to beta participants during this period.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Acceptance of Terms</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          By submitting a quote request, creating an account, or accessing our services, you agree
          to be bound by these Terms of Service and our Privacy Policy.
          If you do not agree, please do not use this service.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Services Provided</h2>
        <ServicesList locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Calculator Disclaimer</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Our payback and savings calculators produce indicative estimates only, based on published
          Finnish market data. Results are not financial advice, investment advice, or a guarantee
          of savings. Actual savings depend on individual tariff, usage pattern, battery performance,
          aggregator terms, grid conditions, and future electricity market prices. You should seek
          independent professional advice before making any investment decision.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Customer Obligations</h2>
        <CustomerObligationsList locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Installer Obligations</h2>
        <InstallerObligationsList locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. No Warranty on Installer Performance</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura verifies installer credentials at the time of application but does not guarantee
          the quality, timeliness, or outcome of any installation. Any contract for installation
          works is solely between the customer and the installer. Procura is not a party to such
          contracts and accepts no liability for defects, delays, or disputes arising from installation works.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Intellectual Property</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          All content on this platform (excluding third-party market data) is the property of
          Procura ESS™ and may not be reproduced without written permission.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Limitation of Liability</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          To the maximum extent permitted by Finnish law, Procura's liability for any claim
          arising from use of this platform is limited. We are not liable for indirect, consequential,
          or economic loss arising from use of calculator estimates, installer performance, or
          service unavailability.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          A specific monetary liability cap will be included in the final public-launch version of these Terms.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Governing Law and Jurisdiction</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          These Terms are governed by the laws of Finland. Any dispute shall be subject to the
          exclusive jurisdiction of the courts of Finland, with Helsinki District Court
          (Helsingin käräjäoikeus) as the first instance court.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Changes to These Terms</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          We may update these Terms from time to time. Continued use of the service after
          notification of changes constitutes acceptance of the revised Terms.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">12. Contact</h2>
        <p className="text-muted-foreground text-sm">
          Legal and general enquiries:{" "}
          <a href="mailto:support@procuraess.fi" className="text-primary underline">support@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Finnish ────────────────────────────────────────────────────────────────── */
function TermsFi() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Palvelun kuvaus</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura ESS™ (Y-tunnus 3469684-3, "me", "Procura") ylläpitää riippumatonta
          akkuenergiavarastointijärjestelmien (BESS) hankinta-alustaa, joka yhdistää
          kiinteistönomistajat ja yritykset Suomessa varmennettuihin asennusyrityksiin.
          Toimimme hankintaalustana — helpotamme tarjouspyyntöjä, mutta emme ole osapuolena
          asiakkaan ja asentajan välisessä asennussopimuksessa.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Palvelu on tällä hetkellä kutsupohjainen betavaihe. Nämä ehdot koskevat betakäyttäjiä tänä aikana.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Ehtojen hyväksyminen</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Lähettämällä tarjouspyynnön, luomalla tilin tai käyttämällä palveluitamme hyväksyt nämä
          käyttöehdot ja tietosuojakäytäntömme. Mikäli et hyväksy ehtoja, älä käytä tätä palvelua.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Tarjottavat palvelut</h2>
        <ServicesList locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Laskurin vastuuvapauslauseke</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Takaisinmaksu- ja säästölaskurimme tuottavat ainoastaan suuntaa-antavia arvioita
          julkaistujen Suomen markkinatietojen perusteella. Tulokset eivät ole taloudellisia
          neuvoja, sijoitusneuvoja eivätkä takuu säästöistä. Todelliset säästöt riippuvat
          yksilöllisestä tariffista, kulutustottumuksista, akun suorituskyvystä, aggregaattoriehdoista,
          verkko-olosuhteista ja tulevista sähkömarkkinahinnoista. Pyydämme hakemaan itsenäistä
          ammatillista neuvoa ennen investointipäätöksen tekemistä.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Asiakkaan velvollisuudet</h2>
        <CustomerObligationsList locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Asentajan velvollisuudet</h2>
        <InstallerObligationsList locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Ei takuuta asentajan suorituksesta</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura varmistaa asentajan pätevyydet hakemuksen yhteydessä, mutta ei takaa asennuksen
          laatua, oikea-aikaisuutta tai lopputulosta. Asennussopimus on yksinomaan asiakkaan ja
          asentajan välinen. Procura ei ole sopimuksen osapuolena eikä vastaa asennustöistä
          aiheutuvista virheistä, viivästyksistä tai riidoista.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Immateriaalioikeudet</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Kaikki alustan sisältö (lukuun ottamatta kolmansien osapuolten markkinatietoja) on
          Procura ESS™:n omaisuutta eikä sitä saa jäljentää ilman kirjallista lupaa.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Vastuunrajoitus</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Suomen lain sallimassa laajuudessa Procuran vastuu tämän alustan käytöstä aiheutuvista
          vaateista on rajoitettu. Emme vastaa epäsuorista, välillisistä tai taloudellisista
          vahingoista, jotka johtuvat laskuriarvioiden käytöstä, asentajan suorituksesta tai
          palvelun saatavuushäiriöistä.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Euromääräinen vastuukatto sisällytetään näiden ehtojen julkiseen versioon.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Sovellettava laki ja toimivaltainen tuomioistuin</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Näihin ehtoihin sovelletaan Suomen lakia. Mahdolliset riidat ratkaistaan Suomen
          tuomioistuimissa, ja ensiasteen tuomioistuimena toimii Helsingin käräjäoikeus.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Muutokset näihin ehtoihin</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Saatamme päivittää näitä ehtoja ajoittain. Palvelun jatkaminen muutoksista ilmoittamisen
          jälkeen katsotaan muutettujen ehtojen hyväksymiseksi.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">12. Yhteystiedot</h2>
        <p className="text-muted-foreground text-sm">
          Juridiset ja yleiset tiedustelut:{" "}
          <a href="mailto:support@procuraess.fi" className="text-primary underline">support@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Swedish ────────────────────────────────────────────────────────────────── */
function TermsSv() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Om tjänsten</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura ESS™ (org.nr 3469684-3, "vi", "oss", "Procura") driver en oberoende
          upphandlingsplattform för batterienergilagringssystem (BESS) som förbinder
          fastighetsägare och kommersiella organisationer i Finland med verifierade
          installationsföretag. Vi är en upphandlingsplattform — vi underlättar
          offertförfrågningar men är inte part i något installationsavtal mellan kund och installatör.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Tjänsten är för närvarande i inbjudningsbaserat beta. Dessa villkor gäller betadeltagare under denna period.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Accepterande av villkor</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Genom att skicka en offertförfrågan, skapa ett konto eller använda våra tjänster
          samtycker du till dessa Användarvillkor och vår Integritetspolicy.
          Om du inte godkänner, använd inte denna tjänst.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Tillhandahållna tjänster</h2>
        <ServicesList locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Ansvarsfriskrivning för kalkylator</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Våra kalkylatorer för återbetalningstid och besparingar producerar endast indikativa
          uppskattningar baserade på publicerade finska marknadsdata. Resultaten utgör inte
          finansiell rådgivning, investeringsrådgivning eller en garanti för besparingar.
          Faktiska besparingar beror på enskild tariff, användningsmönster, batteriprestanda,
          aggregatorvillkor, nätförhållanden och framtida elmarknadspriser.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Kundens skyldigheter</h2>
        <CustomerObligationsList locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Installatörens skyldigheter</h2>
        <InstallerObligationsList locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Ingen garanti för installatörens prestation</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura verifierar installatörers meriter vid ansökningstillfället men garanterar inte
          kvaliteten, aktualiteten eller resultatet av installationer. Installationsavtalet är
          uteslutande mellan kunden och installatören. Procura är inte part i sådana avtal och
          accepterar inget ansvar för fel, förseningar eller tvister som uppstår från installationsarbeten.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Immateriell egendom</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Allt innehåll på denna plattform (exklusive tredjepartsmarknadsdata) är Procura ESS™:s
          egendom och får inte reproduceras utan skriftligt tillstånd.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Ansvarsbegränsning</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          I den maximala utsträckning finsk lag tillåter är Procuras ansvar för anspråk från
          användning av denna plattform begränsat. Vi ansvarar inte för indirekta, följd- eller
          ekonomiska förluster som uppstår från användning av kalkylatoruppskattningar,
          installatörsprestationer eller tjänsteavbrott.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Ett specifikt monetärt ansvarsgränsbelopp inkluderas i den slutliga offentliga versionen av dessa villkor.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Tillämplig lag och jurisdiktion</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Dessa Villkor regleras av finsk lag. Eventuella tvister ska avgöras av finska domstolar,
          med Helsingfors tingsrätt (Helsingin käräjäoikeus) som domstol i första instans.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Ändringar av dessa villkor</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Vi kan uppdatera dessa Villkor från tid till annan. Fortsatt användning av tjänsten
          efter avisering om ändringar utgör acceptans av de reviderade Villkoren.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">12. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          Juridiska och allmänna förfrågningar:{" "}
          <a href="mailto:support@procuraess.fi" className="text-primary underline">support@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Estonian ───────────────────────────────────────────────────────────────── */
function TermsEt() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Teenuse kirjeldus</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura ESS™ (äriregistri number 3469684-3, "meie", "Procura") haldab sõltumatut
          akuenergiasalvestussüsteemide (BESS) hankimisplatvormi, mis ühendab Soome
          kinnisvaraomanikke ja äriorganisatsioone kontrollitud paigaldusettevõtetega.
          Oleme hankimisplatvorm — hõlbustame hinnapäringuid, kuid ei ole osapooleks
          kliendi ja paigaldaja vahelises paigalduslepingus.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Teenus on praegu kutse-põhises beetaversioonis. Need tingimused kehtivad beetakasutajatele sel perioodil.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Tingimuste aktsepteerimine</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Esitades hinnapäringu, luues konto või kasutades meie teenuseid, nõustute nende
          kasutustingimuste ja meie privaatsuspoliitikaga.
          Kui te ei nõustu, ärge kasutage seda teenust.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Pakutavad teenused</h2>
        <ServicesList locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Kalkulaatori vastutusest loobumine</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Meie tasuvus- ja säästukalkulaatorid toodavad ainult soovituslikke hinnanguid,
          mis põhinevad avaldatud Soome turuandmetel. Tulemused ei ole finantsnõuanded,
          investeerimisnõuanded ega säästude garantii. Tegelikud säästud sõltuvad
          individuaalsest tariifist, tarbimisharjumustest, aku jõudlusest, agregaatori
          tingimustest, võrguoludest ja tulevastest elektrituruhinnadest.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Kliendi kohustused</h2>
        <CustomerObligationsList locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Paigaldaja kohustused</h2>
        <InstallerObligationsList locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Garantii puudumine paigaldaja töö osas</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura kontrollib paigaldaja kvalifikatsioone taotluse esitamise ajal, kuid ei garanteeri
          paigalduse kvaliteeti, õigeaegsust ega tulemust. Paigalduslepingu sõlmivad üksnes klient
          ja paigaldaja. Procura ei ole selliste lepingute osapooleks ega vastuta paigaldamistöödest
          tulenevate defektide, viivituste ega vaidluste eest.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Intellektuaalne omand</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Kogu platvormi sisu (välja arvatud kolmandate osapoolte turuandmed) kuulub Procura ESS™-le
          ega tohi ilma kirjaliku loata paljundada.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Vastutuse piiramine</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Soome õiguse poolt lubatud maksimaalses ulatuses on Procura vastutus selle platvormi
          kasutamisest tulenevate nõuete eest piiratud. Me ei vastuta kaudsete, järjestikuste ega
          majanduslike kahjude eest, mis tulenevad kalkulaatorhinnangute kasutamisest,
          paigaldaja tööst või teenuse kättesaamatusest.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Konkreetne rahaline vastutuspiir lisatakse nende tingimuste avalikku versiooni.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Kohaldatav õigus ja jurisdiktsioon</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Neid tingimusi reguleerib Soome õigus. Kõik vaidlused lahendatakse Soome kohtutes,
          kusjuures esimese astme kohtuna tegutseb Helsingi Maakohus (Helsingin käräjäoikeus).
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Muudatused nendes tingimustes</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Võime aeg-ajalt neid tingimusi uuendada. Teenuse jätkamine pärast muudatustest
          teavitamist loetakse muudetud tingimustega nõustumiseks.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">12. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          Juriidilised ja üldised päringud:{" "}
          <a href="mailto:support@procuraess.fi" className="text-primary underline">support@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Danish ─────────────────────────────────────────────────────────────────── */
function TermsDa() {
  return (
    <div className="space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Om denne tjeneste</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura ESS™ (CVR-nr. 3469684-3, "vi", "os", "Procura") driver en uafhængig
          indkøbsplatform for batterienergioplagringsanlæg (BESS), der forbinder ejendomsejere
          og kommercielle organisationer i Finland med verificerede installationsvirksomheder.
          Vi er en indkøbsplatform — vi faciliterer tilbudsforespørgsler, men er ikke part i
          nogen installationskontrakt mellem kunde og installatør.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Tjenesten er i øjeblikket i invitations-beta. Disse vilkår gælder for beta-deltagere i denne periode.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Accept af vilkår</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Ved at indsende en tilbudsforespørgsel, oprette en konto eller tilgå vores tjenester
          accepterer du disse Brugsbetingelser og vores Privatlivspolitik.
          Hvis du ikke accepterer, bedes du ikke bruge denne tjeneste.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Leverede tjenester</h2>
        <ServicesList locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Kalkulator-ansvarsfraskrivelse</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Vores tilbagebetalings- og besparelses-kalkulatorer producerer kun vejledende estimater
          baseret på offentliggjorte finske markedsdata. Resultaterne er ikke finansiel rådgivning,
          investeringsrådgivning eller en garanti for besparelser. Faktiske besparelser afhænger af
          individuel tarif, brugsmønster, batteriydelse, aggregatorvilkår, netforhold og fremtidige
          elmarkedspriser.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Kundens forpligtelser</h2>
        <CustomerObligationsList locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Installatørens forpligtelser</h2>
        <InstallerObligationsList locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Ingen garanti for installatørens ydelse</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Procura verificerer installatørers legitimationsoplysninger ved ansøgningstidspunktet,
          men garanterer ikke kvaliteten, aktualiteten eller resultatet af installationer.
          Installationskontrakten er udelukkende mellem kunden og installatøren. Procura er ikke
          part i sådanne kontrakter og påtager sig intet ansvar for fejl, forsinkelser eller
          tvister der opstår fra installationsarbejde.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Intellektuel ejendom</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Alt indhold på denne platform (eksklusive tredjepartsmarkedsdata) er Procura ESS™'s
          ejendom og må ikke reproduceres uden skriftlig tilladelse.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Ansvarsbegrænsning</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          I det maksimale omfang finsk lov tillader, er Procuras ansvar for krav der opstår fra
          brug af denne platform begrænset. Vi er ikke ansvarlige for indirekte, følge- eller
          økonomiske tab der opstår fra brug af kalkulator-estimater, installatørydelse eller
          serviceudfald.
        </p>
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
          Et specifikt monetært ansvarsloft vil blive inkluderet i den endelige offentlige version af disse vilkår.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Gældende lov og jurisdiktion</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Disse Vilkår er underlagt finsk lov. Eventuelle tvister skal afgøres ved finske
          domstole, med Helsinki District Court (Helsingin käräjäoikeus) som domstol i første instans.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Ændringer af disse vilkår</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Vi kan opdatere disse Vilkår fra tid til anden. Fortsat brug af tjenesten efter
          meddelelse om ændringer udgør accept af de reviderede Vilkår.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">12. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          Juridiske og generelle henvendelser:{" "}
          <a href="mailto:support@procuraess.fi" className="text-primary underline">support@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Shared sub-components ──────────────────────────────────────────────────── */

function ServicesList({ locale }: { locale: string }) {
  const items: Record<string, string[]> = {
    en: [
      "A platform for submitting battery storage installation enquiries",
      "Qualification and packaging of enquiries for presentation to verified installers",
      "A sealed-tender process for receiving and comparing competitive quotations",
      "An installer application and verification process",
      "Educational content and indicative financial calculators",
    ],
    fi: [
      "Alusta akkuvarasto-asennusten tarjouspyyntöjen jättämiseen",
      "Tarjouspyyntöjen laadintapalvelu ja paketointi varmennetuille asentajille esitettäväksi",
      "Suljettu tarjousprosessi kilpailullisten tarjousten vastaanottamiseen ja vertaamiseen",
      "Asentajan hakemus- ja varmennusprosessi",
      "Koulutussisältö ja suuntaa-antavat talouslaskurit",
    ],
    sv: [
      "En plattform för att skicka in offertförfrågningar för batterilagringsinstallationer",
      "Kvalificering och pakettering av förfrågningar för presentation till verifierade installatörer",
      "En förseglad anbudsprocess för att ta emot och jämföra konkurrensutsatta offerter",
      "En ansöknings- och verifieringsprocess för installatörer",
      "Utbildningsinnehåll och indikativa finansiella kalkylatorer",
    ],
    et: [
      "Platvorm akuenergiasalvestuse paigaldushinna pärimiseks",
      "Hinnapäringute kvalifitseerimine ja pakkimine kontrollitud paigaldajatele esitlemiseks",
      "Suletud pakkumisprotsess konkurentsipakkumiste vastuvõtmiseks ja võrdlemiseks",
      "Paigaldaja avaldus- ja kontrollimisprotsess",
      "Haridussisu ja soovituslikud finantskalkulaatorid",
    ],
    da: [
      "En platform til at indsende tilbudsforespørgsler for batterilagringsinstallationer",
      "Kvalificering og pakning af forespørgsler til præsentation for verificerede installatører",
      "En forseglet udbudsproces for at modtage og sammenligne konkurrencedygtige tilbud",
      "En ansøgnings- og verifikationsproces for installatører",
      "Uddannelsesindhold og vejledende finansielle kalkulatorer",
    ],
  };
  const list = items[locale] ?? items.en;
  return (
    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
      {list.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

function CustomerObligationsList({ locale }: { locale: string }) {
  const items: Record<string, string[]> = {
    en: [
      "Provide accurate and complete information in your enquiry",
      "Respond promptly to requests for clarification from Procura or invited installers",
      "Not submit speculative enquiries with no genuine intention to proceed",
      "Not contact installers invited to tender outside the Procura platform during the tender period",
    ],
    fi: [
      "Toimita täsmälliset ja täydelliset tiedot tarjouspyynnössäsi",
      "Vastaa viipymättä Procuran tai kutsuttujen asentajien selvityspyyntöihin",
      "Älä lähetä spekulatiivisia tarjouspyyntöjä ilman todellista aikomusta edetä",
      "Älä ota yhteyttä tarjouskilpailuun kutsuttuihin asentajiin Procuran alustan ulkopuolella tarjousajanjakson aikana",
    ],
    sv: [
      "Lämna korrekt och fullständig information i din förfrågan",
      "Svara snabbt på begäranden om förtydliganden från Procura eller inbjudna installatörer",
      "Inte skicka spekulativa förfrågningar utan genuint avsikt att fortsätta",
      "Inte kontakta installatörer som bjudits in att lämna anbud utanför Procura-plattformen under anbudsperioden",
    ],
    et: [
      "Esitage oma päringus täpsed ja täielikud andmed",
      "Vastake viivituseta Procura või kutsutud paigaldajate selgitustaotlustele",
      "Ärge esitage spekulatiivseid päringuid ilma tegeliku kavatsuseta jätkata",
      "Ärge võtke pakkumisperioodi jooksul ühendust Procura platvormi väliselt pakkumisele kutsutud paigaldajatega",
    ],
    da: [
      "Giv nøjagtige og fuldstændige oplysninger i din forespørgsel",
      "Svar hurtigt på anmodninger om afklaring fra Procura eller inviterede installatører",
      "Indsend ikke spekulative forespørgsler uden oprigtig intention om at fortsætte",
      "Kontakt ikke installatører, der er inviteret til at afgive tilbud, uden for Procura-platformen i udbudsperioden",
    ],
  };
  const list = items[locale] ?? items.en;
  return (
    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
      {list.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

function InstallerObligationsList({ locale }: { locale: string }) {
  const items: Record<string, string[]> = {
    en: [
      "Maintain all required Finnish licences, registrations, and insurance throughout network membership",
      "Submit only accurate, good-faith quotations in response to tender invitations",
      "Not contact customers outside the Procura platform before a tender is awarded",
      "Not disclose the contents of sealed tenders to other installers",
      "Notify Procura promptly of any material change to company status, licence, or insurance",
    ],
    fi: [
      "Ylläpitää kaikkia vaadittavia suomalaisia lupia, rekisteröintejä ja vakuutuksia koko verkostojäsenyyden ajan",
      "Jättää ainoastaan tarkkoja, vilpittömiä tarjouksia vastauksena tarjouspyyntöihin",
      "Olla ottamatta yhteyttä asiakkaisiin Procuran alustan ulkopuolella ennen tarjouksen myöntämistä",
      "Olla paljastamatta suljettujen tarjousten sisältöä muille asentajille",
      "Ilmoittaa Procuralle viipymättä olennaisista muutoksista yrityksen tilanteessa, luvissa tai vakuutuksissa",
    ],
    sv: [
      "Upprätthålla alla nödvändiga finska licenser, registreringar och försäkringar under hela nätverksmedlemskapet",
      "Lämna endast korrekta, seriösa offerter som svar på anbudsinbjudningar",
      "Inte kontakta kunder utanför Procura-plattformen innan ett anbud har tilldelats",
      "Inte avslöja innehållet i förseglade anbud för andra installatörer",
      "Meddela Procura omedelbart om väsentliga förändringar i bolagsstatus, licens eller försäkring",
    ],
    et: [
      "Säilitada kõik nõutavad Soome load, registreeringud ja kindlustused kogu võrgustiku liikmelisuse jooksul",
      "Esitada ainult täpseid, heauskseid pakkumisi vastusena pakkumiskutsetele",
      "Mitte võtta klientidega ühendust Procura platvormi välisel viisil enne pakkumise andmist",
      "Mitte avaldada suletud pakkumiste sisu teistele paigaldajatele",
      "Teavitada Prourat viivituseta ettevõtte staatuse, litsentsi või kindlustuse olulisest muutusest",
    ],
    da: [
      "Opretholde alle nødvendige finske licenser, registreringer og forsikringer under hele netværksmedlemskabet",
      "Kun indsende nøjagtige, seriøse tilbud som svar på udbudsinvitationer",
      "Ikke kontakte kunder uden for Procura-platformen, før et udbud er tildelt",
      "Ikke videregive indholdet af forseglede tilbud til andre installatører",
      "Underrette Procura straks om væsentlige ændringer i virksomhedsstatus, licens eller forsikring",
    ],
  };
  const list = items[locale] ?? items.en;
  return (
    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
      {list.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}
