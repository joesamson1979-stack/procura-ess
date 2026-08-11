import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, Home, Factory, HardHat,
  ShieldCheck, CheckCircle2, ClipboardList, Wrench, Star,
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
              Finland's independent battery storage marketplace
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 leading-[1.1]">
              Find the Right Battery Storage Solution
            </h1>
            <p className="text-lg md:text-xl text-muted/80 mb-10 max-w-2xl leading-relaxed">
              Compare energy storage solutions and competitive installation quotes from qualified,
              vetted installers across Finland — whether you're a homeowner, a small business,
              or a large commercial site.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg"
                className="h-12 px-8 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground">
                <Link href="/quote-request">
                  Get Installation Quotes <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline"
                className="h-12 px-8 text-base font-semibold border-border/20 text-foreground hover:bg-background/10 bg-background/5">
                <Link href="#journeys">Explore Your Options</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Three Journeys ── */}
      <section id="journeys" className="py-24 bg-background">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4 text-foreground">Choose Your Path</h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              We serve three distinct groups. Find the journey that fits you.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <JourneyCard
              icon={Home} badge="Homeowners & Small Businesses"
              title="Get installation quotes"
              description="Tell us about your home or business and your energy goals. We match you with approved local installers and gather competitive installation quotes on your behalf — no obligation."
              cta="Get Installation Quotes" href="/quote-request"
              accentClass="bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/50"
              iconClass="bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400" />
            <JourneyCard
              icon={Factory} badge="Commercial & Industrial"
              title="Request a BESS proposal"
              description="Large-scale battery storage demands more than a simple quote. We scope the full BESS project — equipment, engineering, grid connection, and certified installation — then deliver a detailed proposal."
              cta="Request a Project Quote" href="/quote-request?type=commercial"
              accentClass="bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/50"
              iconClass="bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400" />
            <JourneyCard
              icon={HardHat} badge="Installation Companies"
              title="Join our installer network"
              description="Apply to join our vetted network of Finnish ESS installers. Approved companies receive invitation-only project opportunities and submit sealed tenders through our secure portal."
              cta="Register as an Installer" href="/installer/register"
              accentClass="bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/50"
              iconClass="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400" />
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="process" className="py-24 bg-muted/30 border-y border-border">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4 text-foreground">How It Works</h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              From your first enquiry to a completed installation — we handle the complexity.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <ProcessStep icon={ClipboardList} number="01" title="Tell Us About Your Project"
              description="Fill in a short form covering your energy goals, site details, and preferred timeline. Takes about 5 minutes." />
            <ProcessStep icon={ShieldCheck} number="02" title="We Qualify & Package"
              description="Our team reviews your requirements, sizes the right system, and selects the best qualified installers for your location." />
            <ProcessStep icon={Star} number="03" title="Receive Competitive Quotes"
              description="Selected installers submit sealed tenders. We present you with a clear, comparable set of installation quotes." />
            <ProcessStep icon={Wrench} number="04" title="Choose & Install"
              description="Pick your preferred quote. We coordinate right through to your completed, certified installation." />
          </div>
        </div>
      </section>

      {/* ── Trust ── */}
      <section className="py-20 bg-background">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <TrustPillar icon={ShieldCheck} title="Vetted installers only"
              description="Every installer in our network holds the required Finnish electrical contractor licence, Tukes registration, and adequate professional indemnity insurance." />
            <TrustPillar icon={CheckCircle2} title="Independent advice"
              description="We're not tied to any single manufacturer or installer. Our only goal is to match you with the right solution at a fair, competitive price." />
            <TrustPillar icon={Star} title="Transparent process"
              description="You see exactly what is included in each quote and why we recommend what we do. No hidden markups, no surprise fees." />
          </div>
        </div>
      </section>

      {/* ── Installer CTA ── */}
      <section id="network" className="py-32 bg-foreground text-background">
        <div className="container mx-auto max-w-4xl px-4 text-center">
          <HardHat className="w-16 h-16 mx-auto mb-8 text-primary" />
          <h2 className="text-4xl font-bold tracking-tight mb-6">Are You a Qualified ESS Installer?</h2>
          <p className="text-xl text-muted/80 mb-4 max-w-2xl mx-auto leading-relaxed">
            Join our network and receive invitation-only project opportunities from customers across Finland.
            We handle sourcing and customer management — you focus on high-quality installation.
          </p>
          <p className="text-muted/60 mb-10 text-sm">
            Electrical contractor licence + Tukes registration required. Applications reviewed within 5 business days.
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

function JourneyCard({ icon: Icon, badge, title, description, cta, href, accentClass, iconClass }: {
  icon: any; badge: string; title: string; description: string;
  cta: string; href: string; accentClass: string; iconClass: string;
}) {
  return (
    <div className={`group flex flex-col p-8 border rounded-xl hover:shadow-lg transition-all duration-200 ${accentClass}`}>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${iconClass}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">{badge}</div>
      <h3 className="text-xl font-bold mb-3 text-foreground capitalize">{title}</h3>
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
