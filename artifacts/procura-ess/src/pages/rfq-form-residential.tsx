import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useUser, SignIn, SignUp } from "@clerk/react";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, UploadCloud, FileCheck2, Info } from "lucide-react";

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
  // Step 0: Contact + Property
  nameOrCompany: string;
  contactName: string;
  email: string;
  phone: string;
  postcode: string;
  municipality: string;
  propertyType: string;
  buildDecade: string;
  phase: string;
  mainFuseA: string;
  annualKwh: string;

  // Step 1: Goals
  goals: string[];

  // Step 2: Battery Storage
  essCapacityKwh: string;
  backupWanted: string;
  backupScope: string;
  backupKeyLoads: string;
  essLocation: string;

  // Step 3: Solar PV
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

  // Step 4: Cabling
  essToBoardDistance: string;
  essToSolarBoardDistance: string;
  cableRouteComplexity: string;

  // Step 5: EV, Revenue, Access
  evCharging: string;
  vppInterest: string;
  accessNotes: string;

  // Final notes
  additionalNotes: string;
}

const INIT: Survey = {
  nameOrCompany: "", contactName: "", email: "", phone: "", postcode: "", municipality: "",
  propertyType: "", buildDecade: "", phase: "", mainFuseA: "", annualKwh: "",
  goals: [],
  essCapacityKwh: "", backupWanted: "", backupScope: "", backupKeyLoads: "", essLocation: "",
  hasExistingSolar: "",
  existingSolarKw: "", existingPanelCount: "", existingInverterModel: "", existingInstallYear: "", existingInverterDecision: "",
  newSolarDesiredKw: "",
  roofType: "", roofStoreys: "", roofOrientation: "", roofShading: "", roofObstructions: [],
  essToBoardDistance: "", essToSolarBoardDistance: "", cableRouteComplexity: "",
  evCharging: "", vppInterest: "", accessNotes: "",
  additionalNotes: "",
};

// Steps that are always visible. Steps 2, 3, 4 are conditionally included.
const ALL_STEPS = [
  "Contact & Property",   // 0
  "Your Goals",           // 1
  "Battery Storage",      // 2 — if goals includes ess
  "Solar PV",             // 3 — if goals includes solar
  "Cabling & Distances",  // 4 — if ess or solar
  "EV & Revenue",         // 5
  "Attach Photos",        // 6
  "Review & Submit",      // 7
];

function getActiveIndices(goals: string[]): number[] {
  const hasESS = goals.includes("ess");
  const hasSolar = goals.includes("solar");
  const indices = [0, 1];
  if (hasESS) indices.push(2);
  if (hasSolar) indices.push(3);
  if (hasESS || hasSolar) indices.push(4);
  indices.push(5, 6, 7);
  return indices;
}

// ─── HEIC/HEIF helper ─────────────────────────────────────────────────────────

function resolveContentType(file: File): string {
  const n = file.name.toLowerCase();
  if (n.endsWith('.heic') || n.endsWith('.heif')) return 'image/heic';
  return file.type || 'application/octet-stream';
}

// ─── Component ────────────────────────────────────────────────────────────────

const DRAFT_KEY = 'procura_draft_residential';
const BASE = import.meta.env.BASE_URL.replace(/\/$/g, '');

