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
  const tScopeOptions    = t("rfq.residential.form.step3.backup.scopeOptions", { returnObjects: true }) as string[];
  const tSolarOptions    = t("rfq.residential.form.step4.solarOptions",         { returnObjects: true }) as string[];
  const tGoals           = t("rfq.residential.form.step0.goals",                { returnObjects: true }) as Record<string, { title: string; desc: string }>;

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
            <Link href="/"><ArrowLeft className="w-4 h-4 mr-2" />{t("rfq.residential.form.header.backToHome")}</Link>
          </Button>

          <div className="bg-card border border-border shadow-sm rounded-xl overflow-hidden">
            {/* Header */}
            <div className="p-8 md:p-10 border-b border-border bg-muted/10">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-primary bg-primary/10 px-3 py-1 rounded-full mb-3">
                {t("rfq.residential.form.header.badge")}
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">{t("rfq.residential.form.header.h1")}</h1>
              <p className="text-muted-foreground leading-relaxed mb-5">
                {t("rfq.residential.form.header.description")}
              </p>

              {/* Progress bar (mobile-primary) */}
              <div className="space-y-2 mb-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground">{tSteps[activeIndices[stepIndex]] ?? ALL_STEPS[activeIndices[stepIndex]]}</span>
                  <span className="text-muted-foreground text-xs">{t("rfq.residential.form.header.stepOf", { current: stepIndex + 1, total: totalVisible })}</span>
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
                        <p className="font-medium text-primary">{t("rfq.residential.form.snap.bannerTitle")}</p>
                        <p className="text-muted-foreground text-xs mt-0.5">
                          {t("rfq.residential.form.snap.bannerSubtitle")}
                        </p>
                      </div>
                    </div>
                  )}

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step0.goalsH2")}</h2>
                    <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step0.goalsSubtitle")}</p>
                    <div className="space-y-3">
                      {[
                        { id: "ess",   title: tGoals["ess"]?.title   ?? "Energy Storage System (ESS)", desc: tGoals["ess"]?.desc   ?? "Store solar or cheap overnight electricity, reduce bills and protect against outages" },
                        { id: "solar", title: tGoals["solar"]?.title ?? "Solar PV panels",              desc: tGoals["solar"]?.desc ?? "Generate your own electricity from the sun" },
                        { id: "ev",    title: tGoals["ev"]?.title    ?? "EV charging point",            desc: tGoals["ev"]?.desc    ?? "Charge your electric vehicle at home" },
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
                        {t("rfq.residential.form.step0.selectPrompt")}
                      </p>
                    )}
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step0.propertyH2")} <span className="text-sm font-normal text-muted-foreground">({t("rfq.residential.form.step0.propertyHint")})</span></h2>
                    <Field label={t("rfq.residential.form.step0.fields.propertyType")}>
                      <RadioGrid name="propType" value={survey.propertyType} onChange={v => set("propertyType", v)} options={PROPERTY_TYPES} labels={tPropertyTypes as string[]} cols={2} />
                    </Field>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label={t("rfq.residential.form.step0.fields.buildDecade")}>
                        <RadioGrid name="buildDecade" value={survey.buildDecade} onChange={v => set("buildDecade", v)} options={BUILD_DECADES} labels={tBuildDecades as string[]} cols={1} />
                      </Field>
                      <Field label={t("rfq.residential.form.step0.fields.electricalSupply")}>
                        <RadioGrid name="phase" value={survey.phase} onChange={v => set("phase", v)} options={PHASE_OPTIONS} labels={tPhaseOptions as string[]} cols={1} />
                      </Field>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label={t("rfq.residential.form.step0.fields.mainFuse")} hint={t("rfq.residential.form.step0.fields.mainFuseHint")}>
                        <RadioGrid name="fuse" value={survey.mainFuseA} onChange={v => set("mainFuseA", v)} options={FUSE_OPTIONS} labels={tFuseOptions as string[]} cols={2} />
                      </Field>
                      <Field label={t("rfq.residential.form.step0.fields.annualConsumption")}>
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
                    <h2 className="text-lg font-semibold mb-1">{t("rfq.residential.form.step1.h2")}</h2>
                    <p className="text-sm text-muted-foreground">
                      {calculatorSnap
                        ? t("rfq.residential.form.step1.subtitleSnap")
                        : t("rfq.residential.form.step1.subtitleDirect")}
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
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded font-medium">{t("rfq.residential.form.snap.fromCalculator")}</span>
                      </div>
                      <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                        <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-primary">{t("rfq.residential.form.step1.expectedBenefit")}</p>
                        <p className="text-2xl font-bold text-primary">{currency(calculatorSnap.expectedAnnualBenefit)}<span className="text-sm ml-0.5 opacity-80">/yr</span></p>
                        <p className="text-xs mt-1 text-muted-foreground">{t("rfq.residential.form.step1.estimateRange")} {currency(calculatorSnap.annualBenefitLower)}–{currency(calculatorSnap.annualBenefitUpper)}/yr</p>
                        <p className="text-xs mt-1 text-muted-foreground">{t("rfq.residential.form.step1.expectedPayback")} <strong>{calculatorSnap.expectedPaybackYears} {t("rfq.residential.form.step1.yrs")}</strong> · {t("rfq.residential.form.step1.tenYearReturn")} <strong>{currency(calculatorSnap.tenYearNetReturn)}</strong></p>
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
                                <Label className="text-sm font-medium">{t("rfq.residential.form.step1.batteryCapacity")}</Label>
                                <span className="text-primary font-bold">{miniKwh} kWh</span>
                              </div>
                              <input type="range" min={5} max={30} step={1} value={miniKwh}
                                onChange={e => setMiniKwh(Number(e.target.value))}
                                className="w-full accent-primary" />
                              <div className="flex justify-between text-xs text-muted-foreground"><span>5 kWh</span><span>30 kWh</span></div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-sm font-medium">{t("rfq.residential.form.step1.installedCost")}</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
                                <Input type="number" value={miniCost} onChange={e => setMiniCost(Number(e.target.value))}
                                  className="pl-7" min={3000} max={100000} />
                              </div>
                              <p className="text-xs text-muted-foreground">{t("rfq.residential.form.step1.baselineCost", { kwh: miniKwh, cost: currency(Math.round(baselineInstalledCostInclVat(miniKwh) / 100) * 100) })}</p>
                            </div>
                          </div>
                          {miniResult && (
                            <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                              <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-primary">{t("rfq.residential.form.step1.expectedBenefit")}</p>
                              <p className="text-2xl font-bold text-primary">{currency(miniResult.benefits.combinedAnnual.expected)}<span className="text-sm ml-0.5 opacity-80">/yr</span></p>
                              <p className="text-xs mt-1 text-muted-foreground">{t("rfq.residential.form.step1.estimateRange")} {currency(miniResult.benefits.combinedAnnual.lower)}–{currency(miniResult.benefits.combinedAnnual.upper)}/yr</p>
                              <p className="text-xs mt-1 text-muted-foreground">{t("rfq.residential.form.step1.expectedPayback")} <strong>{miniResult.financials.paybackYears.expected} {t("rfq.residential.form.step1.yrs")}</strong> · {t("rfq.residential.form.step1.tenYearReturn")} <strong>{currency(miniResult.financials.tenYearNetReturnEur.expected)}</strong></p>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground text-center">
                            {t("rfq.residential.form.step1.fullCalcLink")}{" "}
                            <a href="/calculators/residential" className="underline text-primary">{t("rfq.residential.form.step1.fullCalcLinkText")}</a>.
                          </p>
                        </div>
                      );
                    })() : (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        <p>{t("rfq.residential.form.step1.noEss.line1")}</p>
                        <p className="mt-1">{t("rfq.residential.form.step1.noEss.line2")}</p>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* ── Step 2: Contact Details ── */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold mb-1">{t("rfq.residential.form.step2.h2")}</h2>
                    <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step2.subtitle")}</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label={t("rfq.residential.form.step2.fields.nameOrCompany")}>
                      <Input value={survey.nameOrCompany} onChange={e => set("nameOrCompany", e.target.value)} placeholder={t("rfq.residential.form.step2.placeholders.nameOrCompany")} />
                    </Field>
                    <Field label={t("rfq.residential.form.step2.fields.contactName")} hint={t("rfq.residential.form.step2.fields.contactNameHint")}>
                      <Input value={survey.contactName} onChange={e => set("contactName", e.target.value)} placeholder={t("rfq.residential.form.step2.placeholders.contactName")} />
                    </Field>
                    <Field label={t("rfq.residential.form.step2.fields.email")}>
                      <Input type="email" value={survey.email} onChange={e => set("email", e.target.value)} placeholder={t("rfq.residential.form.step2.placeholders.email")} />
                    </Field>
                    <Field label={t("rfq.residential.form.step2.fields.phone")}>
                      <Input type="tel" value={survey.phone} onChange={e => set("phone", e.target.value)} placeholder={t("rfq.residential.form.step2.placeholders.phone")} />
                    </Field>
                    <Field label={t("rfq.residential.form.step2.fields.postcode")}>
                      <Input value={survey.postcode} onChange={e => set("postcode", e.target.value)} placeholder={t("rfq.residential.form.step2.placeholders.postcode")} />
                    </Field>
                    <Field label={t("rfq.residential.form.step2.fields.municipality")}>
                      <Input value={survey.municipality} onChange={e => set("municipality", e.target.value)} placeholder={t("rfq.residential.form.step2.placeholders.municipality")} />
                    </Field>
                  </div>
                  <div className="bg-muted/30 border border-border rounded-lg px-4 py-3 text-xs text-muted-foreground">
                    <Info className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />
                    {t("rfq.residential.form.step2.privacyNote")}
                  </div>
                </div>
              )}

              {/* ── Step 3: Battery Storage ── */}
              {currentStep === 3 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step3.capacity.h2")}</h2>
                    <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step3.capacity.subtitle")}</p>
                    {snapPrefilled.includes("essCapacityKwh") && survey.essCapacityKwh && (
                      <PrefilledChip field="essCapacityKwh" prefilled={snapPrefilled} />
                    )}
                    <RadioGrid name="essKwh" value={survey.essCapacityKwh} onChange={v => set("essCapacityKwh", v)} options={ESS_CAPACITY} labels={tEssCapacity as string[]} cols={1} />
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step3.backup.h2")}</h2>
                    <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step3.backup.subtitle")}</p>
                    <RadioGrid name="backup" value={survey.backupWanted} onChange={v => set("backupWanted", v)} options={BACKUP_OPTIONS} labels={tBackupOptions as string[]} cols={1} />
                    {survey.backupWanted === "Yes — I want backup power" && (
                      <div className="space-y-4 mt-2 p-4 bg-muted/20 border border-border/50 rounded-xl">
                        <Field label={t("rfq.residential.form.step3.backup.scopeLabel")}>
                          <RadioGrid name="backupScope" value={survey.backupScope} onChange={v => set("backupScope", v)}
                            options={["Essential circuits only (lighting, fridge, sockets)", "Whole home / building"]}
                            labels={tScopeOptions} cols={1} />
                        </Field>
                        <Field label={t("rfq.residential.form.step3.backup.keyLoadsLabel")} hint={t("rfq.residential.form.step3.backup.keyLoadsHint")}>
                          <Input value={survey.backupKeyLoads} onChange={e => set("backupKeyLoads", e.target.value)}
                            placeholder={t("rfq.residential.form.step3.backup.keyLoadsPlaceholder")} />
                        </Field>
                      </div>
                    )}
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step3.location.h2")}</h2>
                    <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step3.location.subtitle")}</p>
                    <RadioGrid name="essLoc" value={survey.essLocation} onChange={v => set("essLocation", v)} options={ESS_LOCATIONS} labels={tEssLocations as string[]} cols={2} />
                  </section>
                </div>
              )}

              {/* ── Step 4: Solar PV ── */}
              {currentStep === 4 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step4.questionH2")}</h2>
                    <RadioGrid name="existingSolar" value={survey.hasExistingSolar} onChange={v => set("hasExistingSolar", v)}
                      options={["Yes — I have an existing system", "No — I want new solar installed"]}
                      labels={tSolarOptions} cols={1} />
                  </section>

                  {survey.hasExistingSolar === "Yes — I have an existing system" && (
                    <section className="space-y-5 p-5 bg-muted/20 border border-border/50 rounded-xl">
                      <h3 className="font-semibold">{t("rfq.residential.form.step4.existing.h3")}</h3>
                      <Field label={t("rfq.residential.form.step4.existing.capacityLabel")} hint={t("rfq.residential.form.step4.existing.capacityHint")}>
                        <RadioGrid name="existKw" value={survey.existingSolarKw} onChange={v => set("existingSolarKw", v)} options={SOLAR_KW as unknown as string[]} cols={4} />
                      </Field>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Field label={t("rfq.residential.form.step4.existing.panelCountLabel")} hint={t("rfq.residential.form.step4.existing.panelCountHint")}>
                          <Input value={survey.existingPanelCount} onChange={e => set("existingPanelCount", e.target.value)} placeholder={t("rfq.residential.form.step4.existing.placeholders.panelCount")} />
                        </Field>
                        <Field label={t("rfq.residential.form.step4.existing.inverterLabel")} hint={t("rfq.residential.form.step4.existing.inverterHint")}>
                          <Input value={survey.existingInverterModel} onChange={e => set("existingInverterModel", e.target.value)} placeholder={t("rfq.residential.form.step4.existing.placeholders.inverter")} />
                        </Field>
                        <Field label={t("rfq.residential.form.step4.existing.yearLabel")}>
                          <Input value={survey.existingInstallYear} onChange={e => set("existingInstallYear", e.target.value)} placeholder={t("rfq.residential.form.step4.existing.placeholders.year")} />
                        </Field>
                      </div>
                      <Field label={t("rfq.residential.form.step4.existing.preferenceLabel")}>
                        <RadioGrid name="inverterDec" value={survey.existingInverterDecision} onChange={v => set("existingInverterDecision", v)} options={INVERTER_DECISIONS} labels={tInverterDecs as string[]} cols={1} />
                      </Field>
                    </section>
                  )}

                  {survey.hasExistingSolar === "No — I want new solar installed" && (
                    <section className="space-y-5 p-5 bg-muted/20 border border-border/50 rounded-xl">
                      <h3 className="font-semibold">{t("rfq.residential.form.step4.new.h3")}</h3>
                      <section className="space-y-4">
                        <h3 className="font-semibold">{t("rfq.residential.form.step4.new.capacityH3")}</h3>
                        <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step4.new.capacitySubtitle")}</p>
                        <RadioGrid name="newSolarKw" value={survey.newSolarDesiredKw} onChange={v => set("newSolarDesiredKw", v)} options={SOLAR_KW as unknown as string[]} cols={4} />
                      </section>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Field label={t("rfq.residential.form.step4.new.roofTypeLabel")}>
                          <RadioGrid name="roofType" value={survey.roofType} onChange={v => set("roofType", v)} options={ROOF_TYPES} labels={tRoofTypes as string[]} cols={1} />
                        </Field>
                        <Field label={t("rfq.residential.form.step4.new.storeysLabel")}>
                          <RadioGrid name="storeys" value={survey.roofStoreys} onChange={v => set("roofStoreys", v)} options={ROOF_STOREYS} labels={tRoofStoreys as string[]} cols={1} />
                        </Field>
                        <Field label={t("rfq.residential.form.step4.new.orientationLabel")}>
                          <RadioGrid name="orient" value={survey.roofOrientation} onChange={v => set("roofOrientation", v)} options={ORIENTATIONS} labels={tOrientations as string[]} cols={1} />
                        </Field>
                        <Field label={t("rfq.residential.form.step4.new.shadingLabel")}>
                          <RadioGrid name="shading" value={survey.roofShading} onChange={v => set("roofShading", v)} options={SHADING} labels={tShading as string[]} cols={1} />
                        </Field>
                      </div>
                      <Field label={t("rfq.residential.form.step4.new.obstructionsLabel")} hint={t("rfq.residential.form.step4.new.obstructionsHint")}>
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
                      <h2 className="text-lg font-semibold">{t("rfq.residential.form.step5.essBoardH2")}</h2>
                      <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step5.essBoardSubtitle")}</p>
                      <RadioGrid name="essDist" value={survey.essToBoardDistance} onChange={v => set("essToBoardDistance", v)} options={CABLE_DISTANCES} labels={tCableDistances as string[]} cols={3} />
                    </section>
                  )}
                  {survey.goals.includes("solar") && (
                    <section className="space-y-4">
                      <h2 className="text-lg font-semibold">{t("rfq.residential.form.step5.solarBoardH2")}</h2>
                      <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step5.solarBoardSubtitle")}</p>
                      <RadioGrid name="solarDist" value={survey.essToSolarBoardDistance} onChange={v => set("essToSolarBoardDistance", v)} options={CABLE_DISTANCES} labels={tCableDistances as string[]} cols={3} />
                    </section>
                  )}
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step5.cableRouteH2")}</h2>
                    <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step5.cableRouteSubtitle")}</p>
                    <RadioGrid name="cableRoute" value={survey.cableRouteComplexity} onChange={v => set("cableRouteComplexity", v)} options={CABLE_ROUTES} labels={tCableRoutes as string[]} cols={1} />
                  </section>
                </div>
              )}

              {/* ── Step 6: EV, Revenue & Access ── */}
              {currentStep === 6 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step6.evH2")}</h2>
                    <RadioGrid name="ev" value={survey.evCharging} onChange={v => set("evCharging", v)} options={EV_OPTIONS} labels={tEvOptions as string[]} cols={1} />
                  </section>
                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold">{t("rfq.residential.form.step6.earnH2")}</h2>
                      <a href="/knowledge/vpp-demand-response" target="_blank" rel="noopener noreferrer"
                        title="Learn about VPP, demand response and Finnish grid services"
                        className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0">
                        <Info className="w-4 h-4" />
                      </a>
                    </div>
                    <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step6.earnSubtitle")}</p>
                    {snapPrefilled.includes("vppInterest") && survey.vppInterest && (
                      <PrefilledChip field="vppInterest" prefilled={snapPrefilled} />
                    )}
                    <RadioGrid name="vpp" value={survey.vppInterest} onChange={v => set("vppInterest", v)} options={VPP_OPTIONS} labels={tVppOptions as string[]} cols={1} />
                  </section>
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step6.accessH2")}</h2>
                    <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step6.accessSubtitle")}</p>
                    <Textarea value={survey.accessNotes} onChange={e => set("accessNotes", e.target.value)}
                      placeholder={t("rfq.residential.form.step6.accessPlaceholder")}
                      className="min-h-28 resize-y" />
                  </section>
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">{t("rfq.residential.form.step6.anythingElseH2")} <span className="text-sm font-normal text-muted-foreground">({t("rfq.residential.form.step6.anythingElseHint")})</span></h2>
                    <Textarea value={survey.additionalNotes} onChange={e => set("additionalNotes", e.target.value)}
                      placeholder={t("rfq.residential.form.step6.anythingElsePlaceholder")}
                      className="min-h-24 resize-y" />
                  </section>
                </div>
              )}

              {/* ── Step 7: Documents & Photos ── */}
              {currentStep === 7 && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-lg font-semibold mb-1">{t("rfq.residential.form.step7.h2")}</h2>
                    <p className="text-sm text-muted-foreground">
                      {t("rfq.residential.form.step7.subtitle")}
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
                      <p className="font-medium text-sm">{t("rfq.residential.form.step7.uploadLaterTitle")}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{t("rfq.residential.form.step7.uploadLaterSubtitle")}</p>
                    </div>
                  </div>

                  {!survey.billsUploadLater && (
                    <>
                      {/* Electricity bills */}
                      <section className="space-y-3">
                        <h3 className="text-base font-semibold">{t("rfq.residential.form.step7.bills.h3")} <span className="text-sm font-normal text-muted-foreground">({t("rfq.residential.form.step7.bills.hint")})</span></h3>
                        <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step7.bills.subtitle")}</p>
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
                            {t("rfq.residential.form.step7.bills.addAnother")}
                          </button>
                        )}
                      </section>

                      {/* ESS location photos */}
                      {survey.goals.includes("ess") && (
                        <section className="space-y-3">
                          <h3 className="text-base font-semibold">{t("rfq.residential.form.step7.essPhotos.h3")} <span className="text-sm font-normal text-muted-foreground">({t("rfq.residential.form.step7.essPhotos.hint")})</span></h3>
                          <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step7.essPhotos.subtitle")}</p>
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
                          <h3 className="text-base font-semibold">{t("rfq.residential.form.step7.solarPhotos.h3")} <span className="text-sm font-normal text-muted-foreground">({t("rfq.residential.form.step7.solarPhotos.hint")})</span></h3>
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
                          <h3 className="text-base font-semibold">{t("rfq.residential.form.step7.roofPhotos.h3")} <span className="text-sm font-normal text-muted-foreground">({t("rfq.residential.form.step7.roofPhotos.hint")})</span></h3>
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
                        <h3 className="text-base font-semibold">{t("rfq.residential.form.step7.fuseBoard.h3")} <span className="text-sm font-normal text-muted-foreground">({t("rfq.residential.form.step7.fuseBoard.hint")})</span></h3>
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
                        <h3 className="text-base font-semibold">{t("rfq.residential.form.step7.extraPhotos.h3")} <span className="text-sm font-normal text-muted-foreground">({t("rfq.residential.form.step7.extraPhotos.hint")})</span></h3>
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
                      <h2 className="text-lg font-semibold mb-1">{t("rfq.residential.form.step8.h2")}</h2>
                      <p className="text-sm text-muted-foreground">{t("rfq.residential.form.step8.subtitle")}</p>
                    </div>

                    {/* Indicative estimate disclaimer */}
                    <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
                      <p>
                        <strong>{t("rfq.residential.form.step8.disclaimerLabel")}</strong> {t("rfq.residential.form.step8.disclaimer")}
                      </p>
                    </div>

                    {/* Goals summary */}
                    <div className="border border-border rounded-xl overflow-hidden">
                      <div className="px-4 py-2.5 bg-muted/40 border-b border-border">
                        <p className="text-sm font-semibold">{t("rfq.residential.form.step8.installing.h3")}</p>
                      </div>
                      <div className="p-4 space-y-2">
                        {survey.goals.includes("ess") && (
                          <div className="flex items-center gap-2.5 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                            <span>{tGoals["ess"]?.title ?? "Energy Storage System (ESS)"}</span>
                            {survey.essCapacityKwh && <span className="text-muted-foreground">— {survey.essCapacityKwh.split(" (")[0]}</span>}
                          </div>
                        )}
                        {survey.goals.includes("solar") && (
                          <div className="flex items-center gap-2.5 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                            <span>{tGoals["solar"]?.title ?? "Solar PV"}</span>
                            {(survey.existingSolarKw || survey.newSolarDesiredKw) && (
                              <span className="text-muted-foreground">— {survey.hasExistingSolar === "Yes — I have an existing system" ? `existing ${survey.existingSolarKw}` : `new ${survey.newSolarDesiredKw}`}</span>
                            )}
                          </div>
                        )}
                        {survey.goals.includes("ev") && (
                          <div className="flex items-center gap-2.5 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                            <span>{tGoals["ev"]?.title ?? "EV Charging"}</span>
                          </div>
                        )}
                        {survey.municipality && (
                          <p className="text-xs text-muted-foreground mt-1">{t("rfq.residential.form.step8.installing.location")}: {survey.municipality}{survey.postcode ? `, ${survey.postcode}` : ""}</p>
                        )}
                      </div>
                    </div>

                    {/* Indicative financials */}
                    {hasEstimate && (
                      <div className="border border-border rounded-xl overflow-hidden">
                        <div className="px-4 py-2.5 bg-muted/40 border-b border-border flex items-center justify-between">
                          <p className="text-sm font-semibold">{t("rfq.residential.form.step8.financials.h3")}</p>
                          <span className="text-xs text-muted-foreground bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded">{t("rfq.residential.form.step8.financials.badge")}</span>
                        </div>
                        <div className="p-4 space-y-3">
                          {calculatorSnap ? (
                            <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                              <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-primary">{t("rfq.residential.form.step1.expectedBenefit")}</p>
                              <p className="text-xl font-bold text-primary">~{currency(calculatorSnap.expectedAnnualBenefit)}<span className="text-xs ml-0.5 opacity-80">/yr</span></p>
                              <p className="text-xs mt-0.5 text-muted-foreground">{t("rfq.residential.form.step1.estimateRange")} {currency(calculatorSnap.annualBenefitLower)}–{currency(calculatorSnap.annualBenefitUpper)}/yr · Expected payback ~{calculatorSnap.expectedPaybackYears} {t("rfq.residential.form.step1.yrs")}</p>
                            </div>
                          ) : recResult && (
                            <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                              <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-primary">{t("rfq.residential.form.step1.expectedBenefit")}</p>
                              <p className="text-xl font-bold text-primary">~{currency(recResult.benefits.combinedAnnual.expected)}<span className="text-xs ml-0.5 opacity-80">/yr</span></p>
                              <p className="text-xs mt-0.5 text-muted-foreground">{t("rfq.residential.form.step1.estimateRange")} {currency(recResult.benefits.combinedAnnual.lower)}–{currency(recResult.benefits.combinedAnnual.upper)}/yr · Expected payback ~{recResult.financials.paybackYears.expected} {t("rfq.residential.form.step1.yrs")}</p>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {t("rfq.residential.form.step8.basedOn")} — <a href="/calculators/residential" target="_blank" className="underline">{t("rfq.residential.form.step8.methodology")}</a>.
                          </p>
                        </div>
                      </div>
                    )}

                    {!hasEstimate && survey.goals.includes("ess") && (
                      <div className="text-center py-6 text-muted-foreground text-sm bg-muted/20 rounded-xl border border-border">
                        <p>{t("rfq.residential.form.step8.noEstimate")}</p>
                      </div>
                    )}

                    {/* VPP note */}
                    {survey.vppInterest.startsWith("Yes") && (
                      <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl text-sm">
                        <p className="font-medium text-primary mb-1">{t("rfq.residential.form.step8.vpp.title")}</p>
                        <p className="text-muted-foreground text-xs">{t("rfq.residential.form.step8.vpp.desc")}</p>
                      </div>
                    )}

                    <div className="bg-muted/30 border border-border rounded-xl p-4 text-sm text-muted-foreground">
                      <p className="font-medium text-foreground mb-1">{t("rfq.residential.form.step8.next.title")}</p>
                      <p>{t("rfq.residential.form.step8.next.desc")}</p>
                    </div>
                  </div>
                );
              })()}

              {/* ── Step 9: Review & Submit ── */}
              {currentStep === 9 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">{t("rfq.residential.form.step9.h2")}</h2>
                  <p className="text-sm text-muted-foreground">
                    {t("rfq.residential.form.step9.subtitle")}
                  </p>

                  <SummarySection title={t("rfq.residential.form.step9.sections.contact")}>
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

                  <SummarySection title={t("rfq.residential.form.step9.sections.goals")}>
                    <SR label={t("rfq.residential.form.step9.labels.installing")} value={survey.goals.map(g => ({ ess: tGoals["ess"]?.title ?? "Energy Storage System (ESS)", solar: tGoals["solar"]?.title ?? "Solar PV", ev: tGoals["ev"]?.title ?? "EV Charging" }[g]!)).filter(Boolean).join(", ")} />
                  </SummarySection>

                  {survey.goals.includes("ess") && (
                    <SummarySection title={t("rfq.residential.form.step9.sections.battery")}>
                      {survey.essCapacityKwh && <SR label="Capacity" value={survey.essCapacityKwh} />}
                      {survey.backupWanted && <SR label="Grid Backup" value={survey.backupWanted} />}
                      {survey.backupWanted === "Yes — I want backup power" && survey.backupScope && <SR label="Backup Scope" value={survey.backupScope} />}
                      {survey.backupKeyLoads && <SR label="Key Loads" value={survey.backupKeyLoads} />}
                      {survey.essLocation && <SR label="Preferred Location" value={survey.essLocation} />}
                    </SummarySection>
                  )}

                  {survey.goals.includes("solar") && (
                    <SummarySection title={t("rfq.residential.form.step9.sections.solar")}>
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
                    <SummarySection title={t("rfq.residential.form.step9.sections.cabling")}>
                      {survey.essToBoardDistance && <SR label="ESS → Main Board" value={survey.essToBoardDistance} />}
                      {survey.essToSolarBoardDistance && <SR label="ESS → Solar Board" value={survey.essToSolarBoardDistance} />}
                      {survey.cableRouteComplexity && <SR label="Cable Route" value={survey.cableRouteComplexity} />}
                    </SummarySection>
                  )}

                  <SummarySection title={t("rfq.residential.form.step9.sections.evRevenue")}>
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
                      {t("rfq.residential.form.step9.noDocuments")}
                    </div>
                  )}

                  {calculatorSnap && (
                    <SummarySection title={t("rfq.residential.form.step9.sections.calculator")}>
                      <SR label="Battery" value={`${calculatorSnap.batteryKwh} kWh / ${calculatorSnap.batteryKw} kW`} />
                      {calculatorSnap.solarKwp > 0 && <SR label="Solar" value={`${calculatorSnap.solarKwp} kWp`} />}
                      <SR label="VPP" value={calculatorSnap.vpp ? "Yes" : "No"} />
                      <SR label={t("rfq.residential.form.step1.expectedBenefit")} value={`~${currency(calculatorSnap.expectedAnnualBenefit)}/yr (indicative only)`} />
                    </SummarySection>
                  )}

                  {/* Auth gate */}
                  {!isAuthenticated && (
                    <div className="border border-border rounded-xl p-6 text-center bg-muted/30">
                      <p className="font-semibold mb-1">{t("rfq.residential.form.step9.auth.title")}</p>
                      <p className="text-sm text-muted-foreground mb-4">{t("rfq.residential.form.step9.auth.subtitle")}</p>
                      <Button onClick={() => { window.location.href = `/api/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`; }}>
                        {t("rfq.residential.form.step9.auth.cta")}
                      </Button>
                    </div>
                  )}

                  {error && (
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">{error}</div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {t("rfq.residential.form.step9.disclaimer")}
                  </p>
                </div>
              )}

              {/* ── Navigation ── */}
              <div className="flex justify-between pt-4 border-t border-border">
                <Button variant="outline" onClick={() => setStepIndex(i => Math.max(0, i - 1))} disabled={stepIndex === 0}>
                  <ArrowLeft className="w-4 h-4 mr-2" />{t("rfq.residential.form.nav.previous")}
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
                    {draftSaveFailed ? t("rfq.residential.form.nav.saveFailed") : draftSaved ? t("rfq.residential.form.nav.saved") : t("rfq.residential.form.nav.saveDraft")}
                  </Button>
                )}
                {stepIndex < totalVisible - 1 ? (
                  <Button onClick={() => setStepIndex(i => i + 1)} disabled={!canGoNext()}>
                    {t("rfq.residential.form.nav.next")}<ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={submitting || !isAuthenticated || !survey.nameOrCompany || !survey.email || !survey.phone || !survey.municipality}>
                    {submitting
                      ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{t("rfq.residential.form.nav.submitting")}</>
                      : t("rfq.residential.form.nav.submit")}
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
  const { t } = useTranslation();
  if (!prefilled.includes(field)) return null;
  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-primary bg-primary/10 px-2.5 py-1 rounded-full mb-2">
      <Sparkles className="w-3 h-3" />
      {t("rfq.residential.form.snap.prefillChip")}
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
  const { t } = useTranslation();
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
            {uploading ? <><Loader2 className="w-3 h-3 inline animate-spin mr-1" />{t("rfq.residential.form.upload.uploading")}</> : attached ? t("rfq.residential.form.upload.replace") : t("rfq.residential.form.upload.chooseFile")}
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
