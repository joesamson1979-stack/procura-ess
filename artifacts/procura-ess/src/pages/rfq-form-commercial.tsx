import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { trackEvent } from "@/lib/analytics";
import { PageMeta } from "@/components/seo/page-meta";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, UploadCloud, FileCheck2, Calculator } from "lucide-react";
import { parsePrefillFromSearch, buildSurveyPatch, type PrefillContext } from "@/lib/rfq-prefill";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@workspace/replit-auth-web";

// ─── Options ──────────────────────────────────────────────────────────────────

const PROJECT_STAGES = [
  "Exploring options",
  "Budgeting (cost estimates needed)",
  "Approved (budget confirmed, ready to plan)",
  "Ready to tender (immediate procurement)",
];
const OWNERSHIP = ["Owned", "Leased", "Not sure"];

const SCOPE_OPTIONS = [
  { id: "ess", label: "Commercial Energy Storage System (ESS)", desc: "50–1,000 kW battery storage" },
  { id: "solar", label: "Solar PV", desc: "Commercial rooftop or ground-mount" },
  { id: "ev", label: "EV charging infrastructure", desc: "Fleet, staff or visitor charging" },
  { id: "backup", label: "Backup / resilience power", desc: "Uninterruptible supply for critical loads" },
  { id: "peak_shaving", label: "Peak demand reduction", desc: "Reduce demand charges / capacity fees" },
  { id: "cost_opt", label: "Energy cost optimisation", desc: "Time-of-use arbitrage, self-consumption" },
  { id: "vpp", label: "VPP / Grid flexibility services", desc: "FCR, FFR, balancing market revenue" },
  { id: "other", label: "Other", desc: "" },
];

const ESS_POWER_BANDS = ["50–100 kW", "101–250 kW", "251–500 kW", "501–750 kW", "751–1,000 kW", ">1,000 kW (large-scale — custom project)", "Not sure — advise me"];
const ESS_ENERGY_BANDS = ["100–250 kWh", "251–500 kWh", "501 kWh–1 MWh", "1–2 MWh", "2–4 MWh", "Over 4 MWh", "Not sure — advise me"];
const SOLAR_KWP = ["Up to 100 kWp", "100–250 kWp", "250–500 kWp", "500+ kWp", "Not sure — size for us"];
const OPERATING_HOURS = ["24 / 7 continuous", "Mon–Fri daytime (8–18 h)", "Shift operations", "Seasonal / variable", "Other"];
const SUPPLY_VOLTAGE = ["230 V single-phase", "400 V three-phase LV", "Medium voltage (MV/HV)", "Not sure"];
const NETWORK_LEVEL = ["Low voltage (LV < 1 kV)", "Medium voltage (MV 1–36 kV)", "Not sure"];
const SPARE_CAPACITY = [">50% spare capacity", "25–50% spare", "<25% spare", "No spare capacity", "Not sure"];
const ESS_SITE_TYPES = ["Indoor (within existing building)", "Outdoor (open area / pad)", "Pre-assembled cabinet / containerised", "Other", "Not sure"];
const VEHICLE_ACCESS = ["Yes — large vehicles and crane access", "Yes — standard vehicles", "Limited access", "No vehicle access", "Not sure"];
const GROUND_TYPES = ["Concrete slab", "Other hard standing", "Soil / soft ground (foundation needed)", "Roof / elevated", "Not sure"];
const SOLAR_INSTALL_LOCATIONS = ["Rooftop", "Ground mount", "Carport / canopy", "Other", "Not sure"];
const SOLAR_ROOF_TYPES = ["Flat roof", "Pitched — tile / slate", "Pitched — metal / corrugated", "Ground (clear)", "Ground (uneven / sloped)", "Not sure"];
const BUILDING_HEIGHTS = ["Up to 6 m (1 storey)", "6–12 m (2–3 storeys)", "12–20 m (4–6 storeys)", "Over 20 m", "Not sure"];
const ROOF_LOADING = ["Roof loading assessment available", "Not available — will need assessment", "Not sure"];
const ESS_DISTANCES = ["0–10 m", "10–25 m", "25–50 m", "50–100 m", "Over 100 m", "Not sure"];
const TRENCHING = ["Yes", "No", "Likely needed", "Not sure"];
const CABLE_TRAYS = ["Yes — trays / containment in place", "No — not in place", "Partial", "Not sure"];
const BACKUP_DURATIONS = ["1–4 hours", "4–8 hours", "8–24 hours", "More than 24 hours", "Not sure"];
const BACKUP_SCOPES = ["Critical loads only", "Whole facility / site", "Not sure"];
const EXISTING_BACKUP = ["None", "Generator (diesel/gas)", "UPS system", "Both generator and UPS", "Not sure"];
const ATS_OPTIONS = ["Yes — automatic transfer switch in place", "No", "To be installed", "Not sure"];
const BUDGET_RANGES = ["Exploring — no budget yet", "Under €100,000", "€100,000–€250,000", "€250,000–€500,000", "€500,000–€1 million", "Over €1 million", "Prefer not to say"];

const OBJECTIVES = [
  "Reduce electricity bills",
  "Peak demand charge reduction",
  "Maximise solar self-consumption",
  "Grid resilience / backup power",
  "VPP / flexibility revenue",
  "Increase on-site EV charging capacity",
  "Grid capacity optimisation (avoid network upgrades)",
  "Carbon reduction / sustainability targets",
];

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface Attachment {
  slotId: string;
  label: string;
  objectPath: string;
  name: string;
  contentType: string;
  size: number;
}

interface CommercialSurvey {
  // Step 0: Organisation
  company: string;
  businessId: string;   // Finnish Y-tunnus 1234567-8
  vatNumber: string;    // Optional VAT/ALV number
  contactName: string;
  contactRole: string;
  email: string;
  phone: string;
  postcode: string;
  municipality: string;
  siteOwnership: string;
  projectStage: string;

  // Step 1: Scope
  scope: string[];
  scopeOther: string;

  // Step 2: ESS Sizing
  essPowerBand: string;
  essEnergyBand: string;
  essNotes: string;

  // Step 3: Solar PV
  solarKwp: string;
  solarNotes: string;

  // Step 4: Energy Profile
  annualConsumptionKwh: string;
  peakDemandKw: string;
  connectionCapacity: string;
  tariffCentsKwh: string;
  operatingHours: string;
  energyNotes: string;

  // Step 5: Infrastructure & Site
  supplyVoltage: string;
  networkLevel: string;
  transformerCount: string;
  transformerCapacityKva: string;
  mainSwitchboard: string;
  spareCapacity: string;
  existingSolar: string;
  existingSolarDetails: string;
  generatorUps: string;
  generatorDetails: string;
  existingEv: string;
  // ESS Site
  essSiteType: string;
  essAreaM2: string;
  vehicleAccess: string;
  groundType: string;
  siteRestrictions: string;
  // Distances
  essToSwitchboardM: string;
  essToTransformerM: string;
  essToSolarBoardM: string;
  trenchingRequired: string;
  trenchingMetres: string;
  penetrationsCount: string;
  cableTrays: string;
  // Solar site
  solarInstallLocation: string;
  solarRoofType: string;
  solarAreaM2: string;
  solarOrientation: string;
  solarShading: string;
  buildingHeight: string;
  roofLoading: string;