export default function ResidentialRfqForm() {
  const [, setLocation] = useLocation();
  const [stepIndex, setStepIndex] = useState(0); // index into activeIndices
  const [survey, setSurvey] = useState<Survey>(INIT);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);

  const { isLoaded: clerkLoaded, isSignedIn } = useUser();
  const [showSignUp, setShowSignUp] = useState(false);

  const activeIndices = getActiveIndices(survey.goals);
  const currentStep = activeIndices[stepIndex]; // 0-7 logical step number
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

  // ─── LocalStorage draft save ───────────────────────────────────────────────

  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ survey, attachments, stepIndex })); } catch {}
  }, [survey, attachments, stepIndex]);

  // ─── LocalStorage draft restore on mount ──────────────────────────────────

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.survey?.nameOrCompany || (saved.survey?.goals?.length > 0)) {
        setSurvey(prev => ({ ...prev, ...saved.survey }));
        if (Array.isArray(saved.attachments) && saved.attachments.length > 0) setAttachments(saved.attachments);
        if (typeof saved.stepIndex === 'number' && saved.stepIndex > 0) setStepIndex(saved.stepIndex);
      }
    } catch {}
  }, []);

  // ─── Server autosave (signed-in users, debounced 2.5s) ───────────────────

  useEffect(() => {
    if (!isSignedIn || stepIndex === 0) return;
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
  }, [survey, attachments, stepIndex, isSignedIn]);

  // ─── Load server draft when signed in ────────────────────────────────────

  useEffect(() => {
    if (!isSignedIn) return;
    fetch(`${BASE}/api/customer-portal/draft/residential`, { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data?.draftData) return;
        const { survey: s, attachments: a, stepIndex: si } = data.draftData;
        if (s?.nameOrCompany || s?.goals?.length > 0) {
          setSurvey(prev => ({ ...prev, ...s }));
          if (Array.isArray(a) && a.length > 0) setAttachments(a);
          if (typeof si === 'number' && si > 0) setStepIndex(si);
        }
      })
      .catch(() => {});
  }, [isSignedIn]);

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
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Submission failed");
      }
      const data = await res.json();
      localStorage.removeItem(DRAFT_KEY);
      if (isSignedIn) {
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
    if (currentStep === 0) return !!(survey.nameOrCompany && survey.email && survey.phone && survey.municipality);
    if (currentStep === 1) return survey.goals.length > 0;
    if (currentStep === 2) return !!survey.essCapacityKwh;
    if (currentStep === 3) return !!survey.hasExistingSolar;
    return true;
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <PublicLayout>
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
              {/* Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground">{ALL_STEPS[activeIndices[stepIndex]]}</span>
                  <span className="text-muted-foreground text-xs">Step {stepIndex + 1} of {totalVisible}</span>
                </div>
                <Progress value={Math.round(((stepIndex + 1) / totalVisible) * 100)} className="h-2" />
              </div>
            </div>

            <div className="p-8 md:p-10 space-y-6">

              {/* ── Step 0: Contact & Property ── */}
              {currentStep === 0 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Your Details</h2>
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
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Property Details</h2>
                    <Field label="Property Type">
                      <RadioGrid name="propType" value={survey.propertyType} onChange={v => set("propertyType", v)} options={PROPERTY_TYPES} cols={2} />
                    </Field>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label="Build Decade">
                        <RadioGrid name="buildDecade" value={survey.buildDecade} onChange={v => set("buildDecade", v)} options={BUILD_DECADES} cols={1} />
                      </Field>
                      <Field label="Electrical Supply">
                        <RadioGrid name="phase" value={survey.phase} onChange={v => set("phase", v)} options={PHASE_OPTIONS} cols={1} />
                      </Field>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Field label="Main Fuse Size" hint="usually labelled on your fuse board">
                        <RadioGrid name="fuse" value={survey.mainFuseA} onChange={v => set("mainFuseA", v)} options={FUSE_OPTIONS} cols={2} />
                      </Field>
                      <Field label="Annual Electricity Consumption">
                        <RadioGrid name="annualKwh" value={survey.annualKwh} onChange={v => set("annualKwh", v)} options={ANNUAL_KWH} cols={1} />
                      </Field>
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h2 className="text-lg font-semibold">Electricity Bills <span className="text-sm font-normal text-muted-foreground">(optional — up to 12)</span></h2>
                    <p className="text-sm text-muted-foreground">Upload recent bills so installers can see your tariff, usage history and consumption profile. Upload each month individually, or combine them first.</p>
                    <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg px-4 py-3 text-sm text-blue-800 dark:text-blue-200">
                      <span className="font-medium">💡 Tip:</span> Have multiple PDF bills?{" "}
                      <a href="https://www.ilovepdf.com/merge_pdf" target="_blank" rel="noopener noreferrer" className="underline font-medium hover:opacity-80">
                        Use iLovePDF → Merge PDF
                      </a>
                      {" "}to combine them into one file. Or simply upload each bill individually below (up to 12 files).
                    </div>
                    <div className="space-y-2">
                      {Array.from({ length: 12 }, (_, i) => {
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
                  </section>
                </div>
              )}

              {/* ── Step 1: Goals ── */}
              {currentStep === 1 && (
                <div className="space-y-6">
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
                </div>
              )}

              {/* ── Step 2: Battery Storage ── */}
              {currentStep === 2 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Battery Storage Capacity</h2>
                    <p className="text-sm text-muted-foreground">Select the approximate battery capacity you'd like. Installers will confirm sizing based on your usage.</p>
                    <RadioGrid name="essKwh" value={survey.essCapacityKwh} onChange={v => set("essCapacityKwh", v)} options={ESS_CAPACITY} cols={1} />
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Grid-Outage Backup</h2>
                    <p className="text-sm text-muted-foreground">Do you want the battery to keep essential loads running during a power cut?</p>
                    <RadioGrid name="backup" value={survey.backupWanted} onChange={v => set("backupWanted", v)} options={BACKUP_OPTIONS} cols={1} />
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
                    <RadioGrid name="essLoc" value={survey.essLocation} onChange={v => set("essLocation", v)} options={ESS_LOCATIONS} cols={2} />
                  </section>

                  <div className="space-y-2">
                    <p className="text-sm font-medium">Photos of proposed ESS location <span className="text-muted-foreground font-normal">(optional — up to 6)</span></p>
                    <p className="text-xs text-muted-foreground">Include different angles and any space or ventilation constraints. JPG, PNG, HEIC or PDF. Max 20 MB per file.</p>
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
                </div>
              )}

              {/* ── Step 3: Solar PV ── */}
              {currentStep === 3 && (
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
                        <RadioGrid name="inverterDec" value={survey.existingInverterDecision} onChange={v => set("existingInverterDecision", v)} options={INVERTER_DECISIONS} cols={1} />
                      </Field>
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Solar system photos <span className="text-muted-foreground font-normal">(optional but helpful)</span></p>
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
                      </div>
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
                          <RadioGrid name="roofType" value={survey.roofType} onChange={v => set("roofType", v)} options={ROOF_TYPES} cols={1} />
                        </Field>
                        <Field label="Number of storeys">
                          <RadioGrid name="storeys" value={survey.roofStoreys} onChange={v => set("roofStoreys", v)} options={ROOF_STOREYS} cols={1} />
                        </Field>
                        <Field label="Primary roof orientation">
                          <RadioGrid name="orient" value={survey.roofOrientation} onChange={v => set("roofOrientation", v)} options={ORIENTATIONS} cols={1} />
                        </Field>
                        <Field label="Shading">
                          <RadioGrid name="shading" value={survey.roofShading} onChange={v => set("roofShading", v)} options={SHADING} cols={1} />
                        </Field>
                      </div>
                      <Field label="Roof obstructions" hint="select all that apply">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                          {OBSTRUCTIONS.map(obs => (
                            <label key={obs} className={`flex items-center gap-2 p-2.5 border rounded-lg cursor-pointer text-sm transition-colors
                              ${survey.roofObstructions.includes(obs) ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"}`}>
                              <input type="checkbox" checked={survey.roofObstructions.includes(obs)}
                                onChange={() => toggleObstruction(obs)} className="accent-primary" />
                              {obs}
                            </label>
                          ))}
                        </div>
                      </Field>
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Roof / property photos <span className="text-muted-foreground font-normal">(optional but very helpful)</span></p>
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
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* ── Step 4: Cabling & Distances ── */}
              {currentStep === 4 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Fuse Board Photos</h2>
                    <p className="text-sm text-muted-foreground">Photos of your fuse board and meter let installers check capacity and plan cabling without a site visit.</p>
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

                  {survey.goals.includes("ess") && (
                    <section className="space-y-4">
                      <h2 className="text-lg font-semibold">ESS to Main Fuse Board Distance</h2>
                      <p className="text-sm text-muted-foreground">Approximate cable distance from where the battery will be installed to your main fuse board.</p>
                      <RadioGrid name="essDist" value={survey.essToBoardDistance} onChange={v => set("essToBoardDistance", v)} options={CABLE_DISTANCES} cols={3} />
                    </section>
                  )}

                  {survey.goals.includes("solar") && (
                    <section className="space-y-4">
                      <h2 className="text-lg font-semibold">ESS to Solar Fuse Board Distance</h2>
                      <p className="text-sm text-muted-foreground">If your solar system has a separate fuse board or AC isolator, approximate distance from the battery to that board.</p>
                      <RadioGrid name="solarDist" value={survey.essToSolarBoardDistance} onChange={v => set("essToSolarBoardDistance", v)} options={CABLE_DISTANCES} cols={3} />
                    </section>
                  )}

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Cable Route Complexity</h2>
                    <p className="text-sm text-muted-foreground">Describe the likely path cables will need to follow.</p>
                    <RadioGrid name="cableRoute" value={survey.cableRouteComplexity} onChange={v => set("cableRouteComplexity", v)} options={CABLE_ROUTES} cols={1} />
                  </section>
                </div>
              )}

              {/* ── Step 5: EV, Revenue & Access ── */}
              {currentStep === 5 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">EV Charging</h2>
                    <RadioGrid name="ev" value={survey.evCharging} onChange={v => set("evCharging", v)} options={EV_OPTIONS} cols={1} />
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
                    <RadioGrid name="vpp" value={survey.vppInterest} onChange={v => set("vppInterest", v)} options={VPP_OPTIONS} cols={1} />
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold">Access & Constraints</h2>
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

              {/* ── Step 6: Photos ── */}
              {currentStep === 6 && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold">Additional Photos</h2>
                  <p className="text-sm text-muted-foreground">
                    Upload any further photos that will help installers. All images are stored securely and shared only with invited, vetted installers.
                    Accepted formats: JPG, PNG, HEIC, PDF. Max recommended size: 10 MB per file.
                  </p>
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
                </div>
              )}

              {/* ── Step 7: Review & Submit ── */}
              {currentStep === 7 && (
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

                  {/* Auth gate */}
                  {!isSignedIn && (
                    <div className="border border-border rounded-xl overflow-hidden">
                      <div className="px-4 py-3 bg-muted/40 border-b border-border">
                        <p className="text-sm font-semibold">Sign in or create an account to submit</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Your entered data is preserved. Create a free account to submit and track your quote.</p>
                      </div>
                      <div className="p-4">
                        <div className="flex gap-2 mb-4">
                          <button onClick={() => setShowSignUp(false)} className={`text-sm px-3 py-1.5 rounded border transition-colors ${!showSignUp ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted/30"}`}>Sign In</button>
                          <button onClick={() => setShowSignUp(true)} className={`text-sm px-3 py-1.5 rounded border transition-colors ${showSignUp ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted/30"}`}>Create Account</button>
                        </div>
                        {showSignUp ? <SignUp routing="hash" /> : <SignIn routing="hash" />}
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">{error}</div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    By submitting you agree to Procura ESS sharing these details with invited, vetted installers for the purpose of preparing quotes for this project.
                  </p>
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-between pt-4 border-t border-border">
                <Button variant="outline" onClick={() => setStepIndex(i => Math.max(0, i - 1))} disabled={stepIndex === 0}>
                  <ArrowLeft className="w-4 h-4 mr-2" />Previous
                </Button>
                {stepIndex > 0 && stepIndex < totalVisible - 1 && (
                  <Button variant="outline" size="sm" onClick={() => {
                    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ survey, attachments, stepIndex })); } catch {}
                    setDraftSaved(true);
                    setTimeout(() => setDraftSaved(false), 2000);
                  }}>
                    {draftSaved ? "Saved ✓" : "Save Draft"}
                  </Button>
                )}
                {stepIndex < totalVisible - 1 ? (
                  <Button onClick={() => setStepIndex(i => i + 1)} disabled={!canGoNext()}>
                    Next<ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={submitting || !isSignedIn || !survey.nameOrCompany || !survey.email || !survey.phone || !survey.municipality}>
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

function RadioGrid({ name, value, onChange, options, cols = 2 }: {
  name: string; value: string; onChange: (v: string) => void; options: string[]; cols?: number;
}) {
  const colClass = { 1: "grid-cols-1", 2: "grid-cols-1 sm:grid-cols-2", 3: "grid-cols-2 sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[cols] ?? "grid-cols-1 sm:grid-cols-2";
  return (
    <div className={`grid ${colClass} gap-2 pt-1`}>
      {options.map(opt => (
        <label key={opt} className={`flex items-center gap-2.5 p-2.5 border rounded-lg cursor-pointer transition-colors text-sm select-none
          ${value === opt ? "border-primary bg-primary/5 text-foreground font-medium" : "border-border hover:bg-muted/30 text-foreground"}`}>
          <input type="radio" name={name} value={opt} checked={value === opt}
            onChange={() => onChange(opt)} className="accent-primary flex-shrink-0" />
          <span>{opt}</span>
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
