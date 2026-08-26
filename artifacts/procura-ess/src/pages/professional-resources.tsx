import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowRight, BookOpen, Building2, CheckCircle2, ExternalLink, FileCheck2, Scale, UsersRound } from "lucide-react";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta, breadcrumbLd } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export interface EditorialResource {
  slug: string; title: string; excerpt: string; body: string; category: string; resourceType: string;
  disclosure?: string | null; publishedAt?: string | null;
  links?: Array<{ label: string; url: string; rel: string | null; disclosure?: string }>;
}
export interface PublicOrganisation {
  slug: string; name: string; summary: string; body: string; websiteUrl?: string | null; disclosure?: string | null;
}
export interface PublicContributor {
  slug: string; displayName: string; roleTitle: string; bio: string; expertise: string; websiteUrl?: string | null; disclosure?: string | null;
}

async function publicGet<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE}/api${path}`, { credentials: "include" });
  if (!response.ok) throw new Error(`Unable to load public resources (${response.status})`);
  return response.json() as Promise<T>;
}

function ResourceLink({ resource }: { resource: EditorialResource }) {
  return (
    <Link href={`/professional-resources/resources/${resource.slug}`} className="group block h-full">
      <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:border-primary/40">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{resource.category}</p>
          <CardTitle className="text-xl group-hover:text-primary">{resource.title}</CardTitle>
          <CardDescription className="leading-relaxed">{resource.excerpt}</CardDescription>
        </CardHeader>
        <CardContent className="text-sm font-medium text-primary flex items-center gap-2">
          Read the resource <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </CardContent>
      </Card>
    </Link>
  );
}

export default function ProfessionalResourcesPage() {
  const resources = useQuery({ queryKey: ["public-editorial-resources"], queryFn: () => publicGet<EditorialResource[]>("/public/editorial/resources") });
  const organisations = useQuery({ queryKey: ["public-editorial-organisations"], queryFn: () => publicGet<PublicOrganisation[]>("/public/editorial/organisations") });
  const contributors = useQuery({ queryKey: ["public-editorial-contributors"], queryFn: () => publicGet<PublicContributor[]>("/public/editorial/contributors") });

  return (
    <PublicLayout>
      <PageMeta
        title="Professional Battery Storage Resources — Procura ESS™"
        description="Independent professional resources for evaluating battery energy storage in Finland: procurement, technical due diligence, safety, and finance."
        jsonLd={breadcrumbLd([{ name: "Home", href: "/" }, { name: "Professional Resources" }])}
      />
      <section className="bg-primary text-primary-foreground py-16 md:py-24">
        <div className="container mx-auto max-w-5xl px-4 md:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary-foreground/70 mb-4">Independent reference centre</p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-4xl">Professional resources for better BESS decisions</h1>
          <p className="text-lg leading-relaxed text-primary-foreground/80 mt-6 max-w-3xl">
            Practical, evidence-led material for property owners, energy professionals, installers, and project teams. We separate educational guidance from commercial arrangements and label any sponsored material.
          </p>
          <div className="flex flex-wrap gap-3 mt-8">
            <Button asChild size="lg" variant="secondary"><Link href="/knowledge">Explore the knowledge centre</Link></Button>
            <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">
              <Link href="/calculators/industrial">Run a feasibility screen</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { icon: FileCheck2, title: "Procurement & governance", text: "Scope a credible battery project, compare proposals on a like-for-like basis, and document decision assumptions." },
              { icon: Scale, title: "Technical & safety diligence", text: "Understand system boundaries, grid interface questions, safety responsibilities, and the evidence to request." },
              { icon: CheckCircle2, title: "Financial transparency", text: "Interpret ranges, revenue assumptions, degradation, operating cost, and risk—without promise-led payback claims." },
            ].map(({ icon: Icon, title, text }) => (
              <Card key={title} className="border-primary/10">
                <CardHeader><Icon className="w-6 h-6 text-primary mb-2" /><CardTitle>{title}</CardTitle></CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">{text}</CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="container mx-auto max-w-6xl px-4 md:px-8">
          <div className="flex items-end justify-between gap-6 mb-7">
            <div><p className="text-sm font-semibold uppercase tracking-wide text-primary">Reviewed publications</p><h2 className="text-3xl font-bold mt-1">Professional guidance</h2></div>
            <BookOpen className="w-8 h-8 text-primary/60" />
          </div>
          {resources.isLoading ? <p className="text-muted-foreground">Loading reviewed resources…</p> : resources.data?.length ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{resources.data.map((resource) => <ResourceLink key={resource.slug} resource={resource} />)}</div>
          ) : (
            <Card className="bg-muted/30"><CardContent className="p-6 text-muted-foreground">New professional publications are reviewed before release. The established Knowledge Centre and feasibility tools remain available in the meantime.</CardContent></Card>
          )}
        </div>
      </section>

      <section className="bg-muted/40 py-14 md:py-20">
        <div className="container mx-auto max-w-6xl px-4 md:px-8 grid gap-10 lg:grid-cols-2">
          <div>
            <div className="flex items-center gap-3"><Building2 className="text-primary" /><h2 className="text-2xl font-bold">Verified organisations</h2></div>
            <p className="text-muted-foreground mt-3 leading-relaxed">Profiles appear only after a substantive editorial review. This is not a supplier directory, ranking, or paid placement programme.</p>
            <div className="mt-5 space-y-3">
              {organisations.data?.map((organisation) => (
                <Link key={organisation.slug} href={`/professional-resources/organisations/${organisation.slug}`} className="block rounded-xl border bg-background p-4 hover:border-primary/40">
                  <p className="font-semibold">{organisation.name}</p><p className="text-sm text-muted-foreground mt-1">{organisation.summary}</p>
                </Link>
              )) ?? null}
              {!organisations.isLoading && !organisations.data?.length && <p className="text-sm text-muted-foreground">No organisation profiles are currently published.</p>}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-3"><UsersRound className="text-primary" /><h2 className="text-2xl font-bold">Expert contributors</h2></div>
            <p className="text-muted-foreground mt-3 leading-relaxed">Contributor profiles are optional and are published only where the expertise and contribution are verified and useful to readers.</p>
            <div className="mt-5 space-y-3">
              {contributors.data?.map((contributor) => (
                <Link key={contributor.slug} href={`/professional-resources/experts/${contributor.slug}`} className="block rounded-xl border bg-background p-4 hover:border-primary/40">
                  <p className="font-semibold">{contributor.displayName}</p><p className="text-sm text-muted-foreground mt-1">{contributor.roleTitle} · {contributor.expertise}</p>
                </Link>
              )) ?? null}
              {!contributors.isLoading && !contributors.data?.length && <p className="text-sm text-muted-foreground">No contributor profiles are currently published.</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="container mx-auto max-w-4xl px-4 md:px-8 text-center">
          <h2 className="text-2xl font-bold">Our editorial standard</h2>
          <p className="text-muted-foreground leading-relaxed mt-3">We do not sell positions in these resources. External citations are reviewed for relevance and safety. Affiliate or sponsored references, if ever used, are visibly disclosed and marked for search engines.</p>
          <a href="https://www.fingrid.fi/en/electricity-market/reserves/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-primary mt-5 hover:underline">Review Fingrid reserve market information <ExternalLink className="w-4 h-4" /></a>
        </div>
      </section>
    </PublicLayout>
  );
}