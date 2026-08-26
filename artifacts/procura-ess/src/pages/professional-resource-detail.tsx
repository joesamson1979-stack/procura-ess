import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta, breadcrumbLd } from "@/components/seo/page-meta";
import { Button } from "@/components/ui/button";
import NotFound from "@/pages/not-found";
import type { EditorialResource, PublicContributor, PublicOrganisation } from "./professional-resources";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
type DetailKind = "resources" | "organisations" | "experts";
type DetailData = EditorialResource | PublicOrganisation | PublicContributor;

async function getDetail(kind: DetailKind, slug: string): Promise<DetailData> {
  const endpoint = kind === "experts" ? "contributors" : kind;
  const response = await fetch(`${BASE}/api/public/editorial/${endpoint}/${encodeURIComponent(slug)}`);
  if (response.status === 404) throw new Error("NOT_FOUND");
  if (!response.ok) throw new Error("Unable to load the requested resource");
  return response.json() as Promise<DetailData>;
}

function isResource(value: DetailData): value is EditorialResource { return "title" in value; }
function isOrganisation(value: DetailData): value is PublicOrganisation { return "name" in value; }

export default function ProfessionalResourceDetailPage() {
  const params = useParams<{ kind: DetailKind; slug: string }>();
  const kind = params.kind;
  const { data, isLoading, error } = useQuery({
    queryKey: ["public-editorial-detail", kind, params.slug],
    queryFn: () => getDetail(kind, params.slug),
    enabled: Boolean(kind && params.slug),
  });
  if (!kind || !params.slug || error) return <NotFound />;
  if (isLoading || !data) return <PublicLayout><div className="container mx-auto max-w-4xl px-4 py-24 text-muted-foreground">Loading resource…</div></PublicLayout>;

  const title = isResource(data) ? data.title : isOrganisation(data) ? data.name : data.displayName;
  const summary = isResource(data) ? data.excerpt : isOrganisation(data) ? data.summary : `${data.roleTitle} · ${data.expertise}`;
  const body = isResource(data) || isOrganisation(data) ? data.body : data.bio;
  const websiteUrl = "websiteUrl" in data ? data.websiteUrl : undefined;
  const disclosure = data.disclosure;
  const resourcePath = `/professional-resources/${kind}/${params.slug}`;
  const type = kind === "resources" ? "Article" : kind === "organisations" ? "Organization" : "ProfilePage";

  return (
    <PublicLayout>
      <PageMeta
        title={`${title} — Professional Resources · Procura ESS™`}
        description={summary}
        ogType="article"
        jsonLd={[
          breadcrumbLd([{ name: "Home", href: "/" }, { name: "Professional Resources", href: "/professional-resources" }, { name: title }]),
          { "@context": "https://schema.org", "@type": type, name: title, headline: title, description: summary, url: `https://procuraess.fi${resourcePath}` },
        ]}
      />
      <article>
        <header className="bg-muted/40 border-b py-14 md:py-20">
          <div className="container mx-auto max-w-4xl px-4 md:px-8">
            <Link href="/professional-resources" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"><ArrowLeft className="w-4 h-4" /> Professional resources</Link>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary mt-8">{isResource(data) ? data.category : kind === "organisations" ? "Verified organisation profile" : "Expert contributor profile"}</p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mt-3">{title}</h1>
            <p className="text-lg text-muted-foreground leading-relaxed mt-5 max-w-3xl">{summary}</p>
          </div>
        </header>
        <div className="container mx-auto max-w-4xl px-4 md:px-8 py-12 md:py-16">
          <div className="whitespace-pre-wrap leading-8 text-foreground">{body}</div>
          {isResource(data) && data.links?.length ? (
            <section className="mt-10 pt-8 border-t"><h2 className="text-xl font-bold mb-4">Sources and further reading</h2><ul className="space-y-3">
              {data.links.map((link) => <li key={link.url}><a href={link.url} target="_blank" rel={`${link.rel ?? ""} noopener noreferrer`.trim()} className="inline-flex items-center gap-2 text-primary hover:underline">{link.label} <ExternalLink className="w-4 h-4" /></a>{link.disclosure && <p className="text-sm text-muted-foreground mt-1">{link.disclosure}</p>}</li>)}
            </ul></section>
          ) : null}
          {websiteUrl && <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-primary font-medium mt-9 hover:underline">Visit external website <ExternalLink className="w-4 h-4" /></a>}
          {disclosure && <aside className="mt-8 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground"><strong className="text-foreground">Disclosure:</strong> {disclosure}</aside>}
          <div className="mt-12"><Button asChild variant="outline"><Link href="/professional-resources"><ArrowLeft className="w-4 h-4 mr-2" /> All professional resources</Link></Button></div>
        </div>
      </article>
    </PublicLayout>
  );
}