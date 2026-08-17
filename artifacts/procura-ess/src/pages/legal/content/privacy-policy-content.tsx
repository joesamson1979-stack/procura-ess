interface Props { locale: string }

export function PrivacyPolicyContent({ locale }: Props) {
  if (locale === "fi") return <PrivacyFi />;
  if (locale === "sv") return <PrivacySv />;
  if (locale === "et") return <PrivacyEt />;
  if (locale === "da") return <PrivacyDa />;
  return <PrivacyEn />;
}

const CONTROLLER_BLOCK = (
  <div className="mt-3 bg-muted/40 rounded-lg p-4 text-sm space-y-1">
    <p><strong>Procura ESS™</strong></p>
    <p>Business ID: 3469684-3</p>
    <p>Finland</p>
    <p>Contact: <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a></p>
  </div>
);

/* ─── English ────────────────────────────────────────────────────────────────── */
function PrivacyEn() {
  return (
    <div className="prose prose-neutral max-w-none space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Data Controller</h2>
        <p className="text-muted-foreground leading-relaxed">The data controller for personal data processed through this service is:</p>
        {CONTROLLER_BLOCK}
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Personal Data We Collect</h2>
        <p className="text-muted-foreground leading-relaxed mb-3">We collect the following categories of personal data:</p>
        <DataCategoryList locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Legal Basis for Processing</h2>
        <LegalBasisCards locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. How We Use Your Data</h2>
        <UsageList locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Data Sharing and Third Parties</h2>
        <p className="text-muted-foreground text-sm mb-3">We share personal data with the following recipients:</p>
        <SharingCards locale="en" />
        <p className="mt-3 text-sm text-muted-foreground">We do not sell your personal data to third parties. We do not share your data with unvetted parties.</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Data Retention</h2>
        <RetentionSection locale="en" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Your Rights</h2>
        <p className="text-muted-foreground text-sm mb-3">Under the GDPR and Finnish data protection law, you have the following rights:</p>
        <RightsList locale="en" />
        <p className="mt-3 text-sm text-muted-foreground">
          To exercise any of these rights, contact us at{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>.
          You also have the right to lodge a complaint with the Finnish Data Protection Ombudsman
          (Tietosuojavaltuutettu,{" "}
          <a href="https://tietosuoja.fi" target="_blank" rel="noopener noreferrer" className="text-primary underline">tietosuoja.fi</a>).
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. International Transfers</h2>
        <p className="text-muted-foreground text-sm">
          Some service providers may process data outside the EEA. Where this occurs, we rely on Standard Contractual Clauses approved by the European Commission.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Security</h2>
        <p className="text-muted-foreground text-sm">
          We implement appropriate technical and organisational measures to protect your personal data, including encrypted transmission (TLS), access controls, and regular security reviews.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Changes to This Policy</h2>
        <p className="text-muted-foreground text-sm">
          We may update this Privacy Policy from time to time. Material changes will be communicated by email or by a prominent notice on this website.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Contact</h2>
        <p className="text-muted-foreground text-sm">
          For any privacy-related questions or to exercise your rights:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Finnish ────────────────────────────────────────────────────────────────── */
function PrivacyFi() {
  return (
    <div className="prose prose-neutral max-w-none space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Rekisterinpitäjä</h2>
        <p className="text-muted-foreground leading-relaxed">Palvelun kautta käsiteltävien henkilötietojen rekisterinpitäjä on:</p>
        {CONTROLLER_BLOCK}
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Keräämämme henkilötiedot</h2>
        <p className="text-muted-foreground leading-relaxed mb-3">Keräämme seuraavat henkilötietoluokat:</p>
        <DataCategoryList locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Käsittelyn oikeusperuste</h2>
        <LegalBasisCards locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Henkilötietojen käyttötarkoitukset</h2>
        <UsageList locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Tietojen jakaminen ja kolmannet osapuolet</h2>
        <p className="text-muted-foreground text-sm mb-3">Jaamme henkilötietoja seuraavien vastaanottajien kanssa:</p>
        <SharingCards locale="fi" />
        <p className="mt-3 text-sm text-muted-foreground">Emme myy henkilötietojasi kolmansille osapuolille. Emme jaa tietojasi tarkistamattomille tahoille.</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Tietojen säilytysajat</h2>
        <RetentionSection locale="fi" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Sinun oikeutesi</h2>
        <p className="text-muted-foreground text-sm mb-3">GDPR:n ja Suomen tietosuojalainsäädännön nojalla sinulla on seuraavat oikeudet:</p>
        <RightsList locale="fi" />
        <p className="mt-3 text-sm text-muted-foreground">
          Oikeuksien käyttämiseksi ota yhteyttä:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>.
          Sinulla on myös oikeus tehdä valitus tietosuojavaltuutetulle{" "}
          (<a href="https://tietosuoja.fi" target="_blank" rel="noopener noreferrer" className="text-primary underline">tietosuoja.fi</a>).
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Kansainväliset tiedonsiirrot</h2>
        <p className="text-muted-foreground text-sm">
          Jotkin palveluntarjoajistamme saattavat käsitellä tietoja ETA-alueen ulkopuolella. Tällöin käytämme Euroopan komission hyväksymiä vakiosopimuslausekkeita.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Tietoturva</h2>
        <p className="text-muted-foreground text-sm">
          Toteutamme asianmukaiset tekniset ja organisatoriset toimenpiteet henkilötietojesi suojaamiseksi, mukaan lukien salattu tiedonsiirto (TLS), pääsynhallinta ja säännölliset tietoturvatarkastukset.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Muutokset tähän käytäntöön</h2>
        <p className="text-muted-foreground text-sm">
          Saatamme päivittää tätä tietosuojakäytäntöä ajoittain. Olennaisista muutoksista ilmoitetaan sähköpostitse tai näkyvällä ilmoituksella verkkosivustolla.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Yhteystiedot</h2>
        <p className="text-muted-foreground text-sm">
          Tietosuojaan liittyvät kysymykset tai oikeuksien käyttäminen:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Swedish ────────────────────────────────────────────────────────────────── */
function PrivacySv() {
  return (
    <div className="prose prose-neutral max-w-none space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Personuppgiftsansvarig</h2>
        <p className="text-muted-foreground leading-relaxed">Personuppgiftsansvarig för personuppgifter som behandlas via denna tjänst är:</p>
        {CONTROLLER_BLOCK}
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Personuppgifter vi samlar in</h2>
        <p className="text-muted-foreground leading-relaxed mb-3">Vi samlar in följande kategorier av personuppgifter:</p>
        <DataCategoryList locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Rättslig grund för behandlingen</h2>
        <LegalBasisCards locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Hur vi använder dina uppgifter</h2>
        <UsageList locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Delning av uppgifter med tredje parter</h2>
        <p className="text-muted-foreground text-sm mb-3">Vi delar personuppgifter med följande mottagare:</p>
        <SharingCards locale="sv" />
        <p className="mt-3 text-sm text-muted-foreground">Vi säljer inte dina personuppgifter till tredje parter. Vi delar inte dina uppgifter med ogranskade parter.</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Lagringstider</h2>
        <RetentionSection locale="sv" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Dina rättigheter</h2>
        <p className="text-muted-foreground text-sm mb-3">Enligt GDPR och finsk dataskyddslagstiftning har du följande rättigheter:</p>
        <RightsList locale="sv" />
        <p className="mt-3 text-sm text-muted-foreground">
          För att utöva dessa rättigheter, kontakta oss på{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>.
          Du har även rätt att inge klagomål till den finska dataskyddsombudsmannen{" "}
          (<a href="https://tietosuoja.fi" target="_blank" rel="noopener noreferrer" className="text-primary underline">tietosuoja.fi</a>).
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Internationella överföringar</h2>
        <p className="text-muted-foreground text-sm">
          Vissa tjänsteleverantörer kan behandla uppgifter utanför EES. I sådana fall förlitar vi oss på standardavtalsklausuler godkända av Europeiska kommissionen.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Säkerhet</h2>
        <p className="text-muted-foreground text-sm">
          Vi vidtar lämpliga tekniska och organisatoriska åtgärder för att skydda dina personuppgifter, inklusive krypterad överföring (TLS), åtkomstkontroller och regelbundna säkerhetsgranskningar.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Ändringar av denna policy</h2>
        <p className="text-muted-foreground text-sm">
          Vi kan uppdatera denna integritetspolicy från tid till annan. Väsentliga ändringar meddelas via e-post eller via en framträdande avisering på webbplatsen.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          För frågor om integritet eller för att utöva dina rättigheter:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Estonian ───────────────────────────────────────────────────────────────── */
function PrivacyEt() {
  return (
    <div className="prose prose-neutral max-w-none space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Vastutav töötleja</h2>
        <p className="text-muted-foreground leading-relaxed">Selle teenuse kaudu töödeldavate isikuandmete vastutav töötleja on:</p>
        {CONTROLLER_BLOCK}
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Isikuandmed, mida kogume</h2>
        <p className="text-muted-foreground leading-relaxed mb-3">Kogume järgmisi isikuandmete kategooriaid:</p>
        <DataCategoryList locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Töötlemise õiguslik alus</h2>
        <LegalBasisCards locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Kuidas kasutame teie andmeid</h2>
        <UsageList locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Andmete jagamine kolmandate osapooltega</h2>
        <p className="text-muted-foreground text-sm mb-3">Jagame isikuandmeid järgmiste saajatega:</p>
        <SharingCards locale="et" />
        <p className="mt-3 text-sm text-muted-foreground">Me ei müü teie isikuandmeid kolmandatele osapooltele. Me ei jaga teie andmeid kontrollimata osapooltega.</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Andmete säilitamine</h2>
        <RetentionSection locale="et" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Teie õigused</h2>
        <p className="text-muted-foreground text-sm mb-3">GDPR-i ja Soome andmekaitseõiguse alusel on teil järgmised õigused:</p>
        <RightsList locale="et" />
        <p className="mt-3 text-sm text-muted-foreground">
          Õiguste kasutamiseks võtke meiega ühendust:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>.
          Teil on ka õigus esitada kaebus Soome andmekaitseinspektorile{" "}
          (<a href="https://tietosuoja.fi" target="_blank" rel="noopener noreferrer" className="text-primary underline">tietosuoja.fi</a>).
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Rahvusvahelised edastused</h2>
        <p className="text-muted-foreground text-sm">
          Mõned teenusepakkujad võivad andmeid töödelda väljaspool EMPd. Sel juhul toetume Euroopa Komisjoni poolt heaks kiidetud standardlepingutingimustele.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Turvalisus</h2>
        <p className="text-muted-foreground text-sm">
          Rakendame asjakohaseid tehnilisi ja organisatsioonilisi meetmeid teie isikuandmete kaitsmiseks, sealhulgas krüpteeritud edastus (TLS), juurdepääsu kontroll ja regulaarsed turvaülevaatused.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Muudatused selles poliitikas</h2>
        <p className="text-muted-foreground text-sm">
          Võime aeg-ajalt seda privaatsuspoliitikat uuendada. Olulisest muudatustest teavitatakse e-posti teel või silmapaistva teatisega veebisaidil.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          Privaatsusega seotud küsimused või õiguste kasutamine:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Danish ─────────────────────────────────────────────────────────────────── */
function PrivacyDa() {
  return (
    <div className="prose prose-neutral max-w-none space-y-8 text-foreground">
      <section>
        <h2 className="text-xl font-semibold mb-3">1. Dataansvarlig</h2>
        <p className="text-muted-foreground leading-relaxed">Den dataansvarlige for personoplysninger behandlet via denne tjeneste er:</p>
        {CONTROLLER_BLOCK}
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">2. Personoplysninger vi indsamler</h2>
        <p className="text-muted-foreground leading-relaxed mb-3">Vi indsamler følgende kategorier af personoplysninger:</p>
        <DataCategoryList locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">3. Retsgrundlag for behandling</h2>
        <LegalBasisCards locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">4. Hvordan vi bruger dine oplysninger</h2>
        <UsageList locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">5. Deling af oplysninger med tredjeparter</h2>
        <p className="text-muted-foreground text-sm mb-3">Vi deler personoplysninger med følgende modtagere:</p>
        <SharingCards locale="da" />
        <p className="mt-3 text-sm text-muted-foreground">Vi sælger ikke dine personoplysninger til tredjeparter. Vi deler ikke dine oplysninger med ukontrollerede parter.</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">6. Opbevaringsperioder</h2>
        <RetentionSection locale="da" />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">7. Dine rettigheder</h2>
        <p className="text-muted-foreground text-sm mb-3">I henhold til GDPR og finsk databeskyttelseslovgivning har du følgende rettigheder:</p>
        <RightsList locale="da" />
        <p className="mt-3 text-sm text-muted-foreground">
          For at udøve dine rettigheder, kontakt os på{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>.
          Du har også ret til at indgive en klage til den finske databeskyttelsesombudsmand{" "}
          (<a href="https://tietosuoja.fi" target="_blank" rel="noopener noreferrer" className="text-primary underline">tietosuoja.fi</a>).
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">8. Internationale overførsler</h2>
        <p className="text-muted-foreground text-sm">
          Nogle tjenesteudbydere kan behandle data uden for EØS. I sådanne tilfælde anvender vi standardkontraktbestemmelser godkendt af Europa-Kommissionen.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">9. Sikkerhed</h2>
        <p className="text-muted-foreground text-sm">
          Vi implementerer passende tekniske og organisatoriske foranstaltninger for at beskytte dine personoplysninger, herunder krypteret transmission (TLS), adgangskontrol og regelmæssige sikkerhedsgennemgange.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">10. Ændringer til denne politik</h2>
        <p className="text-muted-foreground text-sm">
          Vi kan opdatere denne privatlivspolitik fra tid til anden. Væsentlige ændringer meddeles via e-mail eller via en fremtrædende meddelelse på webstedet.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-3">11. Kontakt</h2>
        <p className="text-muted-foreground text-sm">
          Spørgsmål om privatlivets fred eller udøvelse af rettigheder:{" "}
          <a href="mailto:privacy@procuraess.fi" className="text-primary underline">privacy@procuraess.fi</a>
        </p>
      </section>
    </div>
  );
}

/* ─── Shared sub-components ──────────────────────────────────────────────────── */

function DataCategoryList({ locale }: { locale: string }) {
  const items: Record<string, string[]> = {
    en: [
      "Contact information: Name, email address, telephone number",
      "Location data: Postcode, municipality, property address",
      "Property data: Property type, build decade, electrical configuration",
      "Energy data: Annual electricity consumption, solar system details",
      "Business data (commercial enquiries): Company name, Finnish Business ID (Y-tunnus), VAT number",
      "Account data: Email address and authentication credentials managed by Clerk Inc.",
      "Uploaded documents: Electricity bills, site photographs, and other attached files",
      "Communication records: Records of correspondence between you and Procura ESS™",
    ],
    fi: [
      "Yhteystiedot: nimi, sähköpostiosoite, puhelinnumero",
      "Sijaintitiedot: postinumero, kunta, kiinteistön osoite",
      "Kiinteistötiedot: kiinteistötyyppi, rakennusvuosikymmen, sähköasennukset",
      "Energiatiedot: vuotuinen sähkönkulutus, aurinkopaneelijärjestelmän tiedot",
      "Yritystiedot (kaupalliset kyselyt): yrityksen nimi, Y-tunnus, ALV-numero",
      "Tilitiedot: sähköpostiosoite ja Clerk Inc:n hallinnoimat todennustiedot",
      "Ladatut asiakirjat: sähkölaskut, kuvia kohteesta ja muut liitteet",
      "Viestintätietueet: kirjeenvaihto Procura ESS™ -palvelun kanssa",
    ],
    sv: [
      "Kontaktuppgifter: namn, e-postadress, telefonnummer",
      "Platsuppgifter: postnummer, kommun, fastighetsadress",
      "Fastighetsuppgifter: fastighetstyp, byggdecennium, elanslutning",
      "Energiuppgifter: årlig elförbrukning, solpanelsystemets detaljer",
      "Företagsuppgifter (kommersiella förfrågningar): företagsnamn, finskt organisationsnummer, momsregistreringsnummer",
      "Kontouppgifter: e-postadress och autentiseringsuppgifter hanterade av Clerk Inc.",
      "Uppladdade dokument: elräkningar, webbplatsfotografier och andra bifogade filer",
      "Kommunikationsposter: korrespondens mellan dig och Procura ESS™",
    ],
    et: [
      "Kontaktandmed: nimi, e-posti aadress, telefoninumber",
      "Asukohaandmed: postiindeks, omavalitsus, kinnisvara aadress",
      "Kinnisvaraandmed: kinnisvara tüüp, ehituskümnend, elektriseadmed",
      "Energiaandmed: aastane elektritarbimine, päikesepaneeli süsteemi üksikasjad",
      "Äriandmed (äripäringud): ettevõtte nimi, Soome äriregistri number, käibemaksukohustuslase number",
      "Kontoandmed: e-posti aadress ja Clerk Inc. hallatavad autentimismandaadid",
      "Üleslaaditud dokumendid: elektriarveid, objekti fotosid ja muid manuseid",
      "Suhtlusandmed: kirjavahetus teie ja Procura ESS™ vahel",
    ],
    da: [
      "Kontaktoplysninger: navn, e-mailadresse, telefonnummer",
      "Lokationsdata: postnummer, kommune, ejendomsadresse",
      "Ejendomsdata: ejendomstype, byggedecennium, elinstallation",
      "Energidata: årligt elforbrug, solcelleanlægsdetaljer",
      "Virksomhedsdata (kommercielle forespørgsler): firmanavn, finsk CVR-nummer, momsnummer",
      "Kontodata: e-mailadresse og godkendelsesoplysninger administreret af Clerk Inc.",
      "Uploadede dokumenter: elregninger, stedfotos og andre vedhæftede filer",
      "Kommunikationsposter: korrespondance mellem dig og Procura ESS™",
    ],
  };
  const list = items[locale] ?? items.en;
  return (
    <ul className="list-disc list-inside space-y-2 text-muted-foreground text-sm">
      {list.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

function LegalBasisCards({ locale }: { locale: string }) {
  const cards: Record<string, Array<{ title: string; body: string }>> = {
    en: [
      { title: "Contract performance (Article 6(1)(b) GDPR)", body: "Processing your contact, property, and energy data is necessary to provide the quote-facilitation service you have requested." },
      { title: "Legitimate interests (Article 6(1)(f) GDPR)", body: "Improving our platform, preventing fraud, and managing our installer network, where these do not override your fundamental rights." },
      { title: "Legal obligation (Article 6(1)(c) GDPR)", body: "Retaining business records as required by Finnish accounting and tax law." },
    ],
    fi: [
      { title: "Sopimuksen täytäntöönpano (GDPR 6 art. 1 kohta b)", body: "Yhteystietojesi, kiinteistötietojesi ja energiatietojesi käsittely on välttämätöntä tarjouspyynnönvälityspalvelun tarjoamiseksi." },
      { title: "Oikeutetut edut (GDPR 6 art. 1 kohta f)", body: "Alustan kehittäminen, petoksien estäminen ja asennusverkostomme hallinta, silloin kun nämä edut eivät ohita perusoikeuksiasi." },
      { title: "Lakisääteinen velvollisuus (GDPR 6 art. 1 kohta c)", body: "Liiketietueisiin säilyttäminen Suomen kirjanpito- ja verolain vaatimuksen mukaisesti." },
    ],
    sv: [
      { title: "Fullgörande av avtal (GDPR art. 6.1 b)", body: "Behandling av dina kontakt-, fastighets- och energiuppgifter är nödvändig för att tillhandahålla den offerttjänst du har begärt." },
      { title: "Berättigat intresse (GDPR art. 6.1 f)", body: "Förbättring av vår plattform, förebyggande av bedrägeri och hantering av vårt installatörsnätverk, i den mån dessa inte åsidosätter dina grundläggande rättigheter." },
      { title: "Rättslig förpliktelse (GDPR art. 6.1 c)", body: "Lagring av affärsposter i enlighet med finsk redovisnings- och skattelagstiftning." },
    ],
    et: [
      { title: "Lepingu täitmine (GDPR art 6(1)(b))", body: "Teie kontakt-, kinnisvara- ja energiaandmete töötlemine on vajalik hinnapäringu vahendamise teenuse osutamiseks." },
      { title: "Õigustatud huvid (GDPR art 6(1)(f))", body: "Platvormi täiustamine, pettuste ennetamine ja meie paigaldajate võrgustiku haldamine, kui need ei kaalu üles teie põhiõigusi." },
      { title: "Juriidiline kohustus (GDPR art 6(1)(c))", body: "Ärikirjete säilitamine vastavalt Soome raamatupidamis- ja maksuõiguse nõuetele." },
    ],
    da: [
      { title: "Opfyldelse af kontrakt (GDPR art. 6(1)(b))", body: "Behandling af dine kontakt-, ejendoms- og energioplysninger er nødvendig for at levere den tilbudsformidlingstjeneste, du har anmodet om." },
      { title: "Legitime interesser (GDPR art. 6(1)(f))", body: "Forbedring af vores platform, forebyggelse af svindel og styring af vores installatørnetværk, i det omfang dette ikke tilsidesætter dine grundlæggende rettigheder." },
      { title: "Retlig forpligtelse (GDPR art. 6(1)(c))", body: "Opbevaring af forretningsregistre som krævet af finsk regnskabs- og skattelovgivning." },
    ],
  };
  const list = cards[locale] ?? cards.en;
  return (
    <div className="space-y-3 text-sm text-muted-foreground">
      {list.map((card, i) => (
        <div key={i} className="bg-muted/30 rounded-lg p-3">
          <p><strong>{card.title}</strong></p>
          <p className="mt-1">{card.body}</p>
        </div>
      ))}
    </div>
  );
}

function UsageList({ locale }: { locale: string }) {
  const items: Record<string, string[]> = {
    en: [
      "Processing and managing your installation quote request",
      "Sharing your project details with verified installers invited to tender",
      "Communicating with you about your project status",
      "Managing installer applications and network quality",
      "Improving and operating our platform",
      "Complying with legal and regulatory obligations",
    ],
    fi: [
      "Asennustarjouspyyntösi käsittely ja hallinta",
      "Projektisi tietojen jakaminen tarjouskilpailuun kutsuttujen varmennettujen asentajien kanssa",
      "Viestintä projektistatuksestasi kanssasi",
      "Asentajahakemusten hallinta ja verkostolaadun varmistaminen",
      "Alustan kehittäminen ja operointi",
      "Lakisääteisten velvoitteiden täyttäminen",
    ],
    sv: [
      "Behandling och hantering av din offertförfrågan",
      "Delning av projektinformation med verifierade installatörer som bjuds in att lämna anbud",
      "Kommunikation om din projektstatus",
      "Hantering av installatörsansökningar och nätverkskvalitet",
      "Förbättring och drift av vår plattform",
      "Efterlevnad av rättsliga och regulatoriska skyldigheter",
    ],
    et: [
      "Teie paigaldustellimuse menetlemine ja haldamine",
      "Projekti üksikasjade jagamine pakkumispäringule kutsutud kontrollitud paigaldajatega",
      "Projekti staatuse kohta teabevahetus teiega",
      "Paigaldajate avalduste haldamine ja võrgustiku kvaliteedi tagamine",
      "Platvormi täiustamine ja opereerimine",
      "Juriidiliste ja regulatiivsete kohustuste täitmine",
    ],
    da: [
      "Behandling og styring af din installationsforespørgsel",
      "Deling af projektdetaljer med verificerede installatører, der er inviteret til at afgive tilbud",
      "Kommunikation om din projektstatus",
      "Styring af installatøransøgninger og netværkskvalitet",
      "Forbedring og drift af vores platform",
      "Overholdelse af juridiske og regulatoriske forpligtelser",
    ],
  };
  const list = items[locale] ?? items.en;
  return (
    <ul className="list-disc list-inside space-y-2 text-muted-foreground text-sm">
      {list.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

function SharingCards({ locale }: { locale: string }) {
  const cards: Record<string, Array<{ title: string; body: string }>> = {
    en: [
      { title: "Verified installers (limited data):", body: "Project specification and location are shared with invited installers. Your direct contact details are shared only after you have selected an installer." },
      { title: "Clerk Inc. (authentication):", body: "Manages your account credentials. Data processed under Clerk's own privacy policy and Data Processing Agreement." },
      { title: "Google Cloud Platform (file storage):", body: "Uploaded documents are stored in Google Cloud Storage under Google's Data Processing Agreement." },
      { title: "Resend (transactional email):", body: "Confirmation and notification emails sent via Resend under Resend's Data Processing Agreement." },
    ],
    fi: [
      { title: "Varmennetut asentajat (rajoitettu data):", body: "Projektimäärittely ja sijainti jaetaan kutsuttujen asentajien kanssa. Suorat yhteystietosi jaetaan vasta kun olet valinnut asentajan." },
      { title: "Clerk Inc. (todennus):", body: "Hallinnoi tilitietosi. Tiedot käsitellään Clerk-yhtiön oman tietosuojakäytännön ja tietojenkäsittelysopimuksen mukaisesti." },
      { title: "Google Cloud Platform (tiedostotallennus):", body: "Ladatut asiakirjat säilytetään Google Cloud Storage -palvelussa Googlen tietojenkäsittelysopimuksen nojalla." },
      { title: "Resend (transaktionaalinen sähköposti):", body: "Vahvistus- ja ilmoitussähköpostit lähetetään Resendin kautta sen tietojenkäsittelysopimuksen nojalla." },
    ],
    sv: [
      { title: "Verifierade installatörer (begränsade uppgifter):", body: "Projektspecifikation och plats delas med inbjudna installatörer. Dina direkta kontaktuppgifter delas först efter att du har valt en installatör." },
      { title: "Clerk Inc. (autentisering):", body: "Hanterar dina kontouppgifter. Data behandlas under Clerks egna integritetspolicy och Personuppgiftsbiträdesavtal." },
      { title: "Google Cloud Platform (fillagring):", body: "Uppladdade dokument lagras i Google Cloud Storage under Googles Personuppgiftsbiträdesavtal." },
      { title: "Resend (transaktionell e-post):", body: "Bekräftelse- och aviseringsmeddelanden skickas via Resend under dess Personuppgiftsbiträdesavtal." },
    ],
    et: [
      { title: "Kontrollitud paigaldajad (piiratud andmed):", body: "Projektispetsifikatsioon ja asukoht jagatakse kutsutud paigaldajatega. Teie otsesed kontaktandmed jagatakse alles siis, kui olete paigaldaja valinud." },
      { title: "Clerk Inc. (autentimine):", body: "Haldab teie konto mandaate. Andmeid töödeldakse Clerk Inc. oma privaatsuspoliitika ja andmetöötluslepingu alusel." },
      { title: "Google Cloud Platform (faili salvestus):", body: "Üleslaaditud dokumendid salvestatakse Google Cloud Storage'is Google'i andmetöötluslepingu alusel." },
      { title: "Resend (tehingupõhine e-post):", body: "Kinnitus- ja teavituse e-kirjad saadetakse Resendi kaudu selle andmetöötluslepingu alusel." },
    ],
    da: [
      { title: "Verificerede installatører (begrænsede data):", body: "Projektspecifikation og lokation deles med inviterede installatører. Dine direkte kontaktoplysninger deles kun, efter du har valgt en installatør." },
      { title: "Clerk Inc. (godkendelse):", body: "Administrerer dine kontooplysninger. Data behandles under Clerks egne fortrolighedspolitik og databehandleraftale." },
      { title: "Google Cloud Platform (filopbevaring):", body: "Uploadede dokumenter lagres i Google Cloud Storage under Googles databehandleraftale." },
      { title: "Resend (transaktionel e-mail):", body: "Bekræftelses- og notifikations-e-mails sendes via Resend under dets databehandleraftale." },
    ],
  };
  const list = cards[locale] ?? cards.en;
  return (
    <div className="space-y-3 text-sm text-muted-foreground">
      {list.map((card, i) => (
        <div key={i} className="border border-border rounded-lg p-3">
          <p><strong>{card.title}</strong> {card.body}</p>
        </div>
      ))}
    </div>
  );
}

function RetentionSection({ locale }: { locale: string }) {
  const rows: Record<string, Array<[string, string]>> = {
    en: [
      ["Active enquiries and projects:", "Retained for the duration of the project and a period thereafter under applicable Finnish law."],
      ["Installer applications:", "Retained for a period to be confirmed before public launch."],
      ["Accounting and legal records:", "6 years in accordance with Finnish Accounting Act (Kirjanpitolaki 1997/1336)."],
      ["Account data:", "Retained until you close your account, subject to legal retention requirements."],
    ],
    fi: [
      ["Aktiiviset kyselyt ja projektit:", "Säilytetään projektin keston ajan ja sen jälkeisen ajan sovellettavan Suomen lain mukaisesti."],
      ["Asentajahakemukset:", "Säilytysaika vahvistetaan ennen julkistamista."],
      ["Kirjanpito- ja lakitietueet:", "6 vuotta kirjanpitolain (1997/1336) mukaisesti."],
      ["Tilitiedot:", "Säilytetään tilin sulkemiseen asti, lakisääteiset säilytysvelvoitteet huomioiden."],
    ],
    sv: [
      ["Aktiva förfrågningar och projekt:", "Bevaras under projektets löptid och en period därefter i enlighet med tillämplig finsk lag."],
      ["Installatörsansökningar:", "Bevaringstid fastställs innan offentlig lansering."],
      ["Redovisnings- och juridiska register:", "6 år i enlighet med finsk bokföringslag (Kirjanpitolaki 1997/1336)."],
      ["Kontouppgifter:", "Bevaras tills du avslutar ditt konto, med hänsyn till lagstadgade krav."],
    ],
    et: [
      ["Aktiivsed päringud ja projektid:", "Säilitatakse projekti kestuse ja sellele järgneva perioodi jooksul vastavalt kohaldatavale Soome õigusele."],
      ["Paigaldajate avaldused:", "Säilitamisperiood kinnitatakse enne avalikku käivitamist."],
      ["Raamatupidamis- ja juriidilised andmed:", "6 aastat vastavalt Soome raamatupidamisseadusele (Kirjanpitolaki 1997/1336)."],
      ["Kontoandmed:", "Säilitatakse kuni konto sulgemiseni, arvestades seaduslikke säilitamisnõudeid."],
    ],
    da: [
      ["Aktive forespørgsler og projekter:", "Opbevares i projektets varighed og en periode derefter i henhold til gældende finsk lov."],
      ["Installatøransøgninger:", "Opbevaringsperioden bekræftes inden offentlig lancering."],
      ["Regnskabs- og juridiske registre:", "6 år i overensstemmelse med finsk regnskabslov (Kirjanpitolaki 1997/1336)."],
      ["Kontodata:", "Opbevares, indtil du lukker din konto, med forbehold for lovpligtige opbevaringskrav."],
    ],
  };
  const list = rows[locale] ?? rows.en;
  return (
    <div className="space-y-2 text-sm text-muted-foreground">
      {list.map(([key, val], i) => (
        <p key={i}><strong>{key}</strong> {val}</p>
      ))}
    </div>
  );
}

function RightsList({ locale }: { locale: string }) {
  const items: Record<string, string[]> = {
    en: [
      "Right of access — to obtain a copy of your personal data",
      "Right to rectification — to correct inaccurate data",
      "Right to erasure — to request deletion of your data, subject to legal retention requirements",
      "Right to restriction — to limit how we process your data in certain circumstances",
      "Right to data portability — to receive your data in a structured, machine-readable format",
      "Right to object — to object to processing based on legitimate interests",
    ],
    fi: [
      "Oikeus saada pääsy tietoihin — pyytää kopio henkilötiedoistasi",
      "Oikeus tietojen oikaisemiseen — korjata virheelliset tiedot",
      "Oikeus tietojen poistamiseen — pyytää tietojesi poistamista, lakisääteiset säilytysvelvoitteet huomioiden",
      "Oikeus käsittelyn rajoittamiseen — rajoittaa tietojesi käsittelyä tietyissä tilanteissa",
      "Oikeus tietojen siirrettävyyteen — saada tietosi jäsennellyssä, koneluettavassa muodossa",
      "Vastustamisoikeus — vastustaa oikeutettuihin etuihin perustuvaa käsittelyä",
    ],
    sv: [
      "Rätt till tillgång — att erhålla en kopia av dina personuppgifter",
      "Rätt till rättelse — att korrigera felaktiga uppgifter",
      "Rätt till radering — att begära radering av dina uppgifter, med hänsyn till lagstadgade krav",
      "Rätt till begränsning — att begränsa behandlingen av dina uppgifter i vissa situationer",
      "Rätt till dataportabilitet — att ta emot dina uppgifter i ett strukturerat, maskinläsbart format",
      "Rätt att invända — att invända mot behandling baserad på berättigade intressen",
    ],
    et: [
      "Juurdepääsuõigus — saada koopia oma isikuandmetest",
      "Parandamise õigus — parandada ebaõiged andmed",
      "Kustutamise õigus — nõuda andmete kustutamist, arvestades seaduslikke säilitamisnõudeid",
      "Piiramise õigus — piirata andmete töötlemist teatud olukordades",
      "Andmete ülekantavuse õigus — saada andmed struktureeritud, masinloetavas vormingus",
      "Vastuväite õigus — esitada vastuväide seaduslikel huvidel põhinevale töötlemisele",
    ],
    da: [
      "Ret til indsigt — at få en kopi af dine personoplysninger",
      "Ret til berigtigelse — at korrigere unøjagtige oplysninger",
      "Ret til sletning — at anmode om sletning af dine oplysninger, med forbehold for lovpligtige opbevaringskrav",
      "Ret til begrænsning — at begrænse behandlingen af dine oplysninger i visse situationer",
      "Ret til dataportabilitet — at modtage dine oplysninger i et struktureret, maskinlæsbart format",
      "Ret til at gøre indsigelse — at gøre indsigelse mod behandling baseret på legitime interesser",
    ],
  };
  const list = items[locale] ?? items.en;
  return (
    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
      {list.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}
