import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { useUser, SignIn, SignUp } from "@clerk/react";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, UploadCloud, FileCheck2, Lock, Info } from "lucide-react";
import { Progress } from "@/components/ui/progress";

// ─── Constants ────────────────────────────────────────────────────────────────

const DRAFT_KEY = 'procura_installer_draft';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const CAPABILITIES = [
  { id: "residential_ess", label: "Residential Energy Storage Systems (ESS)" },
  { id: "commercial_ess_small", label: "Commercial ESS 50–250 kW" },
  { id: "commercial_ess_large", label: "Commercial ESS 251–1,000 kW" },
  { id: "commercial_ess_enterprise", label: "Commercial ESS >1,000 kW (large-scale / utility-scale)" },
  { id: "residential_solar", label: "Residential Solar PV" },
  { id: "commercial_solar", label: "Commercial Solar PV" },
  { id: "ev_charging", label: "EV charging installation" },
  { id: "grid_connection", label: "Grid connection works" },
  { id: "hybrid_inverter", label: "Hybrid inverter / AC-coupled systems" },
  { id: "dc_coupled", label: "DC-coupled / DC-optimised systems" },
];

const DOC_SLOTS = [
  { id: "elec_licence", label: "Electrical Contractor Licence (Sähköurakoitsijalupa)" },
  { id: "tukes", label: "Tukes Registration Certificate" },
  { id: "seti_kiwa", label: "SETI or Kiwa Certification" },
  { id: "liability", label: "Public Liability Insurance Certificate" },
  { id: "indemnity", label: "Professional Indemnity Certificate" },
  { id: "iso", label: "ISO 9001 or Quality Certification" },
];

const STEPS = [
  "Company & Contact",
  "Service Area",
  "Qualifications & Docs",
  "Experience",
  "Insurance",
  "About",
  "Procurement & Capacity",
  "Pricing Profile",
];

const PROCUREMENT_MODELS = [
  { id: "labour_only", label: "Labour only", desc: "Customer or Procura supplies all equipment" },
  { id: "procura_bos", label: "Procura equipment + installer BOS", desc: "Main equipment from Procura, installer supplies BOS/accessories" },
  { id: "installer_complete", label: "Installer-complete system", desc: "Installer supplies and installs full system" },
  { id: "any", label: "Any model", desc: "Flexible — will discuss per project" },
];

const LEAD_TIMES = ["1–2 weeks", "2–4 weeks", "4–8 weeks", "8+ weeks", "Case by case"];
const SURVEY_POLICIES = ["Free of charge", "Fee charged — credited against installation", "Fee charged (non-refundable)"];
const CRANE_POLICIES = ["Not required for typical work", "Arranged by us (variable cost)", "Client to arrange", "Case by case"];
const WARRANTY_MONTHS = ["12 months", "24 months", "36 months", "Other (specify in notes)"];
const PRICING_VALIDITY = ["30 days", "60 days", "90 days", "180 days"];