  // Step 6: Backup & Objectives
  criticalLoadKw: string;
  backupDurationHours: string;
  backupScope: string;
  existingBackup: string;
  ats: string;
  objectives: string[];
  targetDate: string;
  budgetRange: string;
  additionalNotes: string;
}

const INIT: CommercialSurvey = {
  company: "", businessId: "", vatNumber: "",
  contactName: "", contactRole: "", email: "", phone: "", postcode: "", municipality: "",
  siteOwnership: "", projectStage: "",
  scope: [], scopeOther: "",
  essPowerBand: "", essEnergyBand: "", essNotes: "",
  solarKwp: "", solarNotes: "",
  annualConsumptionKwh: "", peakDemandKw: "", connectionCapacity: "", tariffCentsKwh: "", operatingHours: "", energyNotes: "",
  supplyVoltage: "", networkLevel: "", transformerCount: "", transformerCapacityKva: "", mainSwitchboard: "",
  spareCapacity: "", existingSolar: "", existingSolarDetails: "", generatorUps: "", generatorDetails: "", existingEv: "",
  essSiteType: "", essAreaM2: "", vehicleAccess: "", groundType: "", siteRestrictions: "",
  essToSwitchboardM: "", essToTransformerM: "", essToSolarBoardM: "",
  trenchingRequired: "", trenchingMetres: "", penetrationsCount: "", cableTrays: "",
  solarInstallLocation: "", solarRoofType: "", solarAreaM2: "", solarOrientation: "", solarShading: "", buildingHeight: "", roofLoading: "",
  criticalLoadKw: "", backupDurationHours: "", backupScope: "", existingBackup: "", ats: "",
  objectives: [], targetDate: "", budgetRange: "", additionalNotes: "",
};

const ALL_STEPS = [
  "Organisation",       // 0
  "Project Scope",      // 1
  "ESS Sizing",         // 2 — if ess in scope
  "Solar PV",           // 3 — if solar in scope
  "Energy Profile",     // 4
  "Infrastructure & Site", // 5
  "Backup & Objectives", // 6
  "Documents",          // 7
  "Review & Submit",    // 8
];

function getActiveIndices(scope: string[]): number[] {
  const hasESS = scope.includes("ess");
  const hasSolar = scope.includes("solar");
  const indices = [0, 1];
  if (hasESS) indices.push(2);
  if (hasSolar) indices.push(3);
  indices.push(4, 5, 6, 7, 8);
  return indices;
}

const DRAFT_KEY = 'procura_draft_commercial';
const BASE = import.meta.env.BASE_URL.replace(/\/$/g, '');

/** Format an NPV value for the screening summary card (e.g. "+€340 k", "−€1.2 M"). */
function formatNpvDisplay(eur: number): string {
  const sign = eur >= 0 ? "+" : "−";
  const abs  = Math.abs(eur);
  if (abs >= 1_000_000) return `${sign}€${(abs / 1_000_000).toFixed(1)} M`;
  if (abs >= 1_000)     return `${sign}€${Math.round(abs / 1_000)} k`;
  return `${sign}€${Math.round(abs)}`;
}

// ─── HEIC/HEIF helper ─────────────────────────────────────────────────────────

