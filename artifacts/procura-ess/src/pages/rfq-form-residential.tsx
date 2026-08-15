import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { trackEvent } from "@/lib/analytics";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft, ArrowRight, CheckCircle2, Loader2, UploadCloud, FileCheck2,
  Info, AlertTriangle, Sparkles, ChevronDown, ChevronUp, Plus,
} from "lucide-react";
import { calculateResidential, baselineInstalledCostInclVat, type ResidentialInputs } from "@/lib/calculator-engine";

// ─── Options ──────────────────────────────────────────────────────────────────

const PROPERTY_TYPES = ["Detached house", "Semi-detached / pair house", "Terraced house", "Apartment / flat", "Small commercial premises", "Farm / rural property", "Other"];
const BUILD_DECADES = ["Pre-1970", "1970–1990", "1991–2010", "2011–2020", "2021+", "Not sure"];
const PHASE_OPTIONS = ["1-phase (230 V)", "3-phase (400 V)", "Not sure"];
const FUSE_OPTIONS = ["25 A", "35 A", "50 A", "63 A", "100 A+", "Not sure"];
const ANNUAL_KWH = ["Under 5,000 kWh", "5,000–10,000 kWh", "10,000–15,000 kWh", "15,000–20,000 kWh", "Over 20,000 kWh", "Not sure"];
const ESS_CAPACITY = ["5–10 kWh (1–2 bedroom)", "10–15 kWh (2–3 bedroom)", "15–20 kWh (3–4 bedroom)", "20–30 kWh (large home / small business)", "30+ kWh (large property / high use)", "Not sure — advise me"];
const BACKUP_OPTIONS = ["Yes — I want backup power", "No", "Not sure / Tell me more"];
const ESS_LOCATIONS = ["Garage", "Utility / technical room", "Basement", "Outdoors (weatherproof unit)", "Separate outbuilding", "Other", "Not sure"];
const SOLAR_KW = ["10 kWp", "15 kWp", "20 kWp", "25 kWp", "30 kWp", "35 kWp", "40 kWp", "Not sure"] as const;
const ROOF_TYPES = ["Pitched — tile / slate", "Pitched — metal / corrugated", "Flat", "Mixed (pitched + flat)", "Not sure"];
const ROOF_STOREYS = ["Single storey", "Two storeys", "Three+ storeys", "Not sure"];
const ORIENTATIONS = ["South", "South-East", "South-West", "East–West split", "North (limited)", "Not sure"];
const SHADING = ["None", "Minor (small obstructions only)", "Significant shading", "Not sure"];
const OBSTRUCTIONS = ["Chimney", "Skylights / rooflights", "Satellite dish / aerials", "Solar thermal panels", "Dormer windows", "None"];
const INVERTER_DECISIONS = ["Retain if compatible", "Replace with battery-ready inverter", "Installer's recommendation", "Not sure"];
const CABLE_DISTANCES = ["0–5 m", "5–10 m", "10–20 m", "20–30 m", "30+ m", "Not sure"];
const CABLE_ROUTES = [
  "Same room as main board (simplest)",
  "Same floor, different room",
  "Different floor — internal only",
  "External run / through walls to outbuilding",
  "Complex — multiple floors, external, or trenching likely",
  "Not sure",
];
const EV_OPTIONS = ["Already have an EV charger", "Want an EV charger installed", "Not needed"];
const VPP_OPTIONS = ["Yes — interested in earning from my battery", "No", "Tell me more first"];

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface Attachment {
  slotId: string;
  label: string;
  objectPath: string;
  name: string;
  contentType: string;
  size: number;
}

interface Survey {
  // Step 0: Property & Goals
  propertyType: string;
  buildDecade: string;
  phase: string;
  mainFuseA: string;
  annualKwh: string;
  goals: string[];

  // Step 2: Contact Details
  nameOrCompany: string;
  contactName: string;
  email: string;
  phone: string;
  postcode: string;
  municipality: string;

  // Step 3: Battery Storage
  essCapacityKwh: string;
  backupWanted: string;
  backupScope: string;
  backupKeyLoads: string;
  essLocation: string;

  // Step 4: Solar PV
  hasExistingSolar: string;
  existingSolarKw: string;
  existingPanelCount: string;
  existingInverterModel: string;
  existingInstallYear: string;
  existingInverterDecision: string;
  newSolarDesiredKw: string;
  roofType: string;
  roofStoreys: string;
  roofOrientation: string;
  roofShading: string;
  roofObstructions: string[];

  // Step 5: Cabling
  essToBoardDistance: string;
  essToSolarBoardDistance: string;
  cableRouteComplexity: string;

  // Step 6: EV, Revenue, Access
  evCharging: string;
  vppInterest: string;
  accessNotes: string;

  // Final notes
  additionalNotes: string;

  // Step 7: Documents & Photos
  billsUploadLater: boolean;
}

interface CalculatorSnap {
  batteryKwh: number;
  batteryKw: number;
  annualConsumption: number;
  solarKwp: number;
  vpp: boolean;
  tariff: "spot" | "fixed";
  location: "south" | "central" | "north";
  expectedAnnualBenefit: number;
  annualBenefitLower: number;
  annualBenefitUpper: number;
  expectedPaybackYears: number;
  tenYearNetReturn: number;
}

const INIT: Survey = {
  propertyType: "", buildDecade: "", phase: "", mainFuseA: "", annualKwh: "",
  goals: [],
  nameOrCompany: "", contactName: "", email: "", phone: "", postcode: "", municipality: "",
  essCapacityKwh: "", backupWanted: "", backupScope: "", backupKeyLoads: "", essLocation: "",
  hasExistingSolar: "",
  existingSolarKw: "", existingPanelCount: "", existingInverterModel: "", existingInstallYear: "", existingInverterDecision: "",
  newSolarDesiredKw: "",
  roofType: "", roofStoreys: "", roofOrientation: "", roofShading: "", roofObstructions: [],
  essToBoardDistance: "", essToSolarBoardDistance: "", cableRouteComplexity: "",
  evCharging: "", vppInterest: "", accessNotes: "",
  additionalNotes: "",
  billsUploadLater: false,
};

// ─── Step definitions ─────────────────────────────────────────────────────────

const ALL_STEPS = [
  "Property & Goals",    // 0
  "Quick Estimate",      // 1
  "Contact Details",     // 2
  "Battery Storage",     // 3 — if goals includes ess
  "Solar PV",            // 4 — if goals includes solar
  "Cabling & Distances", // 5 — if ess or solar
  "EV & Revenue",        // 6
  "Documents & Photos",  // 7
  "Recommendation",      // 8
  "Review & Submit",     // 9
];

function getActiveIndices(goals: string[]): number[] {
  const hasESS = goals.includes("ess");
  const hasSolar = goals.includes("solar");
  const indices = [0, 1, 2];
  if (hasESS) indices.push(3);
  if (hasSolar) indices.push(4);
  if (hasESS || hasSolar) indices.push(5);
  indices.push(6, 7, 8, 9);
  return indices;
}

// ─── Snap bucket helpers ──────────────────────────────────────────────────────

function snapToEssCapacity(kWh: number): string {
  if (kWh <= 10) return ESS_CAPACITY[0];
  if (kWh <= 15) return ESS_CAPACITY[1];
  if (kWh <= 20) return ESS_CAPACITY[2];
  if (kWh <= 30) return ESS_CAPACITY[3];
  return ESS_CAPACITY[4];
}

function snapToAnnualKwh(consumption: number): string {
  if (consumption < 5000) return ANNUAL_KWH[0];
  if (consumption <= 10000) return ANNUAL_KWH[1];
  if (consumption <= 15000) return ANNUAL_KWH[2];
  if (consumption <= 20000) return ANNUAL_KWH[3];
  return ANNUAL_KWH[4];
}

function essCapacityToKwh(label: string): number | null {
  if (label.startsWith("5–10")) return 7.5;
  if (label.startsWith("10–15")) return 12.5;
  if (label.startsWith("15–20")) return 17.5;
  if (label.startsWith("20–30")) return 25;
  if (label.startsWith("30+")) return 35;
  return null;
}