const FINLAND_REGIONS: { region: string; municipalities: string[] }[] = [
  { region: "Uusimaa", municipalities: ["Helsinki","Espoo","Vantaa","Kauniainen","Hyvinkää","Järvenpää","Kerava","Kirkkonummi","Lohja","Nurmijärvi","Porvoo","Sipoo","Tuusula","Vihti","Mäntsälä","Raasepori","Loviisa","Inkoo","Karkkila","Hanko","Siuntio","Pornainen","Askola","Myrskylä","Pukkila","Lapinjärvi"] },
  { region: "Varsinais-Suomi", municipalities: ["Turku","Kaarina","Raisio","Naantali","Salo","Loimaa","Uusikaupunki","Paimio","Somero","Parainen","Aura","Lieto","Mynämäki","Nousiainen","Pöytyä","Rusko","Kustavi","Taivassalo","Kemiönsaari","Masku","Marttila","Oripää","Pyhäranta","Laitila","Vehmaa","Tarvasjoki"] },
  { region: "Satakunta", municipalities: ["Pori","Rauma","Harjavalta","Kankaanpää","Huittinen","Eura","Ulvila","Kokemäki","Nakkila","Säkylä","Eurajoki","Pomarkku","Merikarvia","Siikainen","Jämijärvi"] },
  { region: "Kanta-Häme", municipalities: ["Hämeenlinna","Riihimäki","Forssa","Hattula","Hämeenkoski","Janakkala","Jokioinen","Loppi","Renko","Tammela","Ypäjä"] },
  { region: "Pirkanmaa", municipalities: ["Tampere","Nokia","Ylöjärvi","Kangasala","Lempäälä","Pirkkala","Valkeakoski","Mänttä-Vilppula","Ikaalinen","Virrat","Parkano","Hämeenkyrö","Ruovesi","Orivesi","Urjala","Vesilahti","Punkalaidun","Akaa","Pälkäne","Kihniö","Juupajoki","Sastamala"] },
  { region: "Päijät-Häme", municipalities: ["Lahti","Heinola","Hollola","Orimattila","Asikkala","Kärkölä","Padasjoki","Sysmä","Hartola"] },
  { region: "Kymenlaakso", municipalities: ["Kotka","Kouvola","Hamina","Pyhtää","Virolahti","Miehikkälä","Iitti"] },
  { region: "Etelä-Karjala", municipalities: ["Lappeenranta","Imatra","Lemi","Luumäki","Parikkala","Rautjärvi","Ruokolahti","Savitaipale","Taipalsaari"] },
  { region: "Etelä-Savo", municipalities: ["Mikkeli","Savonlinna","Pieksämäki","Hirvensalmi","Joroinen","Juva","Kangasniemi","Mäntyharju","Pertunmaa","Puumala","Rantasalmi","Enonkoski","Heinävesi","Sulkava"] },
  { region: "Pohjois-Savo", municipalities: ["Kuopio","Iisalmi","Varkaus","Suonenjoki","Keitele","Kiuruvesi","Lapinlahti","Leppävirta","Maaninka","Pielavesi","Rautalampi","Rautavaara","Siilinjärvi","Sonkajärvi","Tervo","Tuusniemi","Vesanto","Kaavi"] },
  { region: "Pohjois-Karjala", municipalities: ["Joensuu","Kitee","Lieksa","Nurmes","Outokumpu","Ilomantsi","Juuka","Kontiolahti","Liperi","Polvijärvi","Rääkkylä","Tohmajärvi","Valtimo"] },
  { region: "Keski-Suomi", municipalities: ["Jyväskylä","Jämsä","Keuruu","Saarijärvi","Viitasaari","Äänekoski","Hankasalmi","Joutsa","Kannonkoski","Karstula","Kinnula","Kivijärvi","Konnevesi","Kyyjärvi","Laukaa","Luhanka","Multia","Muurame","Petäjävesi","Pihtipudas","Toivakka","Uurainen"] },
  { region: "Etelä-Pohjanmaa", municipalities: ["Seinäjoki","Alajärvi","Alavus","Evijärvi","Ilmajoki","Isojoki","Isokyrö","Karijoki","Kauhajoki","Kauhava","Kuortane","Kurikka","Lappajärvi","Lapua","Soini","Teuva","Vimpeli","Ähtäri"] },
  { region: "Pohjanmaa", municipalities: ["Vaasa","Kaskinen","Kristiinankaupunki","Laihia","Maalahti","Mustasaari","Närpiö","Pedersöre","Pietarsaari","Uusikaarlepyy","Vöyri","Korsnäs","Luoto","Kruunupyy"] },
  { region: "Keski-Pohjanmaa", municipalities: ["Kokkola","Halsua","Kannus","Kaustinen","Lestijärvi","Perho","Toholampi","Veteli"] },
  { region: "Pohjois-Pohjanmaa", municipalities: ["Oulu","Raahe","Ylivieska","Kalajoki","Nivala","Haapajärvi","Haapavesi","Ii","Kempele","Kuusamo","Liminka","Muhos","Oulainen","Pudasjärvi","Pyhäjoki","Pyhäjärvi","Siikajoki","Taivalkoski","Tyrnävä","Utajärvi","Alavieska","Kärsämäki","Merijärvi","Pyhäntä","Sievi","Siikalatva"] },
  { region: "Kainuu", municipalities: ["Kajaani","Hyrynsalmi","Kuhmo","Paltamo","Puolanka","Ristijärvi","Sotkamo","Suomussalmi"] },
  { region: "Lappi", municipalities: ["Rovaniemi","Kemi","Tornio","Kemijärvi","Sodankylä","Inari","Enontekiö","Kolari","Muonio","Pelkosenniemi","Pello","Posio","Ranua","Salla","Savukoski","Simo","Tervola","Utsjoki","Ylitornio","Kittilä","Keminmaa"] },
  { region: "Ahvenanmaa / Åland", municipalities: ["Maarianhamina","Brändö","Eckerö","Finström","Föglö","Geta","Hammarland","Jomala","Kumlinge","Kökar","Lemland","Lumparland","Saltvik","Sottunga","Sund","Vårdö"] },
];
const ALL_MUNICIPALITIES = FINLAND_REGIONS.flatMap(r => r.municipalities);
const COMMERCIAL_BANDS = [
  "50–100 kW",
  "101–250 kW",
  "251–500 kW",
  "501–750 kW",
  "751–1,000 kW",
];

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface FormData {
  // Stage 1: Company & Contact
  companyName: string; businessId: string; website: string; yearsInBusiness: string;
  contactName: string; email: string; phone: string;
  // Service Area
  municipality: string; regionsServed: string; operatingAreaDescription: string;
  // Capabilities + Qualifications
  electricalContractorLicence: string; licenceHolderName: string;
  licenceRegistrationNumber: string; tukesRegistrationNumber: string; setiOrKiwaNumber: string;
  capabilities: string[];
  // Experience
  brandsInstalled: string; essInstallationsLast12Months: string; largestProjectKwh: string;
  maxCommercialEssKw: string; maxSolarKwp: string; references: string;
  // Insurance
  publicLiabilityInsurer: string; publicLiabilityPolicyNumber: string; publicLiabilityExpiry: string;
  publicLiabilityCoverageAmount: string;
  hasProfessionalIndemnity: string;
  professionalIndemnityInsurer: string; professionalIndemnityExpiry: string;
  professionalIndemnityCoverageAmount: string;
  hasIso9001: string; otherCertifications: string;
  // About
  teamDescription: string;

  // Stage 2: Procurement & Capacity (Step 6)
  procurementModel: string;
  customerEquipment: string; // "yes" | "no" | "subject_to_approval"
  minProjectValueEur: string;
  minCommercialEssKw: string;
  crewCount: string;
  electricianCount: string;
  residentialInstallsPerWeek: string;
  commercialProjectsPerMonth: string;
  typicalLeadTime: string;

  // Stage 2: Pricing Profile (Step 7)
  electricianRateEurH: string;
  assistantRateEurH: string;
  callOutChargeEur: string;
  travelPolicy: string; // "included_radius" | "per_km" | "negotiated"
  travelIncludedRadiusKm: string;
  travelRateEurKm: string;
  cableSimpleEurM: string;
  cableConcealedEurM: string;
  trenchingEurM: string;
  penetrationEurEach: string;
  cuUpgradeEur: string;
  ctMeteringEur: string;
  commissioningEur: string;
  siteSurveyPolicy: string;
  craneLiftingPolicy: string;
  labourWarranty: string;
  pricingValidityDays: string;
  pricingNotes: string;

  // Residential benchmarks (standard assumptions)
  benchmarkEss10kwhEur: string;
  benchmarkEss15kwhEur: string;
  benchmarkEss20kwhEur: string;
  benchmarkEssAdditionalKwhEur: string;
  benchmarkSolar10kwEur: string;
  benchmarkSolarPerKwEur: string;

  // Commercial band pricing (stored as structured data)
  commercialBands: Record<string, { labour: string; bos: string; commissioning: string; engineering: string; civil: string; logistics: string }>;
}

interface UploadedDoc {
  docId: string; label: string; objectPath: string;
  name: string; contentType: string; size: number;
}

// ─── Initial State ─────────────────────────────────────────────────────────────

const INIT_BANDS = Object.fromEntries(
  COMMERCIAL_BANDS.map(b => [b, { labour: "", bos: "", commissioning: "", engineering: "", civil: "", logistics: "" }])
);