function resolveContentType(file: File): string {
  const n = file.name.toLowerCase();
  if (n.endsWith('.heic') || n.endsWith('.heif')) return 'image/heic';
  return file.type || 'application/octet-stream';
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function CommercialRfqForm() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();

  // ─── Calculator prefill context ─────────────────────────────────────────────
  // Parsed once from URL params at component init. Never mutated by draft restore
  // so the screening summary card stays visible even if an existing draft takes
  // over the form fields. Returns null on a direct visit (no calculator params).
  const [prefill] = useState<PrefillContext | null>(
    () => parsePrefillFromSearch(window.location.search),
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [survey, setSurvey] = useState<CommercialSurvey>(() =>
    prefill ? { ...INIT, ...buildSurveyPatch(prefill) } : INIT,
  );
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  // Funnel event — fires once when this form is first visited
  useEffect(() => { trackEvent({ name: "rfq_started", params: { rfq_type: "commercial" } }); }, []);
  const [error, setError] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [draftSaveFailed, setDraftSaveFailed] = useState(false);

  const { isAuthenticated } = useAuth();

  // ── Locale display labels (English values stored in state; locale labels shown in UI) ──
  const tSteps          = t("rfq.commercial.steps",                         { returnObjects: true }) as readonly string[];
  const tProjectStages  = t("rfq.commercial.options.projectStages",         { returnObjects: true }) as readonly string[];
  const tOwnership      = t("rfq.commercial.options.ownership",             { returnObjects: true }) as readonly string[];
  const tScope          = t("rfq.commercial.options.scope",                 { returnObjects: true }) as readonly { label: string; desc: string }[];
  const tEssPowerBands  = t("rfq.commercial.options.essPowerBands",         { returnObjects: true }) as readonly string[];
  const tEssEnergyBands = t("rfq.commercial.options.essEnergyBands",        { returnObjects: true }) as readonly string[];
  const tSolarKwp       = t("rfq.commercial.options.solarKwp",              { returnObjects: true }) as readonly string[];
  const tOperatingHours = t("rfq.commercial.options.operatingHours",        { returnObjects: true }) as readonly string[];
  const tSupplyVoltage  = t("rfq.commercial.options.supplyVoltage",         { returnObjects: true }) as readonly string[];
  const tNetworkLevel   = t("rfq.commercial.options.networkLevel",          { returnObjects: true }) as readonly string[];
  const tSpareCapacity  = t("rfq.commercial.options.spareCapacity",         { returnObjects: true }) as readonly string[];
  const tEssSiteTypes   = t("rfq.commercial.options.essSiteTypes",          { returnObjects: true }) as readonly string[];
  const tVehicleAccess  = t("rfq.commercial.options.vehicleAccess",         { returnObjects: true }) as readonly string[];
  const tGroundTypes    = t("rfq.commercial.options.groundTypes",           { returnObjects: true }) as readonly string[];
  const tSolarInstLocs  = t("rfq.commercial.options.solarInstallLocations", { returnObjects: true }) as readonly string[];
  const tSolarRoofTypes = t("rfq.commercial.options.solarRoofTypes",        { returnObjects: true }) as readonly string[];
  const tBuildingHeights= t("rfq.commercial.options.buildingHeights",       { returnObjects: true }) as readonly string[];
  const tRoofLoading    = t("rfq.commercial.options.roofLoading",           { returnObjects: true }) as readonly string[];
  const tEssDistances   = t("rfq.commercial.options.essDistances",          { returnObjects: true }) as readonly string[];
  const tTrenching      = t("rfq.commercial.options.trenching",             { returnObjects: true }) as readonly string[];
  const tCableTrays     = t("rfq.commercial.options.cableTrays",            { returnObjects: true }) as readonly string[];
  const tBackupDurations= t("rfq.commercial.options.backupDurations",       { returnObjects: true }) as readonly string[];
  const tBackupScopes   = t("rfq.commercial.options.backupScopes",          { returnObjects: true }) as readonly string[];
  const tExistingBackup = t("rfq.commercial.options.existingBackup",        { returnObjects: true }) as readonly string[];
  const tAtsOptions     = t("rfq.commercial.options.atsOptions",            { returnObjects: true }) as readonly string[];
  const tBudgetRanges   = t("rfq.commercial.options.budgetRanges",          { returnObjects: true }) as readonly string[];
  const tObjectives     = t("rfq.commercial.options.objectives",            { returnObjects: true }) as readonly string[];

  const activeIndices = getActiveIndices(survey.scope);
  const currentStep = activeIndices[stepIndex];
  const totalVisible = activeIndices.length;
  const isFinalStep = stepIndex === totalVisible - 1;

  const set = (field: keyof CommercialSurvey, value: string) =>
    setSurvey(s => ({ ...s, [field]: value }));

  const toggleScope = (id: string) =>
    setSurvey(s => ({
      ...s,
      scope: s.scope.includes(id) ? s.scope.filter(x => x !== id) : [...s.scope, id],
    }));

  const toggleObjective = (obj: string) =>
    setSurvey(s => ({
      ...s,
      objectives: s.objectives.includes(obj) ? s.objectives.filter(o => o !== obj) : [...s.objectives, obj],
    }));

  // ─── LocalStorage draft restore on mount ──────────────────────────────────

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.survey && (parsed.survey.company || parsed.survey.scope?.length > 0)) {
          setSurvey(s => ({ ...INIT, ...parsed.survey }));
          if (parsed.attachments) setAttachments(parsed.attachments);
          if (typeof parsed.stepIndex === 'number') setStepIndex(parsed.stepIndex);
        }
      }
    } catch (_) {}
  }, []);

  // ─── LocalStorage draft save on changes ───────────────────────────────────

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ survey, attachments, stepIndex }));
    } catch (_) {}
  }, [survey, attachments, stepIndex]);

  // ─── Server autosave (debounced 2.5s) ────────────────────────────────────

  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(async () => {
      try {
        await fetch(`${BASE}/api/customer-portal/draft/commercial`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ draftData: { survey, attachments, stepIndex } }),
        });
      } catch (_) {}
    }, 2500);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [survey, attachments, stepIndex, isAuthenticated]);

  // ─── Load server draft when signed in ────────────────────────────────────

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const res = await fetch(`${BASE}/api/customer-portal/draft/commercial`, { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          const saved = data?.draftData;
          if (saved?.survey && (saved.survey.company || saved.survey.scope?.length > 0)) {
            setSurvey(s => ({ ...INIT, ...saved.survey }));
            if (Array.isArray(saved.attachments) && saved.attachments.length > 0) setAttachments(saved.attachments);
            if (typeof saved.stepIndex === 'number' && saved.stepIndex > 0) setStepIndex(saved.stepIndex);
          }
        }
      } catch (_) {}
    })();
  }, [isAuthenticated]);

  // ─── Upload helpers ───────────────────────────────────────────────────────

  const COMMERCIAL_UPLOAD_ALLOWED = [
    "application/pdf", "image/jpeg", "image/png", "image/heic", "image/heif",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
  ];

  async function uploadFile(slotId: string, label: string, file: File) {
    if (file.size > 20 * 1024 * 1024) {
      setUploadErrors(p => ({ ...p, [slotId]: "File is too large (max 20 MB)." }));
      return;
    }
    const ct = resolveContentType(file);
    if (!COMMERCIAL_UPLOAD_ALLOWED.includes(ct)) {
      setUploadErrors(p => ({ ...p, [slotId]: "Accepted: PDF, JPG, PNG, HEIC, XLS, XLSX, CSV" }));
      return;
    }
    setUploading(p => ({ ...p, [slotId]: true }));
    setUploadErrors(p => { const n = { ...p }; delete n[slotId]; return n; });
    if (slotId === "interval_data") trackEvent({ name: "interval_upload_started" });
    try {
      const urlRes = await fetch("/api/rfqs/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: ct, fileSize: file.size }),
      });
      if (!urlRes.ok) throw new Error("Could not prepare upload. Please try again.");
      const { uploadURL, objectPath } = await urlRes.json();
      const putRes = await fetch(uploadURL, { method: "PUT", headers: { "Content-Type": ct }, body: file });
      if (!putRes.ok) throw new Error("File upload failed. Please try again.");
      setAttachments(prev => {
        const filtered = prev.filter(a => a.slotId !== slotId);
        return [...filtered, { slotId, label, objectPath, name: file.name, contentType: ct, size: file.size }];
      });
      if (slotId === "interval_data") trackEvent({ name: "interval_upload_completed" });
    } catch (err: any) {
      setUploadErrors(p => ({ ...p, [slotId]: err.message || "Upload failed" }));
    } finally {
      setUploading(p => ({ ...p, [slotId]: false }));
    }
  }

  function deriveProjectType() {
    const labels: Record<string, string> = {
      ess: "Commercial ESS", solar: "Solar PV", ev: "EV Charging",
      backup: "Backup Power", peak_shaving: "Peak Shaving", cost_opt: "Cost Optimisation",
      vpp: "VPP / Grid Services",
    };
    const parts = survey.scope.map(s => labels[s]).filter(Boolean);
    return parts.length > 0 ? parts.join(" + ") : "Commercial Energy Project";
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/rfqs", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: survey.company,
          contactName: survey.contactName,
          email: survey.email,
          phone: survey.phone,
          municipality: survey.municipality || survey.postcode,
          projectType: deriveProjectType(),
          customerType: "commercial",
          hasSolar: survey.scope.includes("solar"),
          backupRequired: survey.scope.includes("backup"),
          vppInterest: survey.scope.includes("vpp"),
          targetInstallationDate: survey.targetDate || undefined,
          notes: survey.additionalNotes || undefined,
          surveyData: survey,
          attachments,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Submission failed");
      }
      const data = await res.json();
      trackEvent({ name: "rfq_submitted", params: { rfq_type: "commercial" } });
      // Clear draft on success
      try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
      if (isAuthenticated) {
        try {
          await fetch(`${BASE}/api/customer-portal/draft/commercial`, { method: 'DELETE', credentials: 'include' });
        } catch (_) {}
      }
      // Redirect to checkout if a payment is required, otherwise show success
      if (data.id) {
        setLocation(`/checkout?rfqId=${encodeURIComponent(data.id)}&rfqNumber=${encodeURIComponent(data.rfqNumber)}`);
      } else {
        setLocation(`/rfq/success?rfqNumber=${encodeURIComponent(data.rfqNumber)}`);
      }
    } catch (e: any) {
      setError(e.message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ survey, attachments, stepIndex }));
      if (isAuthenticated) {
        const r = await fetch(`${BASE}/api/customer-portal/draft/commercial`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ draftData: { survey, attachments, stepIndex } }),
        });
        if (!r.ok) throw new Error("server save failed");
      }
      setDraftSaved(true);
      setDraftSaveFailed(false);
      setTimeout(() => setDraftSaved(false), 3000);
    } catch (_) {
      setDraftSaveFailed(true);
      setDraftSaved(false);
      setTimeout(() => setDraftSaveFailed(false), 3000);
    }
  }

  const canGoNext = () => {
    if (currentStep === 0) return !!(survey.company && survey.contactName && survey.email && survey.phone && survey.municipality);
    if (currentStep === 1) return survey.scope.length > 0;
    if (currentStep === 2) return !!(survey.essPowerBand);
    return true;
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <PublicLayout>
      <PageMeta title={t("meta.rfq.title")} description={t("meta.rfq.description")} />
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12 md:py-16">
        <div className="container mx-auto max-w-3xl px-4">
          <Button variant="ghost" asChild className="mb-6 -ml-4 text-muted-foreground hover:text-foreground">
            <Link href="/"><ArrowLeft className="w-4 h-4 mr-2" />Back to home</Link>
          </Button>

          <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
            {/* Header */}
            <div className="p-8 md:p-10 border-b border-border bg-muted/10">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-primary bg-primary/10 px-3 py-1 rounded-full mb-3">
                Commercial · 50 kW – 1 MW+
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Commercial Energy Storage — Request a Quote</h1>
              <p className="text-muted-foreground leading-relaxed mb-5">
                Provide project details so verified commercial installers can prepare accurate, comparable proposals. All invited installers receive the same specification.
              </p>
              {/* Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground">{tSteps[activeIndices[stepIndex]] ?? ALL_STEPS[activeIndices[stepIndex]]}</span>
                  <span className="text-muted-foreground text-xs">Step {stepIndex + 1} of {totalVisible}</span>
                </div>
                <Progress value={Math.round(((stepIndex + 1) / totalVisible) * 100)} className="h-2" />
              </div>
            </div>

            <div className="p-8 md:p-10 space-y-6">

              {/* ── Step 0: Organisation & Contact ── */}
              {currentStep === 0 && (
                <div className="space-y-8">

                  {/* ── Screening summary card ─────────────────────────────── */}
                  {/* Shown only when the user arrived via the industrial calculator CTA. */}
                  {prefill && (
                    <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Calculator className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <p className="text-sm font-semibold text-foreground">
                              Prefilled from your ProcuraESS Feasibility Screen
                            </p>
                            <span className="text-[10px] font-bold uppercase tracking-widest bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                              Screening estimate — not a quotation
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm mb-2.5">
                            {prefill.archetypeLabel && (
                              <span className="text-muted-foreground">
                                Site type:{" "}
                                <strong className="text-foreground font-medium">
                                  {prefill.archetypeLabel}
                                </strong>
                              </span>
                            )}
                            {(prefill.kw !== null || prefill.kwh !== null) && (
                              <span className="text-muted-foreground">
                                Proposed BESS:{" "}
                                <strong className="text-foreground font-medium">
                                  {prefill.kw !== null
                                    ? `${prefill.kw.toLocaleString()} kW`
                                    : "—"}
                                  {" / "}
                                  {prefill.kwh !== null
                                    ? `${prefill.kwh.toLocaleString()} kWh`
                                    : "—"}
                                </strong>
                              </span>
                            )}
                            {prefill.npvEur !== null && (
                              <span className="text-muted-foreground">
                                Indicative NPV:{" "}
                                <strong
                                  className={
                                    prefill.npvEur >= 0
                                      ? "text-green-700 dark:text-green-400"
                                      : "text-red-600 dark:text-red-400"
                                  }
                                >
                                  {formatNpvDisplay(prefill.npvEur)}
                                </strong>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            These values are indicative screening estimates based on archetype defaults — not a
                            quotation, engineering specification, or financial forecast. All pre-filled fields
                            below are editable; adjust them to reflect your actual project requirements before
                            submitting.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Organisation & Contact</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Company / Organisation Name *">
                        <Input value={survey.company} onChange={e => set("company", e.target.value)} placeholder="Yritys Oy" />
                      </Field>
                      <Field label="Finnish Business ID (Y-tunnus)" hint="Format: 1234567-8 — optional for small businesses">
                        <Input value={survey.businessId} onChange={e => set("businessId", e.target.value)} placeholder="1234567-8" />
                      </Field>
                      <Field label="VAT / ALV Number" hint="optional">
                        <Input value={survey.vatNumber} onChange={e => set("vatNumber", e.target.value)} placeholder="FI12345678" />
                      </Field>
                      <Field label="Contact Name *">
                        <Input value={survey.contactName} onChange={e => set("contactName", e.target.value)} placeholder="Matti Meikäläinen" />
                      </Field>
                      <Field label="Role / Job Title">
                        <Input value={survey.contactRole} onChange={e => set("contactRole", e.target.value)} placeholder="e.g. Facilities Manager, CFO" />
                      </Field>
                      <Field label="Email *">
                        <Input type="email" value={survey.email} onChange={e => set("email", e.target.value)} placeholder="contact@company.fi" />
                      </Field>
                      <Field label="Phone *">
                        <Input type="tel" value={survey.phone} onChange={e => set("phone", e.target.value)} placeholder="+358 40 123 4567" />
                      </Field>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Project Site</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Site Postcode">
                        <Input value={survey.postcode} onChange={e => set("postcode", e.target.value)} placeholder="00100" />
                      </Field>
                      <Field label="Municipality / Town *">
                        <Input value={survey.municipality} onChange={e => set("municipality", e.target.value)} placeholder="e.g. Tampere" />
                      </Field>
                    </div>
                    <Field label="Site Ownership">
                      <RadioGrid name="ownership" value={survey.siteOwnership} onChange={v => set("siteOwnership", v)} options={OWNERSHIP} labels={tOwnership as string[]} cols={3} />
                    </Field>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Project Stage</h2>
                    <RadioGrid name="stage" value={survey.projectStage} onChange={v => set("projectStage", v)} options={PROJECT_STAGES} labels={tProjectStages as string[]} cols={1} />
                  </section>
                </div>
              )}

              {/* ── Step 1: Project Scope ── */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  {/* Compact context banner when scope is pre-selected from calculator */}
                  {prefill && (
                    <div className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                      <Calculator className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Project scope pre-selected from your feasibility screen
                        {prefill.archetypeLabel ? ` (${prefill.archetypeLabel})` : ""}.
                        {" "}Adjust to match your actual project requirements — all items are editable.
                      </p>
                    </div>
                  )}
                  <h2 className="text-lg font-semibold">What does this project include?</h2>
                  <p className="text-sm text-muted-foreground">Select all that apply. Your answers determine which sections follow.</p>
                  <div className="space-y-2">
                    {SCOPE_OPTIONS.map((opt, i) => (
                      <div key={opt.id}
                        className={`p-4 border rounded-xl cursor-pointer transition-all ${survey.scope.includes(opt.id) ? "border-primary bg-primary/5" : "border-border hover:border-primary/40 hover:bg-muted/30"}`}
                        onClick={() => toggleScope(opt.id)}>
                        <div className="flex items-start gap-3">
                          <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors
                            ${survey.scope.includes(opt.id) ? "bg-primary" : "border-2 border-muted-foreground/30"}`}>
                            {survey.scope.includes(opt.id) && <CheckCircle2 className="w-3 h-3 text-primary-foreground" />}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{tScope[i]?.label ?? opt.label}</p>
                            {opt.desc && <p className="text-xs text-muted-foreground mt-0.5">{tScope[i]?.desc ?? opt.desc}</p>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {survey.scope.includes("other") && (
                    <Field label="Describe other scope">
                      <Textarea value={survey.scopeOther} onChange={e => set("scopeOther", e.target.value)}
                        placeholder="Describe any other project scope elements..." className="min-h-20 resize-y" />
                    </Field>
                  )}
                  {survey.scope.length === 0 && (
                    <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
                      Please select at least one project scope element to continue.
                    </p>
                  )}
                </div>
              )}

              {/* ── Step 2: ESS Sizing ── */}
              {currentStep === 2 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">ESS Power Capacity</h2>
                    <p className="text-sm text-muted-foreground">
                      Select the power band that best describes your requirement. This covers modular / pallet-transportable commercial systems (50–1,000 kW).
                    </p>
                    <RadioGrid name="essPower" value={survey.essPowerBand} onChange={v => set("essPowerBand", v)} options={ESS_POWER_BANDS} labels={tEssPowerBands as string[]} cols={1} />
                    {!survey.essPowerBand && (
                      <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        Please select a power band to continue.
                      </p>
                    )}
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Battery Energy Capacity (kWh / MWh)</h2>
                    <p className="text-sm text-muted-foreground">
                      Select the target energy storage capacity. Note: kWh (kilowatt-hours) measures stored energy; kW (kilowatts) above measures power output — these are different specifications.
                    </p>
                    <RadioGrid name="essEnergy" value={survey.essEnergyBand} onChange={v => set("essEnergyBand", v)} options={ESS_ENERGY_BANDS} labels={tEssEnergyBands as string[]} cols={1} />
                  </section>

                  <Field label="Additional ESS requirements or preferences" hint="optional">
                    <Textarea value={survey.essNotes} onChange={e => set("essNotes", e.target.value)}
                      placeholder="e.g. preferred chemistry (LFP), modular expansion, specific vendors, grid connection type, fire suppression requirements..."
                      className="min-h-24 resize-y" />
                  </Field>
                </div>
              )}

              {/* ── Step 3: Solar PV ── */}
              {currentStep === 3 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Solar PV Requirement</h2>
                    <Field label="Estimated solar PV capacity needed">
                      <RadioGrid name="solarKwp" value={survey.solarKwp} onChange={v => set("solarKwp", v)} options={SOLAR_KWP} labels={tSolarKwp as string[]} cols={1} />
                    </Field>
                  </section>

                  <Field label="Solar PV notes or preferences" hint="optional">
                    <Textarea value={survey.solarNotes} onChange={e => set("solarNotes", e.target.value)}
                      placeholder="e.g. preferred panel brand, bifacial, generation target, self-consumption ratio, integration with existing monitoring..."
                      className="min-h-24 resize-y" />
                  </Field>
                </div>
              )}

              {/* ── Step 4: Energy Profile ── */}
              {currentStep === 4 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Site Energy Profile</h2>
                    <p className="text-sm text-muted-foreground">
                      Energy data helps installers size the system and model payback. Provide what you have — partial information is fine.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Annual electricity consumption (kWh)" hint="from bills">
                        <Input value={survey.annualConsumptionKwh} onChange={e => set("annualConsumptionKwh", e.target.value)} placeholder="e.g. 500,000 or Not sure" />
                      </Field>
                      <Field label="Peak demand (kW)" hint="max power draw at any one time">
                        <Input value={survey.peakDemandKw} onChange={e => set("peakDemandKw", e.target.value)} placeholder="e.g. 180 or Not sure" />
                      </Field>
                      <Field label="Grid connection capacity" hint="main fuse / contracted capacity in A or kVA">
                        <Input value={survey.connectionCapacity} onChange={e => set("connectionCapacity", e.target.value)} placeholder="e.g. 400 A / 250 kVA or Not sure" />
                      </Field>
                      <Field label="Electricity unit rate" hint="c/kWh, if known">
                        <Input value={survey.tariffCentsKwh} onChange={e => set("tariffCentsKwh", e.target.value)} placeholder="e.g. 12.5 c/kWh or Not sure" />
                      </Field>
                    </div>
                    <Field label="Operational hours">
                      <RadioGrid name="opHours" value={survey.operatingHours} onChange={v => set("operatingHours", v)} options={OPERATING_HOURS} labels={tOperatingHours as string[]} cols={2} />
                    </Field>
                    <Field label="Load profile notes" hint="optional">
                      <Textarea value={survey.energyNotes} onChange={e => set("energyNotes", e.target.value)}
                        placeholder="e.g. large morning ramp-up, overnight base load, seasonal production peaks, EV load growth expected..."
                        className="min-h-20 resize-y" />
                    </Field>
                  </section>

                  <section className="space-y-3">
                    <h2 className="text-lg font-semibold">Energy Data Uploads <span className="text-sm font-normal text-muted-foreground">(optional)</span></h2>
                    <p className="text-sm text-muted-foreground">Upload up to 12 months of electricity bills. Accepted: PDF, XLS, XLSX, CSV.</p>
                    <div className="space-y-2">
                      {Array.from({ length: 12 }, (_, i) => {
                        const slotId = `bill_${i + 1}`;
                        const label = `Electricity bill ${i + 1}`;
                        return (
                          <UploadSlot key={slotId} slotId={slotId} label={label} hint="PDF, XLS or CSV"
                            accept=".pdf,.xls,.xlsx,.csv" attached={attachments.find(a => a.slotId === slotId)}
                            uploading={uploading[slotId]} error={uploadErrors[slotId]}
                            onFile={f => uploadFile(slotId, label, f)} />
                        );
                      })}
                      <UploadSlot slotId="interval_data" label="Interval / half-hourly load data (CSV or XLSX)"
                        accept=".csv,.xls,.xlsx" attached={attachments.find(a => a.slotId === "interval_data")}
                        uploading={uploading["interval_data"]} error={uploadErrors["interval_data"]}
                        onFile={f => uploadFile("interval_data", "Load interval data", f)} />
                    </div>
                  </section>
                </div>
              )}

              {/* ── Step 5: Infrastructure & Site ── */}
              {currentStep === 5 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Electrical Infrastructure</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label="Supply voltage">
                        <RadioGrid name="supplyVolt" value={survey.supplyVoltage} onChange={v => set("supplyVoltage", v)} options={SUPPLY_VOLTAGE} labels={tSupplyVoltage as string[]} cols={1} />
                      </Field>
                      <Field label="Network level">
                        <RadioGrid name="netLevel" value={survey.networkLevel} onChange={v => set("networkLevel", v)} options={NETWORK_LEVEL} labels={tNetworkLevel as string[]} cols={1} />
                      </Field>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Transformers on site (quantity)">
                        <Input value={survey.transformerCount} onChange={e => set("transformerCount", e.target.value)} placeholder="e.g. 1 or None" />
                      </Field>
                      <Field label="Transformer capacity (kVA)">
                        <Input value={survey.transformerCapacityKva} onChange={e => set("transformerCapacityKva", e.target.value)} placeholder="e.g. 800 kVA or Not sure" />
                      </Field>
                    </div>
                    <Field label="Main switchboard" hint="age, type, condition if known">
                      <Input value={survey.mainSwitchboard} onChange={e => set("mainSwitchboard", e.target.value)} placeholder="e.g. ABB Emax, 2010, in good condition" />
                    </Field>
                    <Field label="Estimated spare grid capacity">
                      <RadioGrid name="spareCapacity" value={survey.spareCapacity} onChange={v => set("spareCapacity", v)} options={SPARE_CAPACITY} labels={tSpareCapacity as string[]} cols={1} />
                    </Field>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Field label="Existing solar PV on site?">
                        <RadioGrid name="existSolar" value={survey.existingSolar} onChange={v => set("existingSolar", v)} options={["Yes", "No", "Not sure"]} cols={1} />
                      </Field>
                      <Field label="Generator or UPS?">
                        <RadioGrid name="genUps" value={survey.generatorUps} onChange={v => set("generatorUps", v)} options={["Yes", "No", "Not sure"]} cols={1} />
                      </Field>
                      <Field label="Existing EV charging?">
                        <RadioGrid name="existEv" value={survey.existingEv} onChange={v => set("existingEv", v)} options={["Yes", "No", "Not sure"]} cols={1} />
                      </Field>
                    </div>
                    {survey.existingSolar === "Yes" && (
                      <Field label="Existing solar details" hint="capacity, inverter, year">
                        <Input value={survey.existingSolarDetails} onChange={e => set("existingSolarDetails", e.target.value)} placeholder="e.g. 150 kWp, SMA inverters, installed 2019" />
                      </Field>
                    )}
                    {survey.generatorUps === "Yes" && (
                      <Field label="Generator / UPS details" hint="capacity and type">
                        <Input value={survey.generatorDetails} onChange={e => set("generatorDetails", e.target.value)} placeholder="e.g. 200 kW diesel generator, 50 kVA UPS" />
                      </Field>
                    )}
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Cable Distances</h2>
                    <p className="text-sm text-muted-foreground">Approximate cable distances between key points on site.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label="ESS to main switchboard">
                        <RadioGrid name="d1" value={survey.essToSwitchboardM} onChange={v => set("essToSwitchboardM", v)} options={ESS_DISTANCES} labels={tEssDistances as string[]} cols={1} />
                      </Field>
                      <Field label="ESS to nearest transformer">
                        <RadioGrid name="d2" value={survey.essToTransformerM} onChange={v => set("essToTransformerM", v)} options={ESS_DISTANCES} labels={tEssDistances as string[]} cols={1} />
                      </Field>
                      {survey.scope.includes("solar") && (
                        <Field label="ESS to solar AC board">
                          <RadioGrid name="d3" value={survey.essToSolarBoardM} onChange={v => set("essToSolarBoardM", v)} options={ESS_DISTANCES} labels={tEssDistances as string[]} cols={1} />
                        </Field>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Trenching required?">
                        <RadioGrid name="trenching" value={survey.trenchingRequired} onChange={v => set("trenchingRequired", v)} options={TRENCHING} labels={tTrenching as string[]} cols={2} />
                      </Field>
                      {(survey.trenchingRequired === "Yes" || survey.trenchingRequired === "Likely needed") && (
                        <Field label="Estimated trench length (m)">
                          <Input value={survey.trenchingMetres} onChange={e => set("trenchingMetres", e.target.value)} placeholder="e.g. 50 m or Not sure" />
                        </Field>
                      )}
                      <Field label="Wall/floor penetrations">
                        <Input value={survey.penetrationsCount} onChange={e => set("penetrationsCount", e.target.value)} placeholder="e.g. 3 or Not sure" />
                      </Field>
                      <Field label="Cable trays / containment">
                        <RadioGrid name="cableTrays" value={survey.cableTrays} onChange={v => set("cableTrays", v)} options={CABLE_TRAYS} labels={tCableTrays as string[]} cols={1} />
                      </Field>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">ESS Installation Site</h2>
                    <Field label="ESS location type">
                      <RadioGrid name="essSite" value={survey.essSiteType} onChange={v => set("essSiteType", v)} options={ESS_SITE_TYPES} labels={tEssSiteTypes as string[]} cols={1} />
                    </Field>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Available floor area (m²)" hint="for ESS equipment">
                        <Input value={survey.essAreaM2} onChange={e => set("essAreaM2", e.target.value)} placeholder="e.g. 30 m² or Not sure" />
                      </Field>
                    </div>
                    <Field label="Vehicle / crane access">
                      <RadioGrid name="vehicleAccess" value={survey.vehicleAccess} onChange={v => set("vehicleAccess", v)} options={VEHICLE_ACCESS} labels={tVehicleAccess as string[]} cols={1} />
                    </Field>
                    <Field label="Ground / foundation type">
                      <RadioGrid name="ground" value={survey.groundType} onChange={v => set("groundType", v)} options={GROUND_TYPES} labels={tGroundTypes as string[]} cols={1} />
                    </Field>
                    <Field label="Known site restrictions" hint="optional">
                      <Textarea value={survey.siteRestrictions} onChange={e => set("siteRestrictions", e.target.value)}
                        placeholder="e.g. working-hours restrictions, environmental constraints, heritage building, asbestos survey required..."
                        className="min-h-20 resize-y" />
                    </Field>
                  </section>

                  {survey.scope.includes("solar") && (
                    <section className="space-y-4">
                      <h2 className="text-lg font-semibold">Solar Installation Site</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Field label="Install location">
                          <RadioGrid name="solarLoc" value={survey.solarInstallLocation} onChange={v => set("solarInstallLocation", v)} options={SOLAR_INSTALL_LOCATIONS} labels={tSolarInstLocs as string[]} cols={1} />
                        </Field>
                        <Field label="Roof / surface type">
                          <RadioGrid name="solarRoof" value={survey.solarRoofType} onChange={v => set("solarRoofType", v)} options={SOLAR_ROOF_TYPES} labels={tSolarRoofTypes as string[]} cols={1} />
                        </Field>
                        <Field label="Available area (m²)">
                          <Input value={survey.solarAreaM2} onChange={e => set("solarAreaM2", e.target.value)} placeholder="e.g. 2,000 m² or Not sure" />
                        </Field>
                        <Field label="Primary orientation">
                          <Input value={survey.solarOrientation} onChange={e => set("solarOrientation", e.target.value)} placeholder="e.g. South, E-W split, Not sure" />
                        </Field>
                        <Field label="Shading assessment">
                          <Input value={survey.solarShading} onChange={e => set("solarShading", e.target.value)} placeholder="e.g. Minor, Significant, None, Not sure" />
                        </Field>
                        <Field label="Building height">
                          <RadioGrid name="bldgHeight" value={survey.buildingHeight} onChange={v => set("buildingHeight", v)} options={BUILDING_HEIGHTS} labels={tBuildingHeights as string[]} cols={1} />
                        </Field>
                      </div>
                      <Field label="Roof loading information">
                        <RadioGrid name="roofLoad" value={survey.roofLoading} onChange={v => set("roofLoading", v)} options={ROOF_LOADING} labels={tRoofLoading as string[]} cols={1} />
                      </Field>
                    </section>
                  )}

                  <section className="space-y-3">
                    <h2 className="text-lg font-semibold">Infrastructure Documents <span className="text-sm font-normal text-muted-foreground">(optional)</span></h2>
                    <div className="space-y-2">
                      <UploadSlot slotId="single_line" label="Single-line / electrical drawing"
                        accept=".pdf,.jpg,.jpeg,.png" attached={attachments.find(a => a.slotId === "single_line")}
                        uploading={uploading["single_line"]} error={uploadErrors["single_line"]}
                        onFile={f => uploadFile("single_line", "Single-line drawing", f)} />
                      <UploadSlot slotId="switchboard_data" label="Switchboard / transformer data sheet"
                        accept=".pdf,.jpg,.jpeg,.png" attached={attachments.find(a => a.slotId === "switchboard_data")}
                        uploading={uploading["switchboard_data"]} error={uploadErrors["switchboard_data"]}
                        onFile={f => uploadFile("switchboard_data", "Switchboard / transformer data", f)} />
                      <UploadSlot slotId="site_plan" label="Site plan or floor plan"
                        accept=".pdf,.jpg,.jpeg,.png" attached={attachments.find(a => a.slotId === "site_plan")}
                        uploading={uploading["site_plan"]} error={uploadErrors["site_plan"]}
                        onFile={f => uploadFile("site_plan", "Site plan", f)} />
                      {survey.scope.includes("solar") && (
                        <UploadSlot slotId="roof_plan" label="Roof plan or aerial photo"
                          accept=".pdf,.jpg,.jpeg,.png" attached={attachments.find(a => a.slotId === "roof_plan")}
                          uploading={uploading["roof_plan"]} error={uploadErrors["roof_plan"]}
                          onFile={f => uploadFile("roof_plan", "Roof plan / aerial photo", f)} />
                      )}
                    </div>
                  </section>
                </div>
              )}

              {/* ── Step 6: Backup & Objectives ── */}
              {currentStep === 6 && (
                <div className="space-y-8">
                  {survey.scope.includes("backup") && (
                    <section className="space-y-4">
                      <h2 className="text-lg font-semibold">Backup / Resilience Requirements</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label="Critical load to support (kW)">
                          <Input value={survey.criticalLoadKw} onChange={e => set("criticalLoadKw", e.target.value)} placeholder="e.g. 50 kW or Not sure" />
                        </Field>
                      </div>
                      <Field label="Required backup duration">
                        <RadioGrid name="backupDur" value={survey.backupDurationHours} onChange={v => set("backupDurationHours", v)} options={BACKUP_DURATIONS} labels={tBackupDurations as string[]} cols={2} />
                      </Field>
                      <Field label="Backup scope">
                        <RadioGrid name="backupScope" value={survey.backupScope} onChange={v => set("backupScope", v)} options={BACKUP_SCOPES} labels={tBackupScopes as string[]} cols={1} />
                      </Field>
                      <Field label="Existing backup equipment">
                        <RadioGrid name="existBackup" value={survey.existingBackup} onChange={v => set("existingBackup", v)} options={EXISTING_BACKUP} labels={tExistingBackup as string[]} cols={2} />
                      </Field>
                      <Field label="Automatic Transfer Switch (ATS)">
                        <RadioGrid name="ats" value={survey.ats} onChange={v => set("ats", v)} options={ATS_OPTIONS} labels={tAtsOptions as string[]} cols={1} />
                      </Field>
                    </section>
                  )}

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Commercial Objectives</h2>
                    <p className="text-sm text-muted-foreground">Select all objectives that apply to this project.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {OBJECTIVES.map((obj, i) => (
                        <label key={obj} className={`flex items-center gap-2.5 p-3 border rounded-lg cursor-pointer text-sm transition-colors
                          ${survey.objectives.includes(obj) ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"}`}>
                          <input type="checkbox" checked={survey.objectives.includes(obj)}
                            onChange={() => toggleObjective(obj)} className="accent-primary flex-shrink-0" />
                          {tObjectives[i] ?? obj}
                        </label>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Project Timeline & Budget</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Target installation date" hint="if known">
                        <Input type="date" value={survey.targetDate} onChange={e => set("targetDate", e.target.value)} />
                      </Field>
                    </div>
                    <Field label="Indicative budget range" hint="optional — helps installers scope appropriately">
                      <RadioGrid name="budget" value={survey.budgetRange} onChange={v => set("budgetRange", v)} options={BUDGET_RANGES} labels={tBudgetRanges as string[]} cols={1} />
                    </Field>
                  </section>

                  <section className="space-y-4">
                    <Field label="Additional notes or requirements" hint="optional">
                      <Textarea value={survey.additionalNotes} onChange={e => set("additionalNotes", e.target.value)}
                        placeholder="Any other details, preferences, constraints, or questions for the installers..."
                        className="min-h-24 resize-y" />
                    </Field>
                  </section>
                </div>
              )}

              {/* ── Step 7: Documents ── */}
              {currentStep === 7 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Project Documents</h2>
                  <p className="text-sm text-muted-foreground">
                    Upload any remaining project documents. All files are stored securely and shared only with invited, verified installers.
                    Accepted: PDF, images, XLS, XLSX, CSV.
                  </p>
                  <div className="space-y-2">
                    <UploadSlot slotId="doc_pv_existing" label="Existing PV documentation"
                      accept=".pdf,.jpg,.jpeg,.png,.xls,.xlsx,.csv" attached={attachments.find(a => a.slotId === "doc_pv_existing")}
                      uploading={uploading["doc_pv_existing"]} error={uploadErrors["doc_pv_existing"]}
                      onFile={f => uploadFile("doc_pv_existing", "Existing PV documentation", f)} />
                    <UploadSlot slotId="doc_other_1" label="Supporting document 1"
                      accept=".pdf,.jpg,.jpeg,.png,.xls,.xlsx,.csv" attached={attachments.find(a => a.slotId === "doc_other_1")}
                      uploading={uploading["doc_other_1"]} error={uploadErrors["doc_other_1"]}
                      onFile={f => uploadFile("doc_other_1", "Supporting document 1", f)} />
                    <UploadSlot slotId="doc_other_2" label="Supporting document 2"
                      accept=".pdf,.jpg,.jpeg,.png,.xls,.xlsx,.csv" attached={attachments.find(a => a.slotId === "doc_other_2")}
                      uploading={uploading["doc_other_2"]} error={uploadErrors["doc_other_2"]}
                      onFile={f => uploadFile("doc_other_2", "Supporting document 2", f)} />
                    <UploadSlot slotId="doc_other_3" label="Supporting document 3"
                      accept=".pdf,.jpg,.jpeg,.png,.xls,.xlsx,.csv" attached={attachments.find(a => a.slotId === "doc_other_3")}
                      uploading={uploading["doc_other_3"]} error={uploadErrors["doc_other_3"]}
                      onFile={f => uploadFile("doc_other_3", "Supporting document 3", f)} />
                  </div>
                </div>
              )}

              {/* ── Step 8: Review & Submit ── */}
              {currentStep === 8 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Commercial Project RFQ Summary</h2>
                  <p className="text-sm text-muted-foreground">
                    Review your project specification. All invited installers receive this identical scope and will price accordingly for like-for-like comparison.
                  </p>

                  <SummarySection title="Organisation & Contact">
                    <SR label="Company" value={survey.company} />
                    {survey.businessId && <SR label="Business ID" value={survey.businessId} />}
                    {survey.vatNumber && <SR label="VAT Number" value={survey.vatNumber} />}
                    <SR label="Contact" value={survey.contactName} />
                    {survey.contactRole && <SR label="Role" value={survey.contactRole} />}
                    <SR label="Email" value={survey.email} />
                    <SR label="Phone" value={survey.phone} />
                    <SR label="Site Location" value={[survey.postcode, survey.municipality].filter(Boolean).join(", ")} />
                    {survey.siteOwnership && <SR label="Ownership" value={survey.siteOwnership} />}
                    {survey.projectStage && <SR label="Project Stage" value={survey.projectStage} />}
                  </SummarySection>

                  <SummarySection title="Project Scope">
                    <SR label="Includes" value={SCOPE_OPTIONS.filter(o => survey.scope.includes(o.id)).map(o => o.label).join(", ")} />
                    {survey.scopeOther && <SR label="Other" value={survey.scopeOther} />}
                  </SummarySection>

                  {survey.scope.includes("ess") && (
                    <SummarySection title="ESS Sizing">
                      {survey.essPowerBand && <SR label="Power Capacity" value={survey.essPowerBand} />}
                      {survey.essEnergyBand && <SR label="Energy Capacity" value={survey.essEnergyBand} />}
                      {survey.essNotes && <SR label="Notes" value={survey.essNotes} />}
                    </SummarySection>
                  )}

                  {survey.scope.includes("solar") && (
                    <SummarySection title="Solar PV">
                      {survey.solarKwp && <SR label="Capacity" value={survey.solarKwp} />}
                      {survey.solarNotes && <SR label="Notes" value={survey.solarNotes} />}
                    </SummarySection>
                  )}

                  <SummarySection title="Energy Profile">
                    {survey.annualConsumptionKwh && <SR label="Annual Consumption" value={survey.annualConsumptionKwh + " kWh"} />}
                    {survey.peakDemandKw && <SR label="Peak Demand" value={survey.peakDemandKw + " kW"} />}
                    {survey.connectionCapacity && <SR label="Grid Connection" value={survey.connectionCapacity} />}
                    {survey.operatingHours && <SR label="Operating Hours" value={survey.operatingHours} />}
                  </SummarySection>

                  <SummarySection title="Site & Infrastructure">
                    {survey.supplyVoltage && <SR label="Supply Voltage" value={survey.supplyVoltage} />}
                    {survey.essSiteType && <SR label="ESS Site Type" value={survey.essSiteType} />}
                    {survey.essAreaM2 && <SR label="ESS Area" value={survey.essAreaM2} />}
                    {survey.vehicleAccess && <SR label="Vehicle Access" value={survey.vehicleAccess} />}
                    {survey.essToSwitchboardM && <SR label="ESS → Switchboard" value={survey.essToSwitchboardM} />}
                    {survey.trenchingRequired && <SR label="Trenching" value={survey.trenchingRequired} />}
                  </SummarySection>

                  {survey.scope.includes("backup") && (
                    <SummarySection title="Backup Requirements">
                      {survey.criticalLoadKw && <SR label="Critical Load" value={survey.criticalLoadKw + " kW"} />}
                      {survey.backupDurationHours && <SR label="Duration" value={survey.backupDurationHours} />}
                      {survey.backupScope && <SR label="Scope" value={survey.backupScope} />}
                    </SummarySection>
                  )}

                  {survey.objectives.length > 0 && (
                    <SummarySection title="Objectives">
                      <SR label="Priorities" value={survey.objectives.join(", ")} />
                    </SummarySection>
                  )}

                  <SummarySection title="Timeline & Budget">
                    {survey.targetDate && <SR label="Target Date" value={survey.targetDate} />}
                    {survey.budgetRange && <SR label="Budget" value={survey.budgetRange} />}
                  </SummarySection>

                  {attachments.length > 0 && (
                    <SummarySection title={`Attached Files (${attachments.length})`}>
                      {attachments.map(a => (
                        <SR key={a.slotId} label={a.label} value={`${a.name} (${(a.size / 1024).toFixed(0)} KB)`} />
                      ))}
                    </SummarySection>
                  )}

                  {/* Auth gate */}
                  {!isAuthenticated && (
                    <div className="border border-border rounded-xl p-6 text-center bg-muted/30">
                      <p className="font-semibold mb-1">Sign in to submit your RFQ</p>
                      <p className="text-sm text-muted-foreground mb-4">Your project data is preserved. Sign in to continue — we'll bring you right back.</p>
                      <Button onClick={() => { window.location.href = `/api/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`; }}>
                        Sign in to continue
                      </Button>
                    </div>
                  )}

                  {error && (
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">{error}</div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    By submitting you agree to Procura ESS sharing this specification with invited, verified commercial installers for the purpose of preparing proposals.
                  </p>
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-between pt-4 border-t border-border">
                <Button variant="outline" onClick={() => setStepIndex(i => Math.max(0, i - 1))} disabled={stepIndex === 0}>
                  <ArrowLeft className="w-4 h-4 mr-2" />Previous
                </Button>
                <div className="flex items-center gap-2">
                  {stepIndex > 0 && !isFinalStep && (
                    <Button variant={draftSaveFailed ? "destructive" : "outline"} size="sm" onClick={handleSaveDraft}>
                      {draftSaveFailed ? "Save failed ✗" : draftSaved ? "Saved ✓" : "Save Draft"}
                    </Button>
                  )}
                  {!isFinalStep ? (
                    <Button onClick={() => setStepIndex(i => i + 1)} disabled={!canGoNext()}>
                      Next<ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  ) : (
                    <Button
                      onClick={handleSubmit}
                      disabled={submitting || !isAuthenticated || !survey.company || !survey.contactName || !survey.email || !survey.phone || !survey.municipality}>
                      {submitting
                        ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting…</>
                        : "Submit Project RFQ"}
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

function RadioGrid({ name, value, onChange, options, labels, cols = 2 }: {
  name: string; value: string; onChange: (v: string) => void;
  options: string[]; labels?: string[]; cols?: number;
}) {
  const colClass = { 1: "grid-cols-1", 2: "grid-cols-1 sm:grid-cols-2", 3: "grid-cols-1 sm:grid-cols-3" }[cols] ?? "grid-cols-1 sm:grid-cols-2";
  return (
    <div className={`grid ${colClass} gap-2 pt-1`}>
      {options.map((opt, i) => (
        <label key={opt} className={`flex items-center gap-2.5 p-2.5 border rounded-lg cursor-pointer transition-colors text-sm select-none
          ${value === opt ? "border-primary bg-primary/5 text-foreground font-medium" : "border-border hover:bg-muted/30 text-foreground"}`}>
          <input type="radio" name={name} value={opt} checked={value === opt}
            onChange={() => onChange(opt)} className="accent-primary flex-shrink-0" />
          <span>{labels?.[i] ?? opt}</span>
        </label>
      ))}
    </div>
  );
}

function UploadSlot({ slotId, label, hint, attached, uploading, error, onFile, accept = ".pdf,.jpg,.jpeg,.png,.heic" }: {
  slotId: string; label: string; hint?: string;
  attached?: { name: string; size: number };
  uploading?: boolean; error?: string;
  onFile: (f: File) => void; accept?: string;
}) {
  return (
    <div className="p-3.5 border border-dashed border-border rounded-lg bg-muted/10 hover:bg-muted/20 transition-colors">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          {attached
            ? <FileCheck2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            : <UploadCloud className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
          <div className="min-w-0">
            <p className="text-sm truncate">{label}</p>
            {hint && !attached && <p className="text-xs text-muted-foreground">{hint}</p>}
            {attached && <p className="text-xs text-emerald-600">✓ {attached.name} ({(attached.size / 1024).toFixed(0)} KB)</p>}
          </div>
        </div>
        <label className={`cursor-pointer flex-shrink-0 ${uploading ? "pointer-events-none opacity-50" : ""}`}>
          <span className="text-xs px-3 py-1.5 rounded border border-border bg-background hover:bg-muted/50 transition-colors whitespace-nowrap">
            {uploading ? <><Loader2 className="w-3 h-3 inline animate-spin mr-1" />Uploading…</> : attached ? "Replace" : "Choose file"}
          </span>
          <input type="file" className="hidden" accept={accept}
            disabled={uploading} onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
      </div>
      {error && <p className="text-xs text-destructive mt-1.5 ml-7">{error}</p>}
    </div>
  );
}

function SummarySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 bg-muted/40 border-b border-border">
        <p className="text-sm font-semibold text-foreground">{title}</p>
      </div>
      <div className="divide-y divide-border/60">{children}</div>
    </div>
  );
}

function SR({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex gap-3 px-4 py-2.5">
      <span className="text-xs text-muted-foreground w-36 flex-shrink-0 pt-0.5">{label}</span>
      <span className="text-sm text-foreground flex-1">{value}</span>
    </div>
  );
}