function annualKwhToNumber(label: string): number | null {
  if (label === "Under 5,000 kWh") return 3500;
  if (label === "5,000–10,000 kWh") return 7500;
  if (label === "10,000–15,000 kWh") return 12500;
  if (label === "15,000–20,000 kWh") return 17500;
  if (label === "Over 20,000 kWh") return 22000;
  return null;
}

// ─── HEIC/HEIF helper ─────────────────────────────────────────────────────────

function resolveContentType(file: File): string {
  const n = file.name.toLowerCase();
  if (n.endsWith('.heic') || n.endsWith('.heif')) return 'image/heic';
  return file.type || 'application/octet-stream';
}

function currency(n: number) {
  return "€" + n.toLocaleString("fi-FI", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

// ─── Component ────────────────────────────────────────────────────────────────

const DRAFT_KEY = 'procura_draft_residential';
const SNAP_KEY = 'procura_calc_snap';
const BASE = import.meta.env.BASE_URL.replace(/\/$/g, '');

export default function ResidentialRfqForm() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [stepIndex, setStepIndex] = useState(0);
  const [survey, setSurvey] = useState<Survey>(INIT);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [draftSaveFailed, setDraftSaveFailed] = useState(false);
  // Funnel event — fires once when this form is first visited
  useEffect(() => { trackEvent({ name: "rfq_started", params: { rfq_type: "residential" } }); }, []);

  // Snap state
  const [calculatorSnap, setCalculatorSnap] = useState<CalculatorSnap | null>(null);
  const [snapPrefilled, setSnapPrefilled] = useState<string[]>([]); // which survey fields came from snap

  // Upload Later & bill slot reveal
  const [visibleBills, setVisibleBills] = useState(1);

  // Mini-calculator (Step 1, direct entry)
  const [miniKwh, setMiniKwh] = useState(10);
  const [miniCost, setMiniCost] = useState(() => Math.round(baselineInstalledCostInclVat(10) / 100) * 100);

  const { isAuthenticated } = useAuth();

  // ── Locale display labels (English values stored in state; locale labels shown in UI) ──
  const tSteps           = t("rfq.residential.steps",                   { returnObjects: true }) as readonly string[];
  const tPropertyTypes   = t("rfq.residential.options.propertyTypes",   { returnObjects: true }) as readonly string[];
  const tBuildDecades    = t("rfq.residential.options.buildDecades",    { returnObjects: true }) as readonly string[];
  const tPhaseOptions    = t("rfq.residential.options.phaseOptions",    { returnObjects: true }) as readonly string[];
  const tFuseOptions     = t("rfq.residential.options.fuseOptions",     { returnObjects: true }) as readonly string[];
  const tAnnualKwh       = t("rfq.residential.options.annualKwh",       { returnObjects: true }) as readonly string[];
  const tEssCapacity     = t("rfq.residential.options.essCapacity",     { returnObjects: true }) as readonly string[];
  const tBackupOptions   = t("rfq.residential.options.backupOptions",   { returnObjects: true }) as readonly string[];
  const tEssLocations    = t("rfq.residential.options.essLocations",    { returnObjects: true }) as readonly string[];
  const tRoofTypes       = t("rfq.residential.options.roofTypes",       { returnObjects: true }) as readonly string[];
  const tRoofStoreys     = t("rfq.residential.options.roofStoreys",     { returnObjects: true }) as readonly string[];
  const tOrientations    = t("rfq.residential.options.orientations",    { returnObjects: true }) as readonly string[];
  const tShading         = t("rfq.residential.options.shading",         { returnObjects: true }) as readonly string[];
  const tObstructions    = t("rfq.residential.options.obstructions",    { returnObjects: true }) as readonly string[];
  const tInverterDecs    = t("rfq.residential.options.inverterDecisions",{ returnObjects: true }) as readonly string[];
  const tCableDistances  = t("rfq.residential.options.cableDistances",  { returnObjects: true }) as readonly string[];
  const tCableRoutes     = t("rfq.residential.options.cableRoutes",     { returnObjects: true }) as readonly string[];
  const tEvOptions       = t("rfq.residential.options.evOptions",       { returnObjects: true }) as readonly string[];
  const tVppOptions      = t("rfq.residential.options.vppOptions",      { returnObjects: true }) as readonly string[];

  const activeIndices = getActiveIndices(survey.goals);
  const currentStep = activeIndices[stepIndex];
  const totalVisible = activeIndices.length;

  const set = (field: keyof Survey, value: string) =>
    setSurvey(s => ({ ...s, [field]: value }));

  const toggleGoal = (id: string) =>
    setSurvey(s => ({
      ...s,
      goals: s.goals.includes(id) ? s.goals.filter(g => g !== id) : [...s.goals, id],
    }));

  const toggleObstruction = (item: string) =>
    setSurvey(s => ({
      ...s,
      roofObstructions: s.roofObstructions.includes(item)
        ? s.roofObstructions.filter(o => o !== item)
        : [...s.roofObstructions, item],
    }));

  // ─── Mount: read snap from URL + restore localStorage draft ──────────────

  useEffect(() => {
    // 1. Read snap from URL query params
    let snap: CalculatorSnap | null = null;
    const params = new URLSearchParams(window.location.search);
    if (params.get("from") === "calculator" && params.get("snap")) {
      try {
        snap = JSON.parse(atob(params.get("snap")!));
        sessionStorage.setItem(SNAP_KEY, JSON.stringify(snap));
        // Strip snap from URL so refresh doesn't re-apply over a draft
        window.history.replaceState({}, "", window.location.pathname);
      } catch {}
    } else {
      // Try sessionStorage for snap from a previous calculator visit
      try {
        const stored = sessionStorage.getItem(SNAP_KEY);
        if (stored) snap = JSON.parse(stored);
      } catch {}
    }
    setCalculatorSnap(snap);
    if (snap) setMiniKwh(snap.batteryKwh ?? 10);

    // 2. Try localStorage draft — if non-empty, it wins over snap pre-fills
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.survey?.nameOrCompany || saved.survey?.goals?.length > 0) {
          setSurvey(prev => ({ ...prev, ...saved.survey }));
          if (Array.isArray(saved.attachments) && saved.attachments.length > 0) {
            setAttachments(saved.attachments);
            const billCount = saved.attachments.filter((a: Attachment) => a.slotId?.startsWith('bill_')).length;
            if (billCount > 0) setVisibleBills(Math.min(12, billCount + 1));
          }
          if (typeof saved.stepIndex === 'number' && saved.stepIndex > 0) setStepIndex(saved.stepIndex);
          return; // Draft wins — don't apply snap pre-fills
        }
      }
    } catch {}

    // 3. No draft — apply snap pre-fills
    if (snap) {
      const prefillGoals: string[] = [];
      if (snap.batteryKwh > 0) prefillGoals.push("ess");
      if (snap.solarKwp > 0) prefillGoals.push("solar");

      const updates: Partial<Survey> = {};
      const prefilled: string[] = [];

      if (prefillGoals.length > 0) { updates.goals = prefillGoals; prefilled.push("goals"); }
      if (snap.batteryKwh > 0) { updates.essCapacityKwh = snapToEssCapacity(snap.batteryKwh); prefilled.push("essCapacityKwh"); }
      if (snap.annualConsumption > 0) { updates.annualKwh = snapToAnnualKwh(snap.annualConsumption); prefilled.push("annualKwh"); }
      if (snap.vpp) { updates.vppInterest = VPP_OPTIONS[0]; prefilled.push("vppInterest"); }

      setSurvey(prev => ({ ...prev, ...updates }));
      setSnapPrefilled(prefilled);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── LocalStorage draft auto-save ─────────────────────────────────────────

  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ survey, attachments, stepIndex })); } catch {}
  }, [survey, attachments, stepIndex]);

  // ─── Server autosave (signed-in users, debounced 2.5s) ───────────────────

  useEffect(() => {
    if (!isAuthenticated || stepIndex === 0) return;
    const timer = setTimeout(async () => {
      try {
        await fetch(`${BASE}/api/customer-portal/draft/residential`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ draftData: { survey, attachments, stepIndex } }),
        });
      } catch {}
    }, 2500);
    return () => clearTimeout(timer);
  }, [survey, attachments, stepIndex, isAuthenticated]);

  // ─── Load server draft when signed in ────────────────────────────────────

  useEffect(() => {
    if (!isAuthenticated) return;
    fetch(`${BASE}/api/customer-portal/draft/residential`, { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data?.draftData) return;
        const { survey: s, attachments: a, stepIndex: si } = data.draftData;
        if (s?.nameOrCompany || s?.goals?.length > 0) {
          setSurvey(prev => ({ ...prev, ...s }));
          if (Array.isArray(a) && a.length > 0) {
            setAttachments(a);
            const billCount = a.filter((att: Attachment) => att.slotId?.startsWith('bill_')).length;
            if (billCount > 0) setVisibleBills(Math.min(12, billCount + 1));
          }
          if (typeof si === 'number' && si > 0) setStepIndex(si);
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  // ─── Upload ───────────────────────────────────────────────────────────────

  async function uploadFile(slotId: string, label: string, file: File) {
    if (file.size > 20 * 1024 * 1024) {
      setUploadErrors(p => ({ ...p, [slotId]: "File is too large (max 20 MB). Please compress or choose a smaller file." }));
      return;
    }
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/heic", "image/heif"];
    const ct = resolveContentType(file);
    if (!allowed.includes(ct)) {
      setUploadErrors(p => ({ ...p, [slotId]: "Accepted formats: PDF, JPG, PNG, HEIC" }));
      return;
    }
    setUploading(p => ({ ...p, [slotId]: true }));
    setUploadErrors(p => { const n = { ...p }; delete n[slotId]; return n; });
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
      // Auto-reveal next bill slot on successful bill upload
      if (slotId.startsWith('bill_')) {
        const num = parseInt(slotId.replace('bill_', ''));
        setVisibleBills(v => Math.min(12, Math.max(v, num + 1)));
      }
    } catch (err: any) {
      setUploadErrors(p => ({ ...p, [slotId]: err.message || "Upload failed" }));
    } finally {
      setUploading(p => ({ ...p, [slotId]: false }));
    }
  }

  function deriveProjectType() {
    const parts: string[] = [];
    if (survey.goals.includes("ess")) parts.push("Energy Storage System (ESS)");
    if (survey.goals.includes("solar")) parts.push("Solar PV");
    if (survey.goals.includes("ev")) parts.push("EV Charging");
    return parts.length > 0 ? parts.join(" + ") : "Residential Energy";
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
          company: survey.nameOrCompany,
          contactName: survey.contactName || survey.nameOrCompany,
          email: survey.email,
          phone: survey.phone,
          municipality: survey.municipality || survey.postcode,
          projectType: deriveProjectType(),
          customerType: "residential",
          hasSolar: survey.goals.includes("solar"),
          backupRequired: survey.backupWanted === "Yes — I want backup power",
          vppInterest: survey.vppInterest.startsWith("Yes"),
          notes: survey.additionalNotes || undefined,
          surveyData: survey,
          attachments,
          calculatorSnapshot: calculatorSnap ?? undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Submission failed");
      }
      const data = await res.json();
      trackEvent({ name: "rfq_submitted", params: { rfq_type: "residential" } });
      localStorage.removeItem(DRAFT_KEY);
      sessionStorage.removeItem(SNAP_KEY);
      if (isAuthenticated) {
        fetch(`${BASE}/api/customer-portal/draft/residential`, { method: 'DELETE', credentials: 'include' }).catch(() => {});
      }
      setLocation(`/rfq/success?rfqNumber=${encodeURIComponent(data.rfqNumber)}`);
    } catch (e: any) {
      setError(e.message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const canGoNext = () => {
    if (currentStep === 0) return survey.goals.length > 0;
    if (currentStep === 1) return true;
    if (currentStep === 2) return !!(survey.nameOrCompany && survey.email && survey.phone && survey.municipality);
    if (currentStep === 3) return !!survey.essCapacityKwh;
    if (currentStep === 4) return !!survey.hasExistingSolar;
    return true;
  };

  // ─── Indicative calc for Recommendation step ──────────────────────────────

  function buildRecommendationResult() {
    // Prefer snap figures (user tuned the calculator themselves)
    if (calculatorSnap) return null; // handled inline with snap data
    const kwh = essCapacityToKwh(survey.essCapacityKwh);
    if (!kwh || !survey.goals.includes("ess")) return null;
    const annual = annualKwhToNumber(survey.annualKwh) ?? 8000;
    const solarKwp = survey.goals.includes("solar")
      ? (survey.hasExistingSolar === "Yes — I have an existing system"
          ? parseFloat(survey.existingSolarKw) || 0
          : parseFloat(survey.newSolarDesiredKw) || 0)
      : 0;
    try {
      return calculateResidential({
        batteryKwh: kwh,
        batteryKw: Math.max(3, Math.round(kwh / 2)),
        installedCostEur: Math.round(baselineInstalledCostInclVat(kwh)),
        annualConsumptionKwh: annual,
        tariffType: "spot",
        fixedTariffEur: 0.16,
        solarKwp,
        vppParticipation: survey.vppInterest.startsWith("Yes"),
        location: "south",
      } as ResidentialInputs);
    } catch { return null; }
  }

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
                Residential &amp; Small Business
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Get Installation Quotes</h1>
              <p className="text-muted-foreground leading-relaxed mb-5">
                Tell us about your property and energy goals. Verified installers will use this to prepare accurate quotes — no site visit needed for an initial price.
              </p>

              {/* Progress bar (mobile-primary) */}
              <div className="space-y-2 mb-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground">{tSteps[activeIndices[stepIndex]] ?? ALL_STEPS[activeIndices[stepIndex]]}</span>
                  <span className="text-muted-foreground text-xs">Step {stepIndex + 1} of {totalVisible}</span>
                </div>
                <Progress value={Math.round(((stepIndex + 1) / totalVisible) * 100)} className="h-2" />
              </div>

              {/* Step dot strip — desktop only */}
              <div className="hidden md:flex items-center gap-1 mt-4 flex-wrap">
                {activeIndices.map((logicalStep, pos) => {
                  const isCompleted = pos < stepIndex;
                  const isCurrent = pos === stepIndex;
                  return (
                    <button
                      key={logicalStep}
                      onClick={() => { if (isCompleted) setStepIndex(pos); }}
                      title={tSteps[logicalStep] ?? ALL_STEPS[logicalStep]}
                      disabled={!isCompleted}
                      className={`w-7 h-7 rounded-full text-xs font-medium flex items-center justify-center transition-all
                        ${isCurrent ? "bg-primary text-primary-foreground" : ""}
                        ${isCompleted ? "bg-primary/20 text-primary hover:bg-primary/30 cursor-pointer" : ""}
                        ${!isCurrent && !isCompleted ? "bg-muted text-muted-foreground cursor-default" : ""}
                      `}
                    >
                      {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : pos + 1}
                    </button>
                  );
                })}
                <span className="ml-2 text-xs text-muted-foreground">
                  {tSteps[activeIndices[stepIndex]] ?? ALL_STEPS[activeIndices[stepIndex]]}
                </span>
              </div>
            </div>

            <div className="p-8 md:p-10 space-y-6">

              {/* ── Step 0: Property & Goals ── */}
              {currentStep === 0 && (
                <div className="space-y-8">
                  {/* Snap hint banner */}
                  {calculatorSnap && snapPrefilled.length > 0 && (
                    <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/20 rounded-xl text-sm">
                      <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-primary">Calculator results carried over</p>
                        <p className="text-muted-foreground text-xs mt-0.5">
                          We've pre-filled your goals and capacity from the calculator. You can review and edit everything below.
                        </p>
                      </div>
                    </div>
                  )}

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">What are you looking to install?</h2>
                    <p className="text-sm text-muted-foreground">Select all that apply. Your answers shape which questions follow.</p>
                    <div className="space-y-3">
                      {[
                        { id: "ess", title: "Energy Storage System (ESS)", desc: "Store solar or cheap overnight electricity, reduce bills and protect against outages" },
                        { id: "solar", title: "Solar PV panels", desc: "Generate your own electricity from the sun" },
                        { id: "ev", title: "EV charging point", desc: "Charge your electric vehicle at home" },
                      ].map(goal => (
                        <div key={goal.id}
                          className={`p-4 border rounded-xl cursor-pointer transition-all ${survey.goals.includes(goal.id) ? "border-primary bg-primary/5" : "border-border hover:border-primary/40 hover:bg-muted/30"}`}
                          onClick={() => toggleGoal(goal.id)}>
                          <div className="flex items-start gap-3">
                            <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors
                              ${survey.goals.includes(goal.id) ? "bg-primary" : "border-2 border-muted-foreground/30"}`}>
                              {survey.goals.includes(goal.id) && <CheckCircle2 className="w-3 h-3 text-primary-foreground" />}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{goal.title}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{goal.desc}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    {survey.goals.length === 0 && (
                      <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        Please select at least one goal to continue.
                      </p>
                    )}
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Property Details <span className="text-sm font-normal text-muted-foreground">(optional — helps installers quote accurately)</span></h2>
                    <Field label="Property Type">
                      <RadioGrid name="propType" value={survey.propertyType} onChange={v => set("propertyType", v)} options={PROPERTY_TYPES} labels={tPropertyTypes as string[]} cols={2} />
                    </Field>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label="Build Decade">
                        <RadioGrid name="buildDecade" value={survey.buildDecade} onChange={v => set("buildDecade", v)} options={BUILD_DECADES} labels={tBuildDecades as string[]} cols={1} />
                      </Field>
                      <Field label="Electrical Supply">
                        <RadioGrid name="phase" value={survey.phase} onChange={v => set("phase", v)} options={PHASE_OPTIONS} labels={tPhaseOptions as string[]} cols={1} />
                      </Field>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label="Main Fuse Size" hint="usually labelled on your fuse board">
                        <RadioGrid name="fuse" value={survey.mainFuseA} onChange={v => set("mainFuseA", v)} options={FUSE_OPTIONS} labels={tFuseOptions as string[]} cols={2} />
                      </Field>
                      <Field label="Annual Electricity Consumption">
                        {snapPrefilled.includes("annualKwh") && survey.annualKwh && (
                          <PrefilledChip field="annualKwh" prefilled={snapPrefilled} />
                        )}
                        <RadioGrid name="annualKwh" value={survey.annualKwh} onChange={v => set("annualKwh", v)} options={ANNUAL_KWH} labels={tAnnualKwh as string[]} cols={1} />
                      </Field>
                    </div>
                  </section>
                </div>
              )}

              {/* ── Step 1: Quick Estimate ── */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold mb-1">Your Indicative Estimate</h2>
                    <p className="text-sm text-muted-foreground">
                      {calculatorSnap
                        ? "Based on the settings you tuned in the calculator."
                        : "A rough estimate based on your goals. Adjust the battery size to explore different scenarios."}
                    </p>
                  </div>

                  {/* Disclaimer */}
                  <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
                    <p>
                      <strong>Indicative estimate only — not a quote.</strong> Actual savings vary by tariff, usage pattern, battery performance, aggregator terms, and future electricity prices. Installer quotes will reflect your specific site conditions.
                    </p>
                  </div>

                  {calculatorSnap ? (
                    /* Show snap figures */
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-1">
                        <span className="bg-muted px-2 py-1 rounded">Battery: {calculatorSnap.batteryKwh} kWh</span>
                        {calculatorSnap.solarKwp > 0 && <span className="bg-muted px-2 py-1 rounded">Solar: {calculatorSnap.solarKwp} kWp</span>}
                        <span className="bg-muted px-2 py-1 rounded">Tariff: {calculatorSnap.tariff}</span>
                        {calculatorSnap.vpp && <span className="bg-muted px-2 py-1 rounded">VPP: included</span>}
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded font-medium">From your calculator</span>
                      </div>
                      <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                        <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-primary">Expected annual benefit</p>
                        <p className="text-2xl font-bold text-primary">{currency(calculatorSnap.expectedAnnualBenefit)}<span className="text-sm ml-0.5 opacity-80">/yr</span></p>
                        <p className="text-xs mt-1 text-muted-foreground">Estimate range: {currency(calculatorSnap.annualBenefitLower)}–{currency(calculatorSnap.annualBenefitUpper)}/yr</p>
                        <p className="text-xs mt-1 text-muted-foreground">Expected payback <strong>{calculatorSnap.expectedPaybackYears} yrs</strong> · 10-yr net return <strong>{currency(calculatorSnap.tenYearNetReturn)}</strong></p>
                      </div>
                    </div>
                  ) : (
                    /* Mini-calculator for direct entry */
                    survey.goals.includes("ess") ? (() => {
                      let miniResult: ReturnType<typeof calculateResidential> | null = null;
                      try {
                        miniResult = calculateResidential({
                          batteryKwh: miniKwh,
                          batteryKw: Math.max(3, Math.round(miniKwh / 2)),
                          installedCostEur: miniCost,
                          annualConsumptionKwh: annualKwhToNumber(survey.annualKwh) ?? 8000,
                          tariffType: "spot",
                          fixedTariffEur: 0.16,
                          solarKwp: 0,
                          vppParticipation: false,
                          location: "south",
                        } as ResidentialInputs);
                      } catch {}
                      return (
                        <div className="space-y-5">
                          <div className="bg-muted/30 border border-border rounded-xl p-5 space-y-5">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <Label className="text-sm font-medium">Battery capacity</Label>
                                <span className="text-primary font-bold">{miniKwh} kWh</span>
                              </div>
                              <input type="range" min={5} max={30} step={1} value={miniKwh}
                                onChange={e => setMiniKwh(Number(e.target.value))}
                                className="w-full accent-primary" />
                              <div className="flex justify-between text-xs text-muted-foreground"><span>5 kWh</span><span>30 kWh</span></div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-sm font-medium">Estimated installed cost (inc. VAT)</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                                <Input type="number" value={miniCost} onChange={e => setMiniCost(Number(e.target.value))}
                                  className="pl-7" min={3000} max={100000} />
                              </div>
                              <p className="text-xs text-muted-foreground">Supplier baseline for {miniKwh} kWh: ~{currency(Math.round(baselineInstalledCostInclVat(miniKwh) / 100) * 100)} installed incl. VAT. Complex sites can cost more.</p>
                            </div>
                          </div>
                          {miniResult && (
                            <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                              <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-primary">Expected annual benefit</p>
                              <p className="text-2xl font-bold text-primary">{currency(miniResult.benefits.combinedAnnual.expected)}<span className="text-sm ml-0.5 opacity-80">/yr</span></p>
                              <p className="text-xs mt-1 text-muted-foreground">Estimate range: {currency(miniResult.benefits.combinedAnnual.lower)}–{currency(miniResult.benefits.combinedAnnual.upper)}/yr</p>
                              <p className="text-xs mt-1 text-muted-foreground">Expected payback <strong>{miniResult.financials.paybackYears.expected} yrs</strong> · 10-yr net return <strong>{currency(miniResult.financials.tenYearNetReturnEur.expected)}</strong></p>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground text-center">
                            For VPP/FCR revenue, solar, and advanced inputs —{" "}
                            <a href="/calculators/residential" className="underline text-primary">try the full calculator</a>.
                          </p>
                        </div>
                      );
                    })() : (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        <p>You haven't selected battery storage as a goal.</p>
                        <p className="mt-1">Estimates are shown for ESS installations. Continue to add your contact details.</p>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* ── Step 2: Contact Details ── */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold mb-1">Your Contact Details</h2>
                    <p className="text-sm text-muted-foreground">Used to confirm your quote and contact you with any questions. You'll create a free account to submit and track your quotes at the final step.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Name or Company Name *">
                      <Input value={survey.nameOrCompany} onChange={e => set("nameOrCompany", e.target.value)} placeholder="e.g. Matti Meikäläinen or Kiinteistö Oy" />
                    </Field>
                    <Field label="Contact Name" hint="if different from above">
                      <Input value={survey.contactName} onChange={e => set("contactName", e.target.value)} placeholder="Contact person" />
                    </Field>
                    <Field label="Email Address *">
                      <Input type="email" value={survey.email} onChange={e => set("email", e.target.value)} placeholder="email@example.fi" />
                    </Field>
                    <Field label="Phone *">
                      <Input type="tel" value={survey.phone} onChange={e => set("phone", e.target.value)} placeholder="+358 40 123 4567" />
                    </Field>
                    <Field label="Postcode">
                      <Input value={survey.postcode} onChange={e => set("postcode", e.target.value)} placeholder="e.g. 00100" />
                    </Field>
                    <Field label="Municipality / Town *">
                      <Input value={survey.municipality} onChange={e => set("municipality", e.target.value)} placeholder="e.g. Helsinki" />
                    </Field>
                  </div>
                  <div className="bg-muted/30 border border-border rounded-lg px-4 py-3 text-xs text-muted-foreground">
                    <Info className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />
                    Your details are only shared with invited, verified installers to enable accurate quote preparation.
                  </div>
                </div>
              )}

              {/* ── Step 3: Battery Storage ── */}
              {currentStep === 3 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Battery Storage Capacity</h2>
                    <p className="text-sm text-muted-foreground">Select the approximate battery capacity you'd like. Installers will confirm sizing based on your usage and site survey.</p>
                    {snapPrefilled.includes("essCapacityKwh") && survey.essCapacityKwh && (
                      <PrefilledChip field="essCapacityKwh" prefilled={snapPrefilled} />
                    )}
                    <RadioGrid name="essKwh" value={survey.essCapacityKwh} onChange={v => set("essCapacityKwh", v)} options={ESS_CAPACITY} labels={tEssCapacity as string[]} cols={1} />
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Grid-Outage Backup</h2>
                    <p className="text-sm text-muted-foreground">Do you want the battery to keep essential loads running during a power cut?</p>
                    <RadioGrid name="backup" value={survey.backupWanted} onChange={v => set("backupWanted", v)} options={BACKUP_OPTIONS} labels={tBackupOptions as string[]} cols={1} />
                    {survey.backupWanted === "Yes — I want backup power" && (
                      <div className="space-y-4 mt-2 p-4 bg-muted/20 border border-border/50 rounded-xl">
                        <Field label="What do you want to back up?">
                          <RadioGrid name="backupScope" value={survey.backupScope} onChange={v => set("backupScope", v)}
                            options={["Essential circuits only (lighting, fridge, sockets)", "Whole home / building"]} cols={1} />
                        </Field>
                        <Field label="Key loads to power during an outage" hint="optional">
                          <Input value={survey.backupKeyLoads} onChange={e => set("backupKeyLoads", e.target.value)}
                            placeholder="e.g. fridge, lights, boiler, home office, medical equipment" />
                        </Field>
                      </div>
                    )}
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Preferred ESS Location</h2>
                    <p className="text-sm text-muted-foreground">Where in or around your property do you envisage the battery system being installed?</p>
                    <RadioGrid name="essLoc" value={survey.essLocation} onChange={v => set("essLocation", v)} options={ESS_LOCATIONS} labels={tEssLocations as string[]} cols={2} />
                  </section>
                </div>
              )}

              {/* ── Step 4: Solar PV ── */}
              {currentStep === 4 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Do you already have solar panels?</h2>
                    <RadioGrid name="existingSolar" value={survey.hasExistingSolar} onChange={v => set("hasExistingSolar", v)}
                      options={["Yes — I have an existing system", "No — I want new solar installed"]} cols={1} />
                  </section>

                  {survey.hasExistingSolar === "Yes — I have an existing system" && (
                    <section className="space-y-5 p-5 bg-muted/20 border border-border/50 rounded-xl">
                      <h3 className="font-semibold">Existing Solar System Details</h3>
                      <Field label="Panel capacity (kW)" hint="usually on your inverter or system documentation">
                        <RadioGrid name="existKw" value={survey.existingSolarKw} onChange={v => set("existingSolarKw", v)} options={SOLAR_KW as unknown as string[]} cols={4} />
                      </Field>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label="Number of panels" hint="if known">
                          <Input value={survey.existingPanelCount} onChange={e => set("existingPanelCount", e.target.value)} placeholder="e.g. 20 or Not sure" />
                        </Field>
                        <Field label="Inverter brand and model" hint="if known">
                          <Input value={survey.existingInverterModel} onChange={e => set("existingInverterModel", e.target.value)} placeholder="e.g. Fronius Symo 10.0-3-M" />
                        </Field>
                        <Field label="Year installed">
                          <Input value={survey.existingInstallYear} onChange={e => set("existingInstallYear", e.target.value)} placeholder="e.g. 2019 or Not sure" />
                        </Field>
                      </div>
                      <Field label="Existing inverter preference">
                        <RadioGrid name="inverterDec" value={survey.existingInverterDecision} onChange={v => set("existingInverterDecision", v)} options={INVERTER_DECISIONS} labels={tInverterDecs as string[]} cols={1} />
                      </Field>
                    </section>
                  )}

                  {survey.hasExistingSolar === "No — I want new solar installed" && (
                    <section className="space-y-5 p-5 bg-muted/20 border border-border/50 rounded-xl">
                      <h3 className="font-semibold">New Solar — Roof Details</h3>
                      <section className="space-y-4">
                        <h3 className="font-semibold">Preferred Solar Capacity</h3>
                        <p className="text-sm text-muted-foreground">What solar capacity are you looking for? Installers will confirm sizing based on your roof.</p>
                        <RadioGrid name="newSolarKw" value={survey.newSolarDesiredKw} onChange={v => set("newSolarDesiredKw", v)} options={SOLAR_KW as unknown as string[]} cols={4} />
                      </section>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Field label="Roof type">
                          <RadioGrid name="roofType" value={survey.roofType} onChange={v => set("roofType", v)} options={ROOF_TYPES} labels={tRoofTypes as string[]} cols={1} />
                        </Field>
                        <Field label="Number of storeys">
                          <RadioGrid name="storeys" value={survey.roofStoreys} onChange={v => set("roofStoreys", v)} options={ROOF_STOREYS} labels={tRoofStoreys as string[]} cols={1} />
                        </Field>
                        <Field label="Primary roof orientation">
                          <RadioGrid name="orient" value={survey.roofOrientation} onChange={v => set("roofOrientation", v)} options={ORIENTATIONS} labels={tOrientations as string[]} cols={1} />
                        </Field>
                        <Field label="Shading">
                          <RadioGrid name="shading" value={survey.roofShading} onChange={v => set("roofShading", v)} options={SHADING} labels={tShading as string[]} cols={1} />
                        </Field>
                      </div>
                      <Field label="Roof obstructions" hint="select all that apply">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                          {OBSTRUCTIONS.map((obs, i) => (
                            <label key={obs} className={`flex items-center gap-2 p-2.5 border rounded-lg cursor-pointer text-sm transition-colors
                              ${survey.roofObstructions.includes(obs) ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"}`}>
                              <input type="checkbox" checked={survey.roofObstructions.includes(obs)}
                                onChange={() => toggleObstruction(obs)} className="accent-primary" />
                              {tObstructions[i] ?? obs}
                            </label>
                          ))}
                        </div>
                      </Field>
                    </section>
                  )}
                </div>
              )}

              {/* ── Step 5: Cabling & Distances ── */}
              {currentStep === 5 && (
                <div className="space-y-8">
                  {survey.goals.includes("ess") && (
                    <section className="space-y-4">
                      <h2 className="text-lg font-semibold">ESS to Main Fuse Board Distance</h2>
                      <p className="text-sm text-muted-foreground">Approximate cable distance from where the battery will be installed to your main fuse board.</p>
                      <RadioGrid name="essDist" value={survey.essToBoardDistance} onChange={v => set("essToBoardDistance", v)} options={CABLE_DISTANCES} labels={tCableDistances as string[]} cols={3} />
                    </section>
                  )}
                  {survey.goals.includes("solar") && (
                    <section className="space-y-4">
                      <h2 className="text-lg font-semibold">ESS to Solar Fuse Board Distance</h2>
                      <p className="text-sm text-muted-foreground">If your solar system has a separate fuse board or AC isolator, approximate distance from the battery to that board.</p>
                      <RadioGrid name="solarDist" value={survey.essToSolarBoardDistance} onChange={v => set("essToSolarBoardDistance", v)} options={CABLE_DISTANCES} labels={tCableDistances as string[]} cols={3} />
                    </section>
                  )}
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Cable Route Complexity</h2>
                    <p className="text-sm text-muted-foreground">Describe the likely path cables will need to follow.</p>
                    <RadioGrid name="cableRoute" value={survey.cableRouteComplexity} onChange={v => set("cableRouteComplexity", v)} options={CABLE_ROUTES} labels={tCableRoutes as string[]} cols={1} />
                  </section>
                </div>
              )}

              {/* ── Step 6: EV, Revenue & Access ── */}
              {currentStep === 6 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">EV Charging</h2>
                    <RadioGrid name="ev" value={survey.evCharging} onChange={v => set("evCharging", v)} options={EV_OPTIONS} labels={tEvOptions as string[]} cols={1} />
                  </section>
                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold">Earn from Your Battery</h2>
                      <a href="/knowledge/vpp-demand-response" target="_blank" rel="noopener noreferrer"
                        title="Learn about VPP, demand response and Finnish grid services"
                        className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0">
                        <Info className="w-4 h-4" />
                      </a>
                    </div>
                    <p className="text-sm text-muted-foreground">Your battery can participate in Virtual Power Plant (VPP) programmes, selling stored energy to the grid during peak demand — earning you revenue.</p>
                    {snapPrefilled.includes("vppInterest") && survey.vppInterest && (
                      <PrefilledChip field="vppInterest" prefilled={snapPrefilled} />
                    )}
                    <RadioGrid name="vpp" value={survey.vppInterest} onChange={v => set("vppInterest", v)} options={VPP_OPTIONS} labels={tVppOptions as string[]} cols={1} />
                  </section>
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Access &amp; Constraints</h2>
                    <p className="text-sm text-muted-foreground">Note anything that might affect installation — parking restrictions, steep stairs, narrow access, building management rules, etc.</p>
                    <Textarea value={survey.accessNotes} onChange={e => set("accessNotes", e.target.value)}
                      placeholder="e.g. No parking on street — driveway available. Steep internal stairs to utility room. Building requires HOA notification."
                      className="min-h-28 resize-y" />
                  </section>
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Anything Else? <span className="text-sm font-normal text-muted-foreground">(optional)</span></h2>
                    <Textarea value={survey.additionalNotes} onChange={e => set("additionalNotes", e.target.value)}
                      placeholder="Any other details, preferences, questions, or context for the installers..."
                      className="min-h-24 resize-y" />
                  </section>
                </div>
              )}

              {/* ── Step 7: Documents & Photos ── */}
              {currentStep === 7 && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-lg font-semibold mb-1">Documents &amp; Photos</h2>
                    <p className="text-sm text-muted-foreground">
                      All files are stored securely and shared only with invited, verified installers. Uploading photos helps installers quote accurately without a site visit — but everything here is optional.
                    </p>
                  </div>

                  {/* Upload Later toggle */}
                  <div className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all select-none ${survey.billsUploadLater ? "border-primary bg-primary/5" : "border-border hover:bg-muted/20"}`}
                    onClick={() => setSurvey(s => ({ ...s, billsUploadLater: !s.billsUploadLater }))}>
                    <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5 border-2 transition-colors
                      ${survey.billsUploadLater ? "bg-primary border-primary" : "border-muted-foreground/30"}`}>
                      {survey.billsUploadLater && <CheckCircle2 className="w-3 h-3 text-primary-foreground" />}
                    </div>
                    <div>
                      <p className="font-medium text-sm">I'll upload documents later</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Skip this step now — you can send documents directly to your assigned installer after quotes are received.</p>
                    </div>
                  </div>

                  {!survey.billsUploadLater && (
                    <>
                      {/* Electricity bills */}
                      <section className="space-y-3">
                        <h3 className="text-base font-semibold">Electricity Bills <span className="text-sm font-normal text-muted-foreground">(optional — up to 12)</span></h3>
                        <p className="text-sm text-muted-foreground">Upload recent bills so installers can see your tariff, usage history and consumption profile.</p>
                        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg px-4 py-3 text-sm text-blue-800 dark:text-blue-200">
                          <span className="font-medium">💡 Tip:</span> Have multiple PDF bills?{" "}
                          <a href="https://www.ilovepdf.com/merge_pdf" target="_blank" rel="noopener noreferrer" className="underline font-medium hover:opacity-80">
                            Use iLovePDF → Merge PDF
                          </a>
                          {" "}to combine them into one file, or upload each individually below.
                        </div>
                        <div className="space-y-2">
                          {Array.from({ length: Math.min(12, visibleBills) }, (_, i) => {
                            const slotId = `bill_${i + 1}`;
                            const label = i === 0 ? "Electricity bill 1 (most recent)" : `Electricity bill ${i + 1}`;
                            return (
                              <UploadSlot key={slotId} slotId={slotId} label={label} hint="PDF, JPG or PNG"
                                attached={attachments.find(a => a.slotId === slotId)}
                                uploading={uploading[slotId]} error={uploadErrors[slotId]}
                                onFile={f => uploadFile(slotId, label, f)} />
                            );
                          })}
                        </div>
                        {visibleBills < 12 && (
                          <button onClick={() => setVisibleBills(v => Math.min(12, v + 1))}
                            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors mt-1">
                            <Plus className="w-4 h-4" />
                            Add another electricity bill
                          </button>
                        )}
                      </section>

                      {/* ESS location photos */}
                      {survey.goals.includes("ess") && (
                        <section className="space-y-3">
                          <h3 className="text-base font-semibold">ESS Location Photos <span className="text-sm font-normal text-muted-foreground">(optional — up to 6)</span></h3>
                          <p className="text-sm text-muted-foreground">Include different angles and any space or ventilation constraints.</p>
                          <div className="space-y-2">
                            {Array.from({ length: 6 }, (_, i) => {
                              const slotId = `ess_location_${i + 1}`;
                              const label = i === 0 ? "ESS location — main view" : `ESS location photo ${i + 1}`;
                              return (
                                <UploadSlot key={slotId} slotId={slotId} label={label} hint="JPG, PNG, HEIC or PDF"
                                  attached={attachments.find(a => a.slotId === slotId)}
                                  uploading={uploading[slotId]} error={uploadErrors[slotId]}
                                  onFile={f => uploadFile(slotId, label, f)} />
                              );
                            })}
                          </div>
                        </section>
                      )}

                      {/* Solar photos */}
                      {survey.goals.includes("solar") && survey.hasExistingSolar === "Yes — I have an existing system" && (
                        <section className="space-y-3">
                          <h3 className="text-base font-semibold">Solar System Photos <span className="text-sm font-normal text-muted-foreground">(optional but helpful)</span></h3>
                          <div className="space-y-2">
                            <UploadSlot slotId="solar_fuseboard" label="Solar fuse board / AC isolator"
                              attached={attachments.find(a => a.slotId === "solar_fuseboard")}
                              uploading={uploading["solar_fuseboard"]} error={uploadErrors["solar_fuseboard"]}
                              onFile={f => uploadFile("solar_fuseboard", "Solar fuse board", f)} />
                            <UploadSlot slotId="inverter_label" label="Inverter label / screen"
                              attached={attachments.find(a => a.slotId === "inverter_label")}
                              uploading={uploading["inverter_label"]} error={uploadErrors["inverter_label"]}
                              onFile={f => uploadFile("inverter_label", "Inverter label", f)} />
                            <UploadSlot slotId="solar_general" label="General system photo"
                              attached={attachments.find(a => a.slotId === "solar_general")}
                              uploading={uploading["solar_general"]} error={uploadErrors["solar_general"]}
                              onFile={f => uploadFile("solar_general", "Solar system photo", f)} />
                          </div>
                        </section>
                      )}

                      {survey.goals.includes("solar") && survey.hasExistingSolar === "No — I want new solar installed" && (
                        <section className="space-y-3">
                          <h3 className="text-base font-semibold">Roof / Property Photos <span className="text-sm font-normal text-muted-foreground">(optional but very helpful)</span></h3>
                          <div className="space-y-2">
                            <UploadSlot slotId="roof_photo" label="Roof / aerial view"
                              attached={attachments.find(a => a.slotId === "roof_photo")}
                              uploading={uploading["roof_photo"]} error={uploadErrors["roof_photo"]}
                              onFile={f => uploadFile("roof_photo", "Roof / aerial view", f)} />
                            <UploadSlot slotId="property_exterior" label="Property exterior"
                              attached={attachments.find(a => a.slotId === "property_exterior")}
                              uploading={uploading["property_exterior"]} error={uploadErrors["property_exterior"]}
                              onFile={f => uploadFile("property_exterior", "Property exterior", f)} />
                          </div>
                        </section>
                      )}

                      {/* Fuse board & meter */}
                      <section className="space-y-3">
                        <h3 className="text-base font-semibold">Fuse Board &amp; Meter <span className="text-sm font-normal text-muted-foreground">(optional — helps installers plan cabling)</span></h3>
                        <div className="space-y-2">
                          <UploadSlot slotId="fuseboard" label="Main fuse board / consumer unit (inside)"
                            attached={attachments.find(a => a.slotId === "fuseboard")}
                            uploading={uploading["fuseboard"]} error={uploadErrors["fuseboard"]}
                            onFile={f => uploadFile("fuseboard", "Main fuse board", f)} />
                          <UploadSlot slotId="meter" label="Electricity meter"
                            attached={attachments.find(a => a.slotId === "meter")}
                            uploading={uploading["meter"]} error={uploadErrors["meter"]}
                            onFile={f => uploadFile("meter", "Electricity meter", f)} />
                        </div>
                      </section>

                      {/* Extra photos */}
                      <section className="space-y-3">
                        <h3 className="text-base font-semibold">Additional Photos <span className="text-sm font-normal text-muted-foreground">(optional)</span></h3>
                        <div className="space-y-2">
                          <UploadSlot slotId="photo_extra_1" label="Additional photo 1"
                            attached={attachments.find(a => a.slotId === "photo_extra_1")}
                            uploading={uploading["photo_extra_1"]} error={uploadErrors["photo_extra_1"]}
                            onFile={f => uploadFile("photo_extra_1", "Additional photo 1", f)} />
                          <UploadSlot slotId="photo_extra_2" label="Additional photo 2"
                            attached={attachments.find(a => a.slotId === "photo_extra_2")}
                            uploading={uploading["photo_extra_2"]} error={uploadErrors["photo_extra_2"]}
                            onFile={f => uploadFile("photo_extra_2", "Additional photo 2", f)} />
                          <UploadSlot slotId="photo_extra_3" label="Additional photo 3"
                            attached={attachments.find(a => a.slotId === "photo_extra_3")}
                            uploading={uploading["photo_extra_3"]} error={uploadErrors["photo_extra_3"]}
                            onFile={f => uploadFile("photo_extra_3", "Additional photo 3", f)} />
                        </div>
                      </section>
                    </>
                  )}
                </div>
              )}

              {/* ── Step 8: Recommendation ── */}
              {currentStep === 8 && (() => {
                const recResult = buildRecommendationResult();
                const hasEstimate = !!(calculatorSnap || recResult);
                const kwh = essCapacityToKwh(survey.essCapacityKwh);
                return (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-lg font-semibold mb-1">Your Project at a Glance</h2>
                      <p className="text-sm text-muted-foreground">A summary of what you've told us. Installers will refine sizing after reviewing your full specification.</p>
                    </div>

                    {/* Indicative estimate disclaimer */}
                    <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
                      <p>
                        <strong>Indicative estimates only — not a quote.</strong> These figures are for planning purposes based on your inputs and published Finnish market data. Actual results will vary. Installers will provide formal pricing in their sealed installation quotes.
                      </p>
                    </div>

                    {/* Goals summary */}
                    <div className="border border-border rounded-xl overflow-hidden">
                      <div className="px-4 py-2.5 bg-muted/40 border-b border-border">
                        <p className="text-sm font-semibold">What you're installing</p>
                      </div>
                      <div className="p-4 space-y-2">
                        {survey.goals.includes("ess") && (
                          <div className="flex items-center gap-2.5 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                            <span>Energy Storage System (ESS)</span>
                            {survey.essCapacityKwh && <span className="text-muted-foreground">— {survey.essCapacityKwh.split(" (")[0]}</span>}
                          </div>
                        )}
                        {survey.goals.includes("solar") && (
                          <div className="flex items-center gap-2.5 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                            <span>Solar PV</span>
                            {(survey.existingSolarKw || survey.newSolarDesiredKw) && (
                              <span className="text-muted-foreground">— {survey.hasExistingSolar === "Yes — I have an existing system" ? `existing ${survey.existingSolarKw}` : `new ${survey.newSolarDesiredKw}`}</span>
                            )}
                          </div>
                        )}
                        {survey.goals.includes("ev") && (
                          <div className="flex items-center gap-2.5 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                            <span>EV Charging</span>
                          </div>
                        )}
                        {survey.municipality && (
                          <p className="text-xs text-muted-foreground mt-1">Location: {survey.municipality}{survey.postcode ? `, ${survey.postcode}` : ""}</p>
                        )}
                      </div>
                    </div>

                    {/* Indicative financials */}
                    {hasEstimate && (
                      <div className="border border-border rounded-xl overflow-hidden">
                        <div className="px-4 py-2.5 bg-muted/40 border-b border-border flex items-center justify-between">
                          <p className="text-sm font-semibold">Indicative financial estimate</p>
                          <span className="text-xs text-muted-foreground bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded">Estimate — not a quote</span>
                        </div>
                        <div className="p-4 space-y-3">
                          {calculatorSnap ? (
                            <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                              <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-primary">Expected annual benefit</p>
                              <p className="text-xl font-bold text-primary">~{currency(calculatorSnap.expectedAnnualBenefit)}<span className="text-xs ml-0.5 opacity-80">/yr</span></p>
                              <p className="text-xs mt-0.5 text-muted-foreground">Estimate range: {currency(calculatorSnap.annualBenefitLower)}–{currency(calculatorSnap.annualBenefitUpper)}/yr · Expected payback ~{calculatorSnap.expectedPaybackYears} yrs</p>
                            </div>
                          ) : recResult && (
                            <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                              <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-primary">Expected annual benefit</p>
                              <p className="text-xl font-bold text-primary">~{currency(recResult.benefits.combinedAnnual.expected)}<span className="text-xs ml-0.5 opacity-80">/yr</span></p>
                              <p className="text-xs mt-0.5 text-muted-foreground">Estimate range: {currency(recResult.benefits.combinedAnnual.lower)}–{currency(recResult.benefits.combinedAnnual.upper)}/yr · Expected payback ~{recResult.financials.paybackYears.expected} yrs</p>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground">
                            Based on {calculatorSnap ? "your calculator settings" : `a ${kwh} kWh battery, Fingrid 2024 spot data, and Finnish electricity market assumptions`}. Figures use the existing Procura ESS engine — <a href="/calculators/residential" target="_blank" className="underline">full methodology</a>.
                          </p>
                        </div>
                      </div>
                    )}

                    {!hasEstimate && survey.goals.includes("ess") && (
                      <div className="text-center py-6 text-muted-foreground text-sm bg-muted/20 rounded-xl border border-border">
                        <p>Indicative estimate not available — select a battery capacity in the Battery Storage step to see one.</p>
                      </div>
                    )}

                    {/* VPP note */}
                    {survey.vppInterest.startsWith("Yes") && (
                      <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl text-sm">
                        <p className="font-medium text-primary mb-1">VPP / FCR participation noted</p>
                        <p className="text-muted-foreground text-xs">Your interest in earning from your battery via the Finnish reserve market (FCR/VPP) will be shared with installers. They can advise on eligible aggregator programmes available to you.</p>
                      </div>
                    )}

                    <div className="bg-muted/30 border border-border rounded-xl p-4 text-sm text-muted-foreground">
                      <p className="font-medium text-foreground mb-1">What happens after you submit?</p>
                      <p>Our team reviews your specification, then invites verified local installers to prepare sealed, competitive installation quotes. You'll be notified by email when quotes are ready to view in your portal.</p>
                    </div>
                  </div>
                );
              })()}

              {/* ── Step 9: Review & Submit ── */}
              {currentStep === 9 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Review Your Project Specification</h2>
                  <p className="text-sm text-muted-foreground">
                    This summary will be shared with invited installers so they can prepare accurate, like-for-like quotes. Please review before submitting.
                  </p>

                  <SummarySection title="Contact & Property">
                    <SR label="Name / Company" value={survey.nameOrCompany} />
                    {survey.contactName && <SR label="Contact" value={survey.contactName} />}
                    <SR label="Email" value={survey.email} />
                    <SR label="Phone" value={survey.phone} />
                    <SR label="Location" value={[survey.postcode, survey.municipality].filter(Boolean).join(", ")} />
                    {survey.propertyType && <SR label="Property Type" value={survey.propertyType} />}
                    {survey.buildDecade && <SR label="Build Decade" value={survey.buildDecade} />}
                    {survey.phase && <SR label="Electrical Supply" value={survey.phase} />}
                    {survey.mainFuseA && <SR label="Main Fuse" value={survey.mainFuseA} />}
                    {survey.annualKwh && <SR label="Annual Use" value={survey.annualKwh} />}
                  </SummarySection>

                  <SummarySection title="Goals">
                    <SR label="Installing" value={survey.goals.map(g => ({ ess: "Energy Storage System (ESS)", solar: "Solar PV", ev: "EV Charging" }[g]!)).filter(Boolean).join(", ")} />
                  </SummarySection>

                  {survey.goals.includes("ess") && (
                    <SummarySection title="Battery Storage (ESS)">
                      {survey.essCapacityKwh && <SR label="Capacity" value={survey.essCapacityKwh} />}
                      {survey.backupWanted && <SR label="Grid Backup" value={survey.backupWanted} />}
                      {survey.backupWanted === "Yes — I want backup power" && survey.backupScope && <SR label="Backup Scope" value={survey.backupScope} />}
                      {survey.backupKeyLoads && <SR label="Key Loads" value={survey.backupKeyLoads} />}
                      {survey.essLocation && <SR label="Preferred Location" value={survey.essLocation} />}
                    </SummarySection>
                  )}

                  {survey.goals.includes("solar") && (
                    <SummarySection title="Solar PV">
                      {survey.hasExistingSolar === "Yes — I have an existing system" ? (
                        <>
                          <SR label="Existing Solar" value="Yes" />
                          {survey.existingSolarKw && <SR label="Capacity" value={survey.existingSolarKw} />}
                          {survey.existingPanelCount && <SR label="Panels" value={survey.existingPanelCount} />}
                          {survey.existingInverterModel && <SR label="Inverter" value={survey.existingInverterModel} />}
                          {survey.existingInstallYear && <SR label="Year Installed" value={survey.existingInstallYear} />}
                          {survey.existingInverterDecision && <SR label="Inverter Preference" value={survey.existingInverterDecision} />}
                        </>
                      ) : (
                        <>
                          <SR label="New Solar" value="Yes" />
                          {survey.newSolarDesiredKw && <SR label="Desired Capacity" value={survey.newSolarDesiredKw} />}
                          {survey.roofType && <SR label="Roof Type" value={survey.roofType} />}
                          {survey.roofStoreys && <SR label="Storeys" value={survey.roofStoreys} />}
                          {survey.roofOrientation && <SR label="Orientation" value={survey.roofOrientation} />}
                          {survey.roofShading && <SR label="Shading" value={survey.roofShading} />}
                          {survey.roofObstructions.length > 0 && <SR label="Obstructions" value={survey.roofObstructions.join(", ")} />}
                        </>
                      )}
                    </SummarySection>
                  )}

                  {(survey.goals.includes("ess") || survey.goals.includes("solar")) && (
                    <SummarySection title="Cabling & Distances">
                      {survey.essToBoardDistance && <SR label="ESS → Main Board" value={survey.essToBoardDistance} />}
                      {survey.essToSolarBoardDistance && <SR label="ESS → Solar Board" value={survey.essToSolarBoardDistance} />}
                      {survey.cableRouteComplexity && <SR label="Cable Route" value={survey.cableRouteComplexity} />}
                    </SummarySection>
                  )}

                  <SummarySection title="EV, Revenue & Access">
                    {survey.evCharging && <SR label="EV Charging" value={survey.evCharging} />}
                    {survey.vppInterest && <SR label="Grid Revenue" value={survey.vppInterest} />}
                    {survey.accessNotes && <SR label="Access Notes" value={survey.accessNotes} />}
                  </SummarySection>

                  {attachments.length > 0 && (
                    <SummarySection title={`Attached Files (${attachments.length})`}>
                      {attachments.map(a => (
                        <SR key={a.slotId} label={a.label} value={`${a.name} (${(a.size / 1024).toFixed(0)} KB)`} />
                      ))}
                    </SummarySection>
                  )}

                  {survey.billsUploadLater && attachments.length === 0 && (
                    <div className="p-3 bg-muted/30 border border-border rounded-lg text-xs text-muted-foreground">
                      No documents uploaded — you chose to upload later. You can send documents directly to your installer after receiving quotes.
                    </div>
                  )}

                  {calculatorSnap && (
                    <SummarySection title="From Your Calculator">
                      <SR label="Battery" value={`${calculatorSnap.batteryKwh} kWh / ${calculatorSnap.batteryKw} kW`} />
                      {calculatorSnap.solarKwp > 0 && <SR label="Solar" value={`${calculatorSnap.solarKwp} kWp`} />}
                      <SR label="VPP" value={calculatorSnap.vpp ? "Yes" : "No"} />
                      <SR label="Expected annual benefit" value={`~${currency(calculatorSnap.expectedAnnualBenefit)}/yr (indicative only)`} />
                    </SummarySection>
                  )}

                  {/* Auth gate */}
                  {!isAuthenticated && (
                    <div className="border border-border rounded-xl p-6 text-center bg-muted/30">
                      <p className="font-semibold mb-1">Sign in to submit your quote request</p>
                      <p className="text-sm text-muted-foreground mb-4">Your progress has been saved. Sign in to continue — we'll bring you right back.</p>
                      <Button onClick={() => { window.location.href = `/api/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`; }}>
                        Sign in to continue
                      </Button>
                    </div>
                  )}

                  {error && (
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">{error}</div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    By submitting you agree to Procura ESS sharing these details with invited, verified installers for the purpose of preparing quotes for this project.
                  </p>
                </div>
              )}

              {/* ── Navigation ── */}
              <div className="flex justify-between pt-4 border-t border-border">
                <Button variant="outline" onClick={() => setStepIndex(i => Math.max(0, i - 1))} disabled={stepIndex === 0}>
                  <ArrowLeft className="w-4 h-4 mr-2" />Previous
                </Button>
                {stepIndex > 0 && stepIndex < totalVisible - 1 && (
                  <Button variant={draftSaveFailed ? "destructive" : "outline"} size="sm" onClick={() => {
                    try {
                      localStorage.setItem(DRAFT_KEY, JSON.stringify({ survey, attachments, stepIndex }));
                      setDraftSaved(true);
                      setDraftSaveFailed(false);
                      setTimeout(() => setDraftSaved(false), 2000);
                    } catch {
                      setDraftSaveFailed(true);
                      setDraftSaved(false);
                      setTimeout(() => setDraftSaveFailed(false), 3000);
                    }
                  }}>
                    {draftSaveFailed ? "Save failed ✗" : draftSaved ? "Saved ✓" : "Save Draft"}
                  </Button>
                )}
                {stepIndex < totalVisible - 1 ? (
                  <Button onClick={() => setStepIndex(i => i + 1)} disabled={!canGoNext()}>
                    Next<ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={submitting || !isAuthenticated || !survey.nameOrCompany || !survey.email || !survey.phone || !survey.municipality}>
                    {submitting
                      ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting…</>
                      : "Submit Quote Request"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

// ─── Helper Components ─────────────────────────────────────────────────────────

function PrefilledChip({ field, prefilled }: { field: string; prefilled: string[] }) {
  if (!prefilled.includes(field)) return null;
  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-primary bg-primary/10 px-2.5 py-1 rounded-full mb-2">
      <Sparkles className="w-3 h-3" />
      From your calculator — you can edit this
    </div>
  );
}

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
  const colClass = { 1: "grid-cols-1", 2: "grid-cols-1 sm:grid-cols-2", 3: "grid-cols-2 sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[cols] ?? "grid-cols-1 sm:grid-cols-2";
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

function UploadSlot({ slotId, label, hint, attached, uploading, error, onFile }: {
  slotId: string; label: string; hint?: string;
  attached?: { name: string; size: number };
  uploading?: boolean; error?: string;
  onFile: (f: File) => void;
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
          <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.heic,.heif"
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