const INIT: FormData = {
  companyName: "", businessId: "", website: "", yearsInBusiness: "",
  contactName: "", email: "", phone: "",
  municipality: "", regionsServed: "", operatingAreaDescription: "",
  electricalContractorLicence: "yes", licenceHolderName: "",
  licenceRegistrationNumber: "", tukesRegistrationNumber: "", setiOrKiwaNumber: "",
  capabilities: [],
  brandsInstalled: "", essInstallationsLast12Months: "", largestProjectKwh: "",
  maxCommercialEssKw: "", maxSolarKwp: "", references: "",
  publicLiabilityInsurer: "", publicLiabilityPolicyNumber: "", publicLiabilityExpiry: "",
  publicLiabilityCoverageAmount: "",
  hasProfessionalIndemnity: "yes",
  professionalIndemnityInsurer: "", professionalIndemnityExpiry: "",
  professionalIndemnityCoverageAmount: "",
  hasIso9001: "no", otherCertifications: "",
  teamDescription: "",

  procurementModel: "", customerEquipment: "", minProjectValueEur: "",
  minCommercialEssKw: "", crewCount: "", electricianCount: "",
  residentialInstallsPerWeek: "", commercialProjectsPerMonth: "", typicalLeadTime: "",

  electricianRateEurH: "", assistantRateEurH: "", callOutChargeEur: "",
  travelPolicy: "", travelIncludedRadiusKm: "", travelRateEurKm: "",
  cableSimpleEurM: "", cableConcealedEurM: "", trenchingEurM: "", penetrationEurEach: "",
  cuUpgradeEur: "", ctMeteringEur: "", commissioningEur: "",
  siteSurveyPolicy: "", craneLiftingPolicy: "", labourWarranty: "", pricingValidityDays: "",
  pricingNotes: "",
  benchmarkEss10kwhEur: "", benchmarkEss15kwhEur: "", benchmarkEss20kwhEur: "",
  benchmarkEssAdditionalKwhEur: "", benchmarkSolar10kwEur: "", benchmarkSolarPerKwEur: "",
  commercialBands: INIT_BANDS,
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function InstallerRegisterPage() {
  const { isLoaded: clerkLoaded, isSignedIn, user } = useUser();
  const [showRegSignUp, setShowRegSignUp] = useState(true);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState<Record<string, boolean>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<FormData>(INIT);
  const [draftSaved, setDraftSaved] = useState(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Draft: Restore from server on sign-in ────────────────────────────────
  useEffect(() => {
    if (!isSignedIn) return;
    (async () => {
      try {
        const res = await fetch(`${BASE}/api/installer-applications/draft`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          if (data?.form?.companyName) {
            setForm(data.form);
            if (data.uploadedDocs) setUploadedDocs(data.uploadedDocs);
            if (typeof data.step === "number") setStep(data.step);
          }
        } else {
          // Fall back to localStorage
          try {
            const raw = localStorage.getItem(DRAFT_KEY);
            if (raw) {
              const saved = JSON.parse(raw);
              if (saved?.form?.companyName) {
                setForm(saved.form);
                if (saved.uploadedDocs) setUploadedDocs(saved.uploadedDocs);
                if (typeof saved.step === "number") setStep(saved.step);
              }
            }
          } catch {}
        }
      } catch {
        // Fall back to localStorage
        try {
          const raw = localStorage.getItem(DRAFT_KEY);
          if (raw) {
            const saved = JSON.parse(raw);
            if (saved?.form?.companyName) {
              setForm(saved.form);
              if (saved.uploadedDocs) setUploadedDocs(saved.uploadedDocs);
              if (typeof saved.step === "number") setStep(saved.step);
            }
          }
        } catch {}
      }
    })();
  }, [isSignedIn]);

  // ─── Draft: Save to localStorage on changes ───────────────────────────────
  useEffect(() => {
    if (!isSignedIn) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, uploadedDocs, step }));
    } catch {}
  }, [form, uploadedDocs, step, isSignedIn]);

  // ─── Draft: Autosave to server (debounced 2.5s) ───────────────────────────
  useEffect(() => {
    if (!isSignedIn) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(async () => {
      try {
        await fetch(`${BASE}/api/installer-applications/draft`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ form, uploadedDocs, step }),
        });
      } catch {}
    }, 2500);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [form, uploadedDocs, step, isSignedIn]);

  const set = (field: keyof FormData, value: string) =>
    setForm(f => ({ ...f, [field]: value }));

  const toggleCapability = (id: string) =>
    setForm(f => ({
      ...f,
      capabilities: f.capabilities.includes(id)
        ? f.capabilities.filter(c => c !== id)
        : [...f.capabilities, id],
    }));

  const setBand = (band: string, field: string, value: string) =>
    setForm(f => ({
      ...f,
      commercialBands: {
        ...f.commercialBands,
        [band]: { ...f.commercialBands[band], [field]: value },
      },
    }));

  async function handleDocUpload(docId: string, label: string, file: File) {
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(file.type)) {
      setUploadErrors(p => ({ ...p, [docId]: "Only PDF, JPEG, or PNG files are accepted." }));
      return;
    }
    setUploadingDocs(p => ({ ...p, [docId]: true }));
    setUploadErrors(p => { const n = { ...p }; delete n[docId]; return n; });
    try {
      const urlRes = await fetch("/api/installer-applications/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type }),
      });
      if (!urlRes.ok) throw new Error("Could not prepare upload. Please try again.");
      const { uploadURL, objectPath } = await urlRes.json();
      const putRes = await fetch(uploadURL, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!putRes.ok) throw new Error("File upload failed. Please try again.");
      setUploadedDocs(prev => {
        const filtered = prev.filter(d => d.docId !== docId);
        return [...filtered, { docId, label, objectPath, name: file.name, contentType: file.type, size: file.size }];
      });
    } catch (err: any) {
      setUploadErrors(p => ({ ...p, [docId]: err.message || "Upload failed" }));
    } finally {
      setUploadingDocs(p => ({ ...p, [docId]: false }));
    }
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      // Assemble pricing profile for Stage 2 (stored separately as JSON)
      const pricingProfile = {
        procurementModel: form.procurementModel,
        customerEquipment: form.customerEquipment,
        minProjectValueEur: form.minProjectValueEur,
        minCommercialEssKw: form.minCommercialEssKw,
        crewCount: form.crewCount,
        electricianCount: form.electricianCount,
        residentialInstallsPerWeek: form.residentialInstallsPerWeek,
        commercialProjectsPerMonth: form.commercialProjectsPerMonth,
        typicalLeadTime: form.typicalLeadTime,
        rates: {
          electricianRateEurH: form.electricianRateEurH,
          assistantRateEurH: form.assistantRateEurH,
          callOutChargeEur: form.callOutChargeEur,
          travelPolicy: form.travelPolicy,
          travelIncludedRadiusKm: form.travelIncludedRadiusKm,
          travelRateEurKm: form.travelRateEurKm,
          cableSimpleEurM: form.cableSimpleEurM,
          cableConcealedEurM: form.cableConcealedEurM,
          trenchingEurM: form.trenchingEurM,
          penetrationEurEach: form.penetrationEurEach,
          cuUpgradeEur: form.cuUpgradeEur,
          ctMeteringEur: form.ctMeteringEur,
          commissioningEur: form.commissioningEur,
          siteSurveyPolicy: form.siteSurveyPolicy,
          craneLiftingPolicy: form.craneLiftingPolicy,
          labourWarranty: form.labourWarranty,
          pricingValidityDays: form.pricingValidityDays,
          notes: form.pricingNotes,
        },
        residentialBenchmarks: {
          ess10kwhEur: form.benchmarkEss10kwhEur,
          ess15kwhEur: form.benchmarkEss15kwhEur,
          ess20kwhEur: form.benchmarkEss20kwhEur,
          essAdditionalKwhEur: form.benchmarkEssAdditionalKwhEur,
          solar10kwEur: form.benchmarkSolar10kwEur,
          solarPerKwEur: form.benchmarkSolarPerKwEur,
        },
        commercialBands: form.commercialBands,
        publicLiabilityCoverageAmount: form.publicLiabilityCoverageAmount,
        professionalIndemnityCoverageAmount: form.professionalIndemnityCoverageAmount,
      };

      const res = await fetch("/api/installer-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clerkUserId: user?.id,
          companyName: form.companyName,
          businessId: form.businessId,
          website: form.website,
          yearsInBusiness: form.yearsInBusiness,
          contactName: form.contactName,
          email: form.email,
          phone: form.phone,
          municipality: form.municipality,
          regionsServed: form.regionsServed,
          operatingAreaDescription: form.operatingAreaDescription,
          electricalContractorLicence: form.electricalContractorLicence,
          licenceHolderName: form.licenceHolderName,
          licenceRegistrationNumber: form.licenceRegistrationNumber,
          tukesRegistrationNumber: form.tukesRegistrationNumber,
          setiOrKiwaNumber: form.setiOrKiwaNumber,
          capabilities: JSON.stringify(form.capabilities),
          brandsInstalled: form.brandsInstalled,
          essInstallationsLast12Months: form.essInstallationsLast12Months,
          largestProjectKwh: form.largestProjectKwh,
          publicLiabilityInsurer: form.publicLiabilityInsurer,
          publicLiabilityPolicyNumber: form.publicLiabilityPolicyNumber,
          publicLiabilityExpiry: form.publicLiabilityExpiry,
          hasProfessionalIndemnity: form.hasProfessionalIndemnity,
          professionalIndemnityInsurer: form.professionalIndemnityInsurer,
          professionalIndemnityExpiry: form.professionalIndemnityExpiry,
          hasIso9001: form.hasIso9001,
          otherCertifications: form.otherCertifications,
          teamDescription: form.teamDescription,
          pricingProfile: JSON.stringify(pricingProfile),
          uploadedDocuments: JSON.stringify(
            uploadedDocs.map(d => ({
              label: d.label, objectPath: d.objectPath,
              name: d.name, contentType: d.contentType, size: d.size,
            }))
          ),
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();

      // Clear draft on successful submission
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      if (isSignedIn) {
        try {
          await fetch(`${BASE}/api/installer-applications/draft`, { method: "DELETE", credentials: "include" });
        } catch {}
      }

      setSubmitted(data.applicationNumber);
    } catch (e: any) {
      setError(e.message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // ─── Early return: Clerk loading ──────────────────────────────────────────
  if (!clerkLoaded) {
    return (
      <PublicLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </PublicLayout>
    );
  }

  // ─── Early return: Not signed in ──────────────────────────────────────────
  if (!isSignedIn) {
    return (
      <PublicLayout>
        <div className="flex min-h-[calc(100dvh-4rem)] items-center justify-center bg-muted/30 px-4 py-20">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">Join Our Installer Network</h1>
              <p className="text-muted-foreground text-sm">
                First, create your account. This lets you save your progress and access the portal once approved.
              </p>
            </div>
            <div className="flex gap-2 mb-6">
              <Button
                variant={showRegSignUp ? "default" : "outline"}
                className="flex-1"
                onClick={() => setShowRegSignUp(true)}
              >
                Create Account
              </Button>
              <Button
                variant={!showRegSignUp ? "default" : "outline"}
                className="flex-1"
                onClick={() => setShowRegSignUp(false)}
              >
                Sign In
              </Button>
            </div>
            {showRegSignUp
              ? <SignUp routing="hash" />
              : <SignIn routing="hash" />
            }
          </div>
        </div>
      </PublicLayout>
    );
  }

  // ─── Success Screen ────────────────────────────────────────────────────────

  if (submitted) {
    return (
      <PublicLayout>
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-muted/30 py-20 px-4">
          <div className="max-w-lg w-full bg-card border border-border rounded-xl p-10 text-center shadow-sm">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h1 className="text-2xl font-bold mb-3">Application Received</h1>
            <p className="text-muted-foreground mb-2">Thank you for applying to the Procura ESS installer network.</p>
            <p className="text-muted-foreground mb-6">
              We'll review your application and be in touch within <strong>5 business days</strong>.
            </p>
            <div className="bg-muted/50 rounded-lg p-4 mb-6">
              <p className="text-xs text-muted-foreground mb-1">Your reference number</p>
              <p className="text-xl font-mono font-bold text-foreground">{submitted}</p>
            </div>
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Return to Home</Link>
            </Button>
          </div>
        </div>
      </PublicLayout>
    );
  }

  // ─── Form ──────────────────────────────────────────────────────────────────

  return (
    <PublicLayout>
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-20">
        <div className="container mx-auto max-w-3xl px-4">
          <Button variant="ghost" asChild className="mb-6 -ml-4 text-muted-foreground hover:text-foreground">
            <Link href="/"><ArrowLeft className="w-4 h-4 mr-2" />Back to home</Link>
          </Button>

          <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
            {/* Header */}
            <div className="p-8 md:p-10 border-b border-border bg-muted/10">
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Join Our Installer Network</h1>
              <p className="text-muted-foreground leading-relaxed mb-2">
                <span className="font-medium">Stage 1</span> collects your company credentials for verification.{" "}
                <span className="font-medium">Stage 2</span> captures confidential pricing — optional at application and can be completed after approval if preferred.
              </p>
              <p className="text-sm text-muted-foreground mb-4">Applications reviewed within 5 business days.</p>
              {/* Progress */}
              <div className="space-y-2 mt-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground">{STEPS[step]}</span>
                  <span className="text-muted-foreground text-xs">Step {step + 1} of {STEPS.length}</span>
                </div>
                <Progress value={Math.round(((step + 1) / STEPS.length) * 100)} className="h-2" />
                {step >= 6 && (
                  <div className="flex items-center gap-2 text-xs text-primary bg-primary/10 rounded-lg px-3 py-2 mt-2">
                    <Lock className="w-3 h-3" />
                    Stage 2 — Confidential Pricing Profile. This information is strictly internal and never shared with customers.
                  </div>
                )}
              </div>
            </div>

            <div className="p-8 md:p-10 space-y-6">

              {/* ── Step 0: Company & Contact ── */}
              {step === 0 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Company Identity</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Company Name *">
                      <Input value={form.companyName} onChange={e => set("companyName", e.target.value)} placeholder="Asennuspalvelut Oy" />
                    </Field>
                    <Field label="Finnish Business ID (Y-tunnus)" hint="Format: 1234567-8">
                      <Input value={form.businessId} onChange={e => set("businessId", e.target.value)} placeholder="1234567-8" />
                    </Field>
                    <Field label="Website">
                      <Input type="url" value={form.website} onChange={e => set("website", e.target.value)} placeholder="https://example.fi" />
                    </Field>
                    <Field label="Years in Business">
                      <Input value={form.yearsInBusiness} onChange={e => set("yearsInBusiness", e.target.value)} placeholder="e.g. 8" />
                    </Field>
                  </div>
                  <h2 className="text-lg font-semibold pt-2">Contact Person</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Full Name *">
                      <Input value={form.contactName} onChange={e => set("contactName", e.target.value)} placeholder="Matti Meikäläinen" />
                    </Field>
                    <Field label="Email Address *">
                      <Input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="matti@example.fi" />
                    </Field>
                    <Field label="Phone *">
                      <Input type="tel" value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+358 40 123 4567" />
                    </Field>
                  </div>
                </div>
              )}

              {/* ── Step 1: Service Area ── */}
              {step === 1 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Service Area</h2>
                  <Field label="Primary Municipality *">
                    <Input value={form.municipality} onChange={e => set("municipality", e.target.value)} placeholder="e.g. Helsinki" />
                  </Field>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium leading-none">All Regions &amp; Municipalities Served</label>
                      <span className="text-xs text-muted-foreground">
                        {(() => {
                          const sel = form.regionsServed ? form.regionsServed.split(",").filter(Boolean) : [];
                          if (sel.length === 0) return "None selected";
                          if (sel.length >= ALL_MUNICIPALITIES.length) return "🇫🇮 Nationwide";
                          return `${sel.length} municipalities`;
                        })()}
                      </span>
                    </div>
                    <label className="flex items-center gap-3 p-3 border-2 border-primary/30 bg-primary/5 rounded-lg cursor-pointer hover:bg-primary/10 transition-colors">
                      <Checkbox
                        checked={form.regionsServed.split(",").filter(Boolean).length >= ALL_MUNICIPALITIES.length}
                        onCheckedChange={(checked) => {
                          if (checked) set("regionsServed", ALL_MUNICIPALITIES.join(","));
                          else set("regionsServed", "");
                        }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-primary">🇫🇮 Nationwide — all Finnish municipalities</p>
                        <p className="text-xs text-muted-foreground">We serve or are willing to travel to all regions in Finland</p>
                      </div>
                    </label>
                    <p className="text-xs text-muted-foreground px-1">Or select individual regions and municipalities below:</p>
                    <div className="space-y-4 max-h-80 overflow-y-auto border border-border rounded-lg p-3">
                      {FINLAND_REGIONS.map(({ region, municipalities }) => {
                        const selected = form.regionsServed.split(",").filter(Boolean);
                        const allInRegion = municipalities.every(m => selected.includes(m));
                        const someInRegion = !allInRegion && municipalities.some(m => selected.includes(m));
                        return (
                          <div key={region} className="space-y-1.5">
                            <label className="flex items-center gap-2 cursor-pointer group">
                              <Checkbox
                                checked={allInRegion}
                                className={someInRegion ? "opacity-60" : ""}
                                onCheckedChange={(checked) => {
                                  const cur = new Set(selected);
                                  if (checked) municipalities.forEach(m => cur.add(m));
                                  else municipalities.forEach(m => cur.delete(m));
                                  set("regionsServed", Array.from(cur).join(","));
                                }}
                              />
                              <span className="text-sm font-semibold group-hover:text-primary transition-colors">{region}</span>
                              <span className="text-xs text-muted-foreground ml-auto">
                                {municipalities.filter(m => selected.includes(m)).length}/{municipalities.length}
                              </span>
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 pl-6">
                              {municipalities.map(m => (
                                <label key={m} className="flex items-center gap-1.5 text-xs py-0.5 cursor-pointer hover:text-primary transition-colors">
                                  <Checkbox
                                    checked={selected.includes(m)}
                                    onCheckedChange={(checked) => {
                                      const cur = new Set(selected);
                                      if (checked) cur.add(m);
                                      else cur.delete(m);
                                      set("regionsServed", Array.from(cur).join(","));
                                    }}
                                  />
                                  {m}
                                </label>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <Field label="Operating Area Notes">
                    <Textarea value={form.operatingAreaDescription} onChange={e => set("operatingAreaDescription", e.target.value)}
                      placeholder="Describe your typical operating radius, whether you travel for larger commercial projects, any travel surcharges, etc."
                      className="min-h-24 resize-y" />
                  </Field>

                  <div className="space-y-4">
                    <h2 className="text-lg font-semibold">Capabilities</h2>
                    <p className="text-sm text-muted-foreground">Select all that apply to your company.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {CAPABILITIES.map(cap => (
                        <div key={cap.id} className="flex items-center gap-3 p-3 border border-border rounded-lg hover:bg-muted/30 transition-colors cursor-pointer"
                          onClick={() => toggleCapability(cap.id)}>
                          <Checkbox id={cap.id} checked={form.capabilities.includes(cap.id)} onCheckedChange={() => toggleCapability(cap.id)} />
                          <label htmlFor={cap.id} className="text-sm cursor-pointer">{cap.label}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Step 2: Qualifications & Documents ── */}
              {step === 2 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Qualifications & Compliance</h2>
                  <Field label="Electrical Contractor Licence Holder?">
                    <RadioRow name="elicence" value={form.electricalContractorLicence} onChange={v => set("electricalContractorLicence", v)} options={["yes", "no"]} />
                  </Field>
                  {form.electricalContractorLicence === "yes" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/20 border border-border/50 rounded-lg">
                      <Field label="Licence Holder Name">
                        <Input value={form.licenceHolderName} onChange={e => set("licenceHolderName", e.target.value)} placeholder="Full name" />
                      </Field>
                      <Field label="Registration Number">
                        <Input value={form.licenceRegistrationNumber} onChange={e => set("licenceRegistrationNumber", e.target.value)} placeholder="Licence reg. number" />
                      </Field>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Tukes Registration Number" hint="if applicable">
                      <Input value={form.tukesRegistrationNumber} onChange={e => set("tukesRegistrationNumber", e.target.value)} placeholder="Tukes reg. number" />
                    </Field>
                    <Field label="SETI or Kiwa Certification Number" hint="if held">
                      <Input value={form.setiOrKiwaNumber} onChange={e => set("setiOrKiwaNumber", e.target.value)} placeholder="Cert. number" />
                    </Field>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-medium">Supporting Documents</h3>
                    <p className="text-sm text-muted-foreground">
                      Upload copies of key licences and certificates to speed up verification.
                      Accepted: PDF, JPG, PNG. Stored securely — visible only to Procura ESS staff.
                    </p>
                    <div className="space-y-2">
                      {DOC_SLOTS.map(doc => {
                        const uploaded = uploadedDocs.find(d => d.docId === doc.id);
                        const isUploading = uploadingDocs[doc.id];
                        const uploadError = uploadErrors[doc.id];
                        return (
                          <div key={doc.id} className="p-3 border border-border rounded-lg">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                {uploaded
                                  ? <FileCheck2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                                  : <UploadCloud className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
                                <span className="text-sm truncate">{doc.label}</span>
                              </div>
                              <label className={`cursor-pointer flex-shrink-0 ${isUploading ? "pointer-events-none opacity-50" : ""}`}>
                                <span className="text-xs px-2.5 py-1 rounded border border-border hover:bg-muted/50 transition-colors">
                                  {isUploading
                                    ? <><Loader2 className="w-3 h-3 inline animate-spin mr-1" />Uploading…</>
                                    : uploaded ? "Replace" : "Choose file"}
                                </span>
                                <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" disabled={isUploading}
                                  onChange={e => e.target.files?.[0] && handleDocUpload(doc.id, doc.label, e.target.files[0])} />
                              </label>
                            </div>
                            {uploaded && !isUploading && (
                              <p className="text-xs text-emerald-600 mt-1.5 ml-6">✓ {uploaded.name} ({(uploaded.size / 1024).toFixed(0)} KB)</p>
                            )}
                            {uploadError && (
                              <p className="text-xs text-destructive mt-1.5 ml-6">{uploadError}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Step 3: Experience ── */}
              {step === 3 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Experience & Track Record</h2>
                  <Field label="Brands Currently Installed">
                    <Input value={form.brandsInstalled} onChange={e => set("brandsInstalled", e.target.value)}
                      placeholder="e.g. SolarEdge, Fronius, Sungrow, Pixii, SMA, Sungrow, BSLBATT" />
                  </Field>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="ESS Installations Completed (Last 12 Months)">
                      <Input type="number" value={form.essInstallationsLast12Months} onChange={e => set("essInstallationsLast12Months", e.target.value)} placeholder="e.g. 24" />
                    </Field>
                    <Field label="Largest Single Project (kWh)">
                      <Input type="number" value={form.largestProjectKwh} onChange={e => set("largestProjectKwh", e.target.value)} placeholder="e.g. 500" />
                    </Field>
                    <Field label="Max Commercial ESS Installed (kW)" hint="largest single commercial project">
                      <Input type="number" value={form.maxCommercialEssKw} onChange={e => set("maxCommercialEssKw", e.target.value)} placeholder="e.g. 250 kW or leave blank" />
                    </Field>
                    <Field label="Max Solar PV Installed (kWp)" hint="largest single project">
                      <Input type="number" value={form.maxSolarKwp} onChange={e => set("maxSolarKwp", e.target.value)} placeholder="e.g. 200 kWp or leave blank" />
                    </Field>
                  </div>
                  <Field label="References" hint="optional — existing clients or notable projects">
                    <Textarea value={form.references} onChange={e => set("references", e.target.value)}
                      placeholder="e.g. 500 kWh ESS for Kiinteistö Oy Espoo (2023), 150 kWp rooftop solar for logistics company (2024)..."
                      className="min-h-24 resize-y" />
                  </Field>
                </div>
              )}

              {/* ── Step 4: Insurance ── */}
              {step === 4 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Insurance & Certification</h2>

                  <div className="space-y-4">
                    <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Public Liability Insurance</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Insurance Provider">
                        <Input value={form.publicLiabilityInsurer} onChange={e => set("publicLiabilityInsurer", e.target.value)} placeholder="e.g. If P&C Insurance" />
                      </Field>
                      <Field label="Policy Number">
                        <Input value={form.publicLiabilityPolicyNumber} onChange={e => set("publicLiabilityPolicyNumber", e.target.value)} placeholder="Policy number" />
                      </Field>
                      <Field label="Policy Expiry Date">
                        <Input type="date" value={form.publicLiabilityExpiry} onChange={e => set("publicLiabilityExpiry", e.target.value)} />
                      </Field>
                      <Field label="Coverage Amount (€)">
                        <Input type="number" value={form.publicLiabilityCoverageAmount} onChange={e => set("publicLiabilityCoverageAmount", e.target.value)} placeholder="e.g. 2000000" />
                      </Field>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Professional Indemnity</h3>
                    <Field label="Do you hold professional indemnity insurance?">
                      <RadioRow name="pi" value={form.hasProfessionalIndemnity} onChange={v => set("hasProfessionalIndemnity", v)} options={["yes", "no"]} />
                    </Field>
                    {form.hasProfessionalIndemnity === "yes" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/20 border border-border/50 rounded-lg">
                        <Field label="Insurer Name">
                          <Input value={form.professionalIndemnityInsurer} onChange={e => set("professionalIndemnityInsurer", e.target.value)} placeholder="e.g. Fennia" />
                        </Field>
                        <Field label="Policy Expiry Date">
                          <Input type="date" value={form.professionalIndemnityExpiry} onChange={e => set("professionalIndemnityExpiry", e.target.value)} />
                        </Field>
                        <Field label="Coverage Amount (€)">
                          <Input type="number" value={form.professionalIndemnityCoverageAmount} onChange={e => set("professionalIndemnityCoverageAmount", e.target.value)} placeholder="e.g. 1000000" />
                        </Field>
                      </div>
                    )}
                  </div>

                  <Field label="ISO 9001 or Equivalent Quality Cert">
                    <RadioRow name="iso" value={form.hasIso9001} onChange={v => set("hasIso9001", v)} options={["yes", "no"]} />
                  </Field>
                  <Field label="Any Other Relevant Certifications">
                    <Textarea value={form.otherCertifications} onChange={e => set("otherCertifications", e.target.value)}
                      placeholder="List any other certifications, quality marks, or industry memberships..."
                      className="min-h-24 resize-y" />
                  </Field>
                </div>
              )}

              {/* ── Step 5: About ── */}
              {step === 5 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">About Your Company</h2>
                  <Field label="Team & Operating Model">
                    <Textarea value={form.teamDescription} onChange={e => set("teamDescription", e.target.value)}
                      placeholder="Tell us about your team size, how you operate, subcontractor usage, quality assurance approach, and anything else relevant..."
                      className="min-h-40 resize-y" />
                  </Field>
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg text-sm text-primary">
                    <p className="font-medium mb-1">Almost there — two more steps</p>
                    <p>Steps 7 and 8 collect confidential procurement preferences and pricing. This information is internal only and never shared with customers.</p>
                  </div>
                </div>
              )}

              {/* ── Step 6: Procurement & Capacity (Stage 2) ── */}
              {step === 6 && (
                <div className="space-y-8">
                  {/* Stage 2 optional notice */}
                  <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 dark:bg-blue-950/30 dark:border-blue-700 rounded-lg px-4 py-3">
                    <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-0.5">Stage 2 is optional at this stage</p>
                      <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                        You can submit your Stage 1 application now using the button below and provide
                        your procurement and pricing profile later — for example, once your application
                        has been reviewed. Stage 2 information is strictly internal and is never shared
                        with customers.
                      </p>
                    </div>
                  </div>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Equipment Supply Model</h2>
                    <p className="text-sm text-muted-foreground">How do you typically want to work with Procura ESS on equipment?</p>
                    <div className="space-y-2">
                      {PROCUREMENT_MODELS.map(m => (
                        <div key={m.id}
                          className={`p-4 border rounded-xl cursor-pointer transition-all ${form.procurementModel === m.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"}`}
                          onClick={() => set("procurementModel", m.id)}>
                          <div className="flex items-start gap-3">
                            <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 transition-colors
                              ${form.procurementModel === m.id ? "border-primary bg-primary" : "border-muted-foreground/40"}`} />
                            <div>
                              <p className="font-medium text-sm">{m.label}</p>
                              <p className="text-xs text-muted-foreground">{m.desc}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Customer-Supplied Equipment</h2>
                    <p className="text-sm text-muted-foreground">Will you install equipment sourced directly by the customer (not via Procura)?</p>
                    <RadioRow name="custEq" value={form.customerEquipment}
                      onChange={v => set("customerEquipment", v)}
                      options={["yes", "no", "subject_to_approval"]}
                      labels={["Yes", "No", "Subject to approval"]} />
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Project Minimums</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Minimum project value (€)" hint="below which you do not quote">
                        <Input value={form.minProjectValueEur} onChange={e => set("minProjectValueEur", e.target.value)} placeholder="e.g. 3,000 or None" />
                      </Field>
                      <Field label="Minimum commercial ESS (kW)" hint="smallest commercial project you take on">
                        <Input value={form.minCommercialEssKw} onChange={e => set("minCommercialEssKw", e.target.value)} placeholder="e.g. 50 kW or None" />
                      </Field>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Operational Capacity</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Installation crews">
                        <Input type="number" value={form.crewCount} onChange={e => set("crewCount", e.target.value)} placeholder="e.g. 3" />
                      </Field>
                      <Field label="Qualified electricians">
                        <Input type="number" value={form.electricianCount} onChange={e => set("electricianCount", e.target.value)} placeholder="e.g. 6" />
                      </Field>
                      <Field label="Residential installs per week">
                        <Input value={form.residentialInstallsPerWeek} onChange={e => set("residentialInstallsPerWeek", e.target.value)} placeholder="e.g. 4–6" />
                      </Field>
                      <Field label="Commercial ESS projects per month">
                        <Input value={form.commercialProjectsPerMonth} onChange={e => set("commercialProjectsPerMonth", e.target.value)} placeholder="e.g. 1–2" />
                      </Field>
                    </div>
                    <Field label="Typical lead time for residential work">
                      <RadioRow name="leadTime" value={form.typicalLeadTime} onChange={v => set("typicalLeadTime", v)} options={LEAD_TIMES} />
                    </Field>
                  </section>
                </div>
              )}

              {/* ── Step 7: Pricing Profile (Stage 2) ── */}
              {step === 7 && (
                <div className="space-y-8">
                  <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg text-xs text-primary flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                    All rates below are strictly internal. Customers never see individual installer rates or benchmarks — they see only the quotes installers choose to submit.
                  </div>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Labour Rates</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Electrician rate (€/h, excl. VAT)">
                        <Input type="number" value={form.electricianRateEurH} onChange={e => set("electricianRateEurH", e.target.value)} placeholder="e.g. 65" />
                      </Field>
                      <Field label="Assistant / apprentice rate (€/h, excl. VAT)">
                        <Input type="number" value={form.assistantRateEurH} onChange={e => set("assistantRateEurH", e.target.value)} placeholder="e.g. 45" />
                      </Field>
                      <Field label="Call-out charge (€)" hint="first visit / mobilisation">
                        <Input type="number" value={form.callOutChargeEur} onChange={e => set("callOutChargeEur", e.target.value)} placeholder="e.g. 80 or 0" />
                      </Field>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Travel Policy</h2>
                    <RadioRow name="travelPol" value={form.travelPolicy} onChange={v => set("travelPolicy", v)}
                      options={["included_radius", "per_km", "negotiated"]}
                      labels={["Included within radius", "€/km beyond threshold", "Negotiated per project"]} />
                    {(form.travelPolicy === "included_radius" || form.travelPolicy === "per_km") && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/20 border border-border/50 rounded-lg">
                        <Field label="Included radius (km)">
                          <Input type="number" value={form.travelIncludedRadiusKm} onChange={e => set("travelIncludedRadiusKm", e.target.value)} placeholder="e.g. 50" />
                        </Field>
                        {form.travelPolicy === "per_km" && (
                          <Field label="Rate beyond threshold (€/km)">
                            <Input type="number" value={form.travelRateEurKm} onChange={e => set("travelRateEurKm", e.target.value)} placeholder="e.g. 0.50" />
                          </Field>
                        )}
                      </div>
                    )}
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Cable & Civil Works</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Cable — surface run (€/m)">
                        <Input type="number" value={form.cableSimpleEurM} onChange={e => set("cableSimpleEurM", e.target.value)} placeholder="e.g. 12" />
                      </Field>
                      <Field label="Cable — chased / concealed (€/m)">
                        <Input type="number" value={form.cableConcealedEurM} onChange={e => set("cableConcealedEurM", e.target.value)} placeholder="e.g. 28" />
                      </Field>
                      <Field label="Trenching (€/m)" hint="enter 'n/a' if not offered">
                        <Input value={form.trenchingEurM} onChange={e => set("trenchingEurM", e.target.value)} placeholder="e.g. 35 or n/a" />
                      </Field>
                      <Field label="Wall / floor penetration (€ each)">
                        <Input type="number" value={form.penetrationEurEach} onChange={e => set("penetrationEurEach", e.target.value)} placeholder="e.g. 120" />
                      </Field>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Board Work & Commissioning</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Consumer unit / board upgrade (€)">
                        <Input type="number" value={form.cuUpgradeEur} onChange={e => set("cuUpgradeEur", e.target.value)} placeholder="e.g. 600" />
                      </Field>
                      <Field label="CT clamp / metering addition (€)">
                        <Input type="number" value={form.ctMeteringEur} onChange={e => set("ctMeteringEur", e.target.value)} placeholder="e.g. 180" />
                      </Field>
                      <Field label="Standard commissioning (€)" hint="typical residential ESS">
                        <Input type="number" value={form.commissioningEur} onChange={e => set("commissioningEur", e.target.value)} placeholder="e.g. 250" />
                      </Field>
                    </div>
                    <Field label="Site survey policy">
                      <RadioRow name="survey" value={form.siteSurveyPolicy} onChange={v => set("siteSurveyPolicy", v)} options={SURVEY_POLICIES} />
                    </Field>
                    <Field label="Crane / lifting approach">
                      <RadioRow name="crane" value={form.craneLiftingPolicy} onChange={v => set("craneLiftingPolicy", v)} options={CRANE_POLICIES} />
                    </Field>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Terms</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label="Labour warranty">
                        <RadioRow name="warranty" value={form.labourWarranty} onChange={v => set("labourWarranty", v)} options={WARRANTY_MONTHS} />
                      </Field>
                      <Field label="Pricing valid for">
                        <RadioRow name="validity" value={form.pricingValidityDays} onChange={v => set("pricingValidityDays", v)} options={PRICING_VALIDITY} />
                      </Field>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Residential Benchmark Pricing</h2>
                    <p className="text-sm text-muted-foreground">
                      Standard assumptions: 3-phase supply, suitable consumer unit, garage location, ≤5 m cable run to board, no board upgrade, no trenching, normal vehicle access, installation + commissioning included.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="10 kWh ESS installed (€, excl. VAT)">
                        <Input type="number" value={form.benchmarkEss10kwhEur} onChange={e => set("benchmarkEss10kwhEur", e.target.value)} placeholder="e.g. 4,500" />
                      </Field>
                      <Field label="15 kWh ESS installed (€, excl. VAT)">
                        <Input type="number" value={form.benchmarkEss15kwhEur} onChange={e => set("benchmarkEss15kwhEur", e.target.value)} placeholder="e.g. 6,200" />
                      </Field>
                      <Field label="20 kWh ESS installed (€, excl. VAT)">
                        <Input type="number" value={form.benchmarkEss20kwhEur} onChange={e => set("benchmarkEss20kwhEur", e.target.value)} placeholder="e.g. 7,800" />
                      </Field>
                      <Field label="Additional kWh rate above 20 kWh (€/kWh)">
                        <Input type="number" value={form.benchmarkEssAdditionalKwhEur} onChange={e => set("benchmarkEssAdditionalKwhEur", e.target.value)} placeholder="e.g. 300" />
                      </Field>
                      <Field label="Solar PV 10 kW installed (€, excl. VAT)">
                        <Input type="number" value={form.benchmarkSolar10kwEur} onChange={e => set("benchmarkSolar10kwEur", e.target.value)} placeholder="e.g. 9,500" />
                      </Field>
                      <Field label="Solar PV additional kW rate (€/kW)">
                        <Input type="number" value={form.benchmarkSolarPerKwEur} onChange={e => set("benchmarkSolarPerKwEur", e.target.value)} placeholder="e.g. 700" />
                      </Field>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Commercial Service Band Pricing</h2>
                    <p className="text-sm text-muted-foreground">
                      Provide indicative installation pricing for commercial ESS projects by size band. You do not need to quote a single €/kW rate — break out labour, BOS, and other costs where possible.
                      Leave fields blank if you do not offer that band.
                    </p>
                    <div className="space-y-4">
                      {COMMERCIAL_BANDS.map(band => (
                        <div key={band} className="p-4 border border-border rounded-xl">
                          <p className="font-medium text-sm mb-3">{band}</p>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {[
                              { field: "labour", label: "Labour (€)" },
                              { field: "bos", label: "BOS / accessories (€)" },
                              { field: "commissioning", label: "Commissioning (€)" },
                              { field: "engineering", label: "Engineering / design (€)" },
                              { field: "civil", label: "Civil / foundation (€)" },
                              { field: "logistics", label: "Travel / logistics (€)" },
                            ].map(col => (
                              <div key={col.field} className="space-y-1">
                                <Label className="text-xs">{col.label}</Label>
                                <Input
                                  type="number"
                                  className="h-8 text-sm"
                                  value={form.commercialBands[band]?.[col.field as keyof typeof form.commercialBands[string]] ?? ""}
                                  onChange={e => setBand(band, col.field, e.target.value)}
                                  placeholder="€ or leave blank"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <Field label="Pricing notes" hint="optional">
                    <Textarea value={form.pricingNotes} onChange={e => set("pricingNotes", e.target.value)}
                      placeholder="Any caveats, exclusions, or additional context about your pricing..."
                      className="min-h-24 resize-y" />
                  </Field>

                  {error && (
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">{error}</div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    By submitting you confirm all information is accurate. Pricing data is confidential and used only by Procura ESS to match and award projects.
                  </p>
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-between items-center pt-4 border-t border-border gap-2 flex-wrap">
                <Button variant="outline" onClick={() => setStep(s => s - 1)} disabled={step === 0}>
                  <ArrowLeft className="w-4 h-4 mr-2" />Previous
                </Button>
                <div className="flex items-center gap-2 flex-wrap">
                  {step > 0 && step < STEPS.length - 1 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        try {
                          localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, uploadedDocs, step }));
                        } catch {}
                        setDraftSaved(true);
                        setTimeout(() => setDraftSaved(false), 2000);
                      }}
                    >
                      {draftSaved ? "Saved ✓" : "Save Draft"}
                    </Button>
                  )}
                  {/* Allow early Stage 1 submission — Stage 2 pricing steps are optional */}
                  {step === 5 && (
                    <Button
                      variant="outline"
                      onClick={handleSubmit}
                      disabled={submitting || !form.companyName || !form.contactName || !form.email || !form.phone || !form.municipality}
                      title="Submit your Stage 1 application now — you can add pricing information later if approved."
                    >
                      {submitting
                        ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting…</>
                        : "Submit Stage 1 now"}
                    </Button>
                  )}
                  {step < STEPS.length - 1 ? (
                    <Button onClick={() => setStep(s => s + 1)}>
                      {step === 5
                        ? <>Continue to Stage 2 <ArrowRight className="w-4 h-4 ml-2" /></>
                        : <>Next<ArrowRight className="w-4 h-4 ml-2" /></>}
                    </Button>
                  ) : (
                    <Button
                      onClick={handleSubmit}
                      disabled={submitting || !form.companyName || !form.contactName || !form.email || !form.phone || !form.municipality}>
                      {submitting
                        ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting…</>
                        : "Submit Application"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

// ─── Helper Components ─────────────────────────────────────────────────────────

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        {hint && <span className="text-muted-foreground font-normal ml-1.5 text-xs">({hint})</span>}
      </Label>
      {children}
    </div>
  );
}

function RadioRow({ name, value, onChange, options, labels }: {
  name: string; value: string; onChange: (v: string) => void;
  options: string[]; labels?: string[];
}) {
  return (
    <div className="flex gap-4 flex-wrap pt-1">
      {options.map((opt, i) => (
        <label key={opt} className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name={name} value={opt} checked={value === opt}
            onChange={() => onChange(opt)} className="accent-primary" />
          <span className="text-sm capitalize">{labels?.[i] ?? opt}</span>
        </label>
      ))}
    </div>
  );
}
