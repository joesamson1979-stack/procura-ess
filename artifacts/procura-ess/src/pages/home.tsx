import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { ArrowRight, Zap, ShieldCheck, Factory, Sun, Settings2, BarChart4 } from "lucide-react";
import heroBg from "@assets/generated_images/hero-bg.jpg";

export default function HomePage() {
  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-foreground text-background">
        <div className="absolute inset-0 z-0">
          <img 
            src={heroBg} 
            alt="Large-scale energy storage facility" 
            className="w-full h-full object-cover opacity-30 mix-blend-multiply"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground via-foreground/80 to-transparent" />
        </div>
        
        <div className="relative z-10 container mx-auto max-w-6xl px-4 md:px-8 pt-32 pb-40 md:pt-48 md:pb-56">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 leading-[1.1]">
              Smarter Energy Storage Procurement
            </h1>
            <p className="text-lg md:text-xl text-muted/80 mb-10 max-w-2xl leading-relaxed">
              Procura ESS sources battery storage, hybrid inverters and energy technology for installers and commercial customers across Finland.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg" className="h-12 px-8 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground">
                <Link href="/rfq">
                  Request Trade Pricing
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-8 text-base font-semibold border-border/20 text-foreground hover:bg-background/10 bg-background/5">
                <Link href="#solutions">
                  Explore Solutions
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Solutions Section */}
      <section id="solutions" className="py-24 bg-background">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="mb-16 md:flex justify-between items-end">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight mb-4 text-foreground">Technology Portfolios</h2>
              <p className="text-muted-foreground text-lg leading-relaxed">
                We aggregate supply from tier-1 manufacturers to provide competitive pricing and reliable availability.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <SolutionCard 
              icon={Sun} 
              title="Residential ESS & Solar" 
              description="Hybrid inverters and modular battery systems (5-20kWh) optimized for Nordic climates."
            />
            <SolutionCard 
              icon={Factory} 
              title="Commercial & Industrial" 
              description="Containerized and rack-mounted storage solutions (50kWh - 2MWh) for peak shaving."
            />
            <SolutionCard 
              icon={Zap} 
              title="VPP-Ready Systems" 
              description="Hardware pre-certified for frequency containment reserves (FCR) and virtual power plants."
            />
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section id="process" className="py-24 bg-muted/30 border-y border-border">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4 text-foreground">How Procura ESS Works</h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              A streamlined procurement process designed for professional installers and EPCs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <ProcessStep 
              number="01"
              title="Submit RFQ"
              description="Detail your project requirements, capacity needs, and target installation date."
            />
            <ProcessStep 
              number="02"
              title="Sourcing & Pricing"
              description="Our team matches your needs with our tier-1 supplier network for optimal pricing."
            />
            <ProcessStep 
              number="03"
              title="Technical Review"
              description="We verify system compatibility, certifications, and Nordic climate suitability."
            />
            <ProcessStep 
              number="04"
              title="Fulfillment"
              description="Coordinated delivery to your site or warehouse, right on schedule."
            />
          </div>
        </div>
      </section>

      {/* Network CTA */}
      <section id="network" className="py-32 bg-foreground text-background">
        <div className="container mx-auto max-w-4xl px-4 text-center">
          <ShieldCheck className="w-16 h-16 mx-auto mb-8 text-primary" />
          <h2 className="text-4xl font-bold tracking-tight mb-6">Join the Installer Network</h2>
          <p className="text-xl text-muted/80 mb-10 max-w-2xl mx-auto leading-relaxed">
            Gain access to trade pricing, prioritized stock allocation, and technical sizing support. We handle the supply chain so you can focus on installation.
          </p>
          <Button asChild size="lg" className="h-14 px-10 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground">
            <Link href="/rfq">
              Submit Your First RFQ
            </Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
}

function SolutionCard({ icon: Icon, title, description }: { icon: any, title: string, description: string }) {
  return (
    <div className="group p-8 bg-card border border-border rounded-xl hover:border-primary/50 transition-colors shadow-sm hover:shadow-md">
      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <h3 className="text-xl font-bold mb-3 text-foreground">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">
        {description}
      </p>
    </div>
  );
}

function ProcessStep({ number, title, description }: { number: string, title: string, description: string }) {
  return (
    <div className="relative">
      <div className="text-5xl font-black text-muted-foreground/10 mb-4">{number}</div>
      <h4 className="text-lg font-bold mb-2 text-foreground">{title}</h4>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}