import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, Home, Factory, HardHat,
  ShieldCheck, Lock, Scale, ClipboardList, Wrench, Star,
  Calculator, ChevronRight,
} from "lucide-react";
import heroBg from "@assets/generated_images/hero-bg.jpg";

export default function HomePage() {
  return (
    <PublicLayout>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-foreground text-background">
        <div className="absolute inset-0 z-0">
          <img src={heroBg} alt="Battery storage installation"
            className="w-full h-full object-cover opacity-30 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground via-foreground/80 to-transparent" />
        </div>
        <div className="relative z-10 container mx-auto max-w-6xl px-4 md:px-8 pt-32 pb-40 md:pt-48 md:pb-56">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-primary/20 border border-primary/30 rounded-full px-4 py-1.5 text-sm font-medium text-primary mb-8">
              <Star className="w-3.5 h-3.5" />
              Finland's independent BESS procurement platform
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 leading-[1.1]">
              Independent Feasibility Screening and Competitive Procurement for Finnish Battery Storage
            </h1>
            <p className="text-lg md:text-xl text-muted/80 mb-10 max-w-2xl leading-relaxed">
              Screen the economics of a BESS project with our public feasibility engine — then procure
              competitively through confidential sealed tenders from individually verified Finnish installers.
              Available to commercial, industrial, and residential customers.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg"
                className="h-12 px-8 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground">
                <Link href="/calculators/industrial">
                  Run a Feasibility Screen <Calculator className="ml-2 w-5 h-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline"
                className="h-12 px-8 text-base font-semibold border-border/20 text-foreground hover:bg-background/10 bg-background/5">
                <Link href="/quote-request?type=commercial">
                  Request a BESS Proposal <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Three Journeys ── */}
      <section id="journeys" className="py-24 bg-background">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4 text-foreground">Who We Work With</h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              From industrial-scale BESS projects to residential installations — find the path that fits your situation.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* C&I — Primary */}
            <JourneyCard
              icon={Factory} badge="Commercial & Industrial" primary
              title="Independent BESS procurement"
              description="Screen the investment case using our Fingrid-referenced feasibility engine, then run a competitive sealed tender. Verified installers submit confidential proposals against your specification — no bidder sees another's price."
              cta="Run C&I Feasibility Screen" href="/calculators/industrial"
              accentClass="bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/50"
              iconClass="bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400" />
            {/* Residential — Secondary */}
            <JourneyCard
              icon={Home} badge="Homeowners & Businesses"
              title="Get installation quotes"
              description="Tell us about your property and energy goals. We match you with individually verified local installers and manage a competitive quoting process on your behalf — no obligation, no upfront cost."
              cta="Request Installation Quotes" href="/quote-request"
              accentClass="bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/50"
              iconClass="bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400" />
            {/* Installers */}
            <JourneyCard
              icon={HardHat} badge="Installation Companies"
              title="Join our installer network"
              description="Apply to our individually verified installer network. Approved companies receive invitation-only project opportunities and submit sealed tenders through our secure portal — we handle customer sourcing and qualification."
              cta="Register as an Installer" href="/installer/register"
              accentClass="bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/50"
              iconClass="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400" />
          </div>
        </div>
      </section>

      {/* ── C&I Feasibility Tool Callout ── */}
      <section className="py-20 bg-muted/30 border-y border-border">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-3 py-1 text-xs font-semibold text-primary mb-5 uppercase tracking-wider">
                Public feasibility tool — no account required
              </div>
              <h2 className="text-3xl font-bold tracking-tight mb-4 text-foreground">
                C&amp;I Feasibility Screening Engine
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-5">
                Before committing to procurement, screen the investment case independently. The engine uses
                Fingrid open-data market prices for FCR-D and FCR-N reserve services, published network tariff
                structures, and six pre-configured site archetypes — covering supermarkets, warehouses,
                manufacturing, data centres, EV hubs, and apartments.
              </p>
              <ul className="space-y-2.5 mb-7">
                {[
                  "NPV, IRR, and simple payback across Conservative / Base / Upside scenarios",
                  "Fingrid reserve-service revenue stack with honesty constraints on shared power budgets",
                  "Upload 12 months of metered interval data for investment-grade accuracy",
                  "All outputs clearly labelled as indicative screening estimates — not bankable figures",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <ChevronRight className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" className="font-semibold">
                <Link href="/calculators/industrial">
                  Open C&amp;I Feasibility Engine <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Site archetypes", value: "6", note: "Supermarket, warehouse, manufacturing, data centre, EV hub, apartment" },
                { label: "Revenue streams modelled", value: "7+", note: "Arbitrage, peak shaving, FCR-D Up/Down, FCR-N, mFRR, VPP, demand charge" },
                { label: "Scenario outputs", value: "3", note: "Conservative, Base, Upside — all from a single model run" },
                { label: "Market data source", value: "Fingrid", note: "CC-BY 4.0 open data — provenance period shown on every result" },
              ].map((stat) => (
                <div key={stat.label} className="bg-card border border-border rounded-xl p-5">
                  <p className="text-3xl font-black text-primary mb-1">{stat.value}</p>
                  <p className="font-semibold text-sm text-foreground mb-1">{stat.label}</p>
                  <p className="text-xs text-muted-foreground leading-snug">{stat.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="process" className="py-24 bg-background">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4 text-foreground">How the Procurement Process Works</h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              From your first feasibility screen to a completed, certified installation.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <ProcessStep icon={Calculator} number="01" title="Screen the Economics"
              description="Use our public feasibility engine to model your site before committing to anything. For residential projects, complete a short quote request form. No account required at this stage." />
            <ProcessStep icon={ClipboardList} number="02" title="Submit Your Specification"
              description="Describe your project in detail — site, objectives, timeline, and any relevant interval or tariff data. Our team reviews and packages the brief for installers." />
            <ProcessStep icon={ShieldCheck} number="03" title="Verified Installers Tender"
              description="Individually verified installers are selected and invited to quote. Each submits a sealed, confidential proposal — no installer sees another's pricing or identity during the tender." />
            <ProcessStep icon={Wrench} number="04" title="Compare, Choose & Install"
              description="Review comparable proposals and select your preferred installer. We coordinate right through to your completed, certified installation." />
          </div>
        </div>
      </section>

      {/* ── Standards ── */}
      <section className="py-20 bg-muted/30 border-y border-border">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <h2 className="text-2xl font-bold tracking-tight mb-3 text-foreground">Our Standards</h2>
            <p className="text-muted-foreground leading-relaxed">
              We hold ourselves and every installer in the network to standards we can actually verify.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <TrustPillar icon={ShieldCheck} title="Individual credential verification"
              description="Each installer application is reviewed individually for a valid Finnish electrical contractor licence, Tukes registration, demonstrated ESS installation experience, and adequate professional indemnity insurance. We do not auto-approve applications." />
            <TrustPillar icon={Scale} title="Independent of all manufacturers"
              description="Procura ESS is not affiliated with, owned by, or financially incentivised by any battery manufacturer, equipment supplier, or installation company. Our feasibility tooling uses publicly available Fingrid market data under CC-BY 4.0." />
            <TrustPillar icon={Lock} title="Sealed competitive procurement"
              description="Invited installers submit proposals independently. No installer sees any other installer's bid, price, or identity during the tender process. Pricing confidentiality is enforced by the platform, not by honour." />
          </div>
        </div>
      </section>

      {/* ── Installer CTA ── */}
      <section id="network" className="py-32 bg-foreground text-background">
        <div className="container mx-auto max-w-4xl px-4 text-center">
          <HardHat className="w-16 h-16 mx-auto mb-8 text-primary" />
          <h2 className="text-4xl font-bold tracking-tight mb-6">Are You a Qualified ESS Installer?</h2>
          <p className="text-xl text-muted/80 mb-4 max-w-2xl mx-auto leading-relaxed">
            Apply to join our verified network and receive invitation-only BESS project opportunities across Finland.
            We manage customer acquisition and qualification — you focus on high-quality installation work.
          </p>
          <p className="text-muted/60 mb-10 text-sm">
            Applications individually reviewed for electrical contractor licence, Tukes registration, ESS experience, and professional indemnity insurance.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg"
              className="h-14 px-10 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground">
              <Link href="/installer/register">Register as an Installer</Link>
            </Button>
            <Button asChild size="lg" variant="outline"
              className="h-14 px-10 text-lg font-semibold border-border/20 text-foreground hover:bg-background/10 bg-background/5">
              <Link href="/installer/portal">Installer Portal Login</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

function JourneyCard({ icon: Icon, badge, title, description, cta, href, accentClass, iconClass, primary }: {
  icon: any; badge: string; title: string; description: string;
  cta: string; href: string; accentClass: string; iconClass: string; primary?: boolean;
}) {
  return (
    <div className={`group flex flex-col p-8 border-2 rounded-xl hover:shadow-lg transition-all duration-200 ${accentClass} ${primary ? "ring-1 ring-amber-300 dark:ring-amber-700" : ""}`}>
      {primary && (
        <div className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400 mb-3">
          ★ Primary use case
        </div>
      )}
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${iconClass}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">{badge}</div>
      <h3 className="text-xl font-bold mb-3 text-foreground">{title}</h3>
      <p className="text-muted-foreground leading-relaxed flex-1">{description}</p>
      <Button asChild className="mt-6 w-full font-semibold">
        <Link href={href}>{cta}<ArrowRight className="ml-2 w-4 h-4" /></Link>
      </Button>
    </div>
  );
}

function ProcessStep({ icon: Icon, number, title, description }: {
  icon: any; number: string; title: string; description: string;
}) {
  return (
    <div className="relative">
      <div className="text-5xl font-black text-muted-foreground/10 mb-3">{number}</div>
      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <h4 className="text-lg font-bold mb-2 text-foreground">{title}</h4>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}

function TrustPillar({ icon: Icon, title, description }: {
  icon: any; title: string; description: string;
}) {
  return (
    <div className="flex gap-5">
      <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <div>
        <h4 className="text-lg font-bold mb-2 text-foreground">{title}</h4>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
