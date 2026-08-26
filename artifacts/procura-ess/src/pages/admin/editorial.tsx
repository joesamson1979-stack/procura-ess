import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, ClipboardList, Globe2, Loader2, Plus, Send, ShieldCheck, UsersRound } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const LIFECYCLE = ["draft", "pending_review", "approved", "published", "suspended", "archived", "rejected"];
const OUTREACH_LIFECYCLE = ["planned", "drafted", "sent", "follow_up", "replied", "declined", "complete", "paused"];

type Item = { id: number; slug: string; status: string; substantive: boolean; updatedAt: string; title?: string; name?: string; displayName?: string; targetTitle?: string; outreachStatus?: string; };
type Overview = { resources: Item[]; organisations: Item[]; contributors: Item[]; outreach: Item[] };
type Contact = { id: number; name: string; email: string; lawfulBasis: string; status: string };
type Audit = { id: number; entityType: string; entityId: number; action: string; fromStatus?: string | null; toStatus?: string | null; createdAt: string };

async function requestJson<T>(path: string, method = "GET", body?: unknown, headers?: HeadersInit): Promise<T> {
  const response = await fetch(`${BASE}/api${path}`, {
    method, credentials: "include", headers: { "Content-Type": "application/json", ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

function statusTone(status: string) {
  if (status === "published" || status === "approved") return "default";
  if (status === "rejected" || status === "suspended") return "destructive";
  return "secondary";
}

function Collection({ title, icon: Icon, items, entityPath, empty }: { title: string; icon: React.ElementType; items: Item[]; entityPath: string; empty: string }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => requestJson(
      `${entityPath}/${id}`,
      "PATCH",
      entityPath.endsWith("/outreach") ? { outreachStatus: status } : { status },
    ),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["editorial-overview"] }); queryClient.invalidateQueries({ queryKey: ["editorial-audit"] }); toast({ title: "Lifecycle updated" }); },
    onError: (error: Error) => toast({ title: "Update blocked", description: error.message, variant: "destructive" }),
  });
  return (
    <Card>
      <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Icon className="w-4 h-4 text-primary" />{title}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {!items.length && <p className="text-sm text-muted-foreground">{empty}</p>}
        {items.slice(0, 8).map((item) => (
          <div className="border rounded-lg p-3" key={item.id}>
            {(() => {
              const status = item.outreachStatus ?? item.status;
              const options = entityPath.endsWith("/outreach") ? OUTREACH_LIFECYCLE : LIFECYCLE;
              return <><div className="flex flex-wrap gap-2 justify-between"><p className="font-medium text-sm">{item.title ?? item.name ?? item.displayName ?? item.targetTitle}</p><Badge variant={statusTone(status) as "default" | "secondary" | "destructive"}>{status}</Badge></div>
            <div className="flex items-center gap-2 mt-3"><select aria-label={`Update ${item.title ?? item.id} lifecycle`} defaultValue="" className="h-8 rounded-md border bg-background px-2 text-xs" onChange={(event) => { if (event.target.value) mutation.mutate({ id: item.id, status: event.target.value }); event.currentTarget.value = ""; }}>
              <option value="">Move lifecycle…</option>{options.filter((option) => option !== status).map((option) => <option key={option} value={option}>{option}</option>)}
            </select><span className="text-xs text-muted-foreground">{item.substantive ? "Substantive" : "Not marked substantive"}</span></div>
              </>;
            })()}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function EditorialWorkspacePage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [resource, setResource] = useState({ title: "", slug: "", excerpt: "", body: "" });
  const [organisation, setOrganisation] = useState({ name: "", slug: "", summary: "", body: "", websiteUrl: "" });
  const [contributor, setContributor] = useState({ displayName: "", slug: "", roleTitle: "", expertise: "", bio: "", websiteUrl: "" });
  const [contact, setContact] = useState({ name: "", email: "", lawfulBasis: "legitimate_interest" });
  const [outreach, setOutreach] = useState({ targetTitle: "", targetUrl: "", followUpDate: "" });
  const overview = useQuery({ queryKey: ["editorial-overview"], queryFn: () => requestJson<Overview>("/admin/editorial/overview") });
  const contacts = useQuery({ queryKey: ["editorial-contacts"], queryFn: () => requestJson<Contact[]>("/admin/editorial/contacts") });
  const audits = useQuery({ queryKey: ["editorial-audit"], queryFn: () => requestJson<Audit[]>("/admin/editorial/audit") });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["editorial-overview"] });
    queryClient.invalidateQueries({ queryKey: ["editorial-contacts"] });
    queryClient.invalidateQueries({ queryKey: ["editorial-audit"] });
  };
  const create = useMutation({
    mutationFn: ({ path, body }: { path: string; body: unknown }) => requestJson(path, "POST", body),
    onSuccess: () => { refresh(); toast({ title: "Editorial record saved as draft" }); },
    onError: (error: Error) => toast({ title: "Save failed", description: error.message, variant: "destructive" }),
  });
  const indexNow = useMutation({
    mutationFn: () => requestJson("/admin/editorial/indexnow", "POST", { reason: "admin_editorial_workspace" }, { "Idempotency-Key": `admin-editorial-${crypto.randomUUID()}` }),
    onSuccess: (result: { status: string; urlCount: number }) => toast({ title: `IndexNow ${result.status}`, description: `${result.urlCount} live canonical URLs considered.` }),
    onError: (error: Error) => toast({ title: "IndexNow failed", description: error.message, variant: "destructive" }),
  });
  const data = overview.data ?? { resources: [], organisations: [], contributors: [], outreach: [] };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto p-6 lg:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5 mb-8">
          <div><p className="text-sm font-semibold uppercase tracking-wide text-primary">Private admin workspace</p><h1 className="text-3xl font-bold tracking-tight mt-1">Editorial authority & outreach</h1><p className="text-sm text-muted-foreground mt-2 max-w-3xl">Manage public professional resources separately from procurement. Contacts, notes, outreach history, and moderation records are private and never enter public pages or sitemaps.</p></div>
          <Button variant="outline" onClick={() => indexNow.mutate()} disabled={indexNow.isPending}><Globe2 className="w-4 h-4 mr-2" />{indexNow.isPending ? "Submitting…" : "Submit live sitemap to IndexNow"}</Button>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2"><CardHeader><CardTitle className="flex items-center gap-2"><Plus className="w-5 h-5 text-primary" />Create a reviewed resource</CardTitle><CardDescription>Draft first. Mark it substantive only when it includes real, independently useful guidance. Use the lifecycle controls below to request review and publish.</CardDescription></CardHeader><CardContent>
            <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); create.mutate({ path: "/admin/editorial/resources", body: { ...resource, substantive: true } }); setResource({ title: "", slug: "", excerpt: "", body: "" }); }}>
              <div className="grid gap-4 md:grid-cols-2"><div><Label>Title</Label><Input required value={resource.title} onChange={(e) => setResource({ ...resource, title: e.target.value })} /></div><div><Label>URL slug</Label><Input required placeholder="battery-project-governance" value={resource.slug} onChange={(e) => setResource({ ...resource, slug: e.target.value })} /></div></div>
              <div><Label>Summary</Label><Textarea required value={resource.excerpt} onChange={(e) => setResource({ ...resource, excerpt: e.target.value })} /></div>
              <div><Label>Plain-text resource body</Label><Textarea required className="min-h-32" value={resource.body} onChange={(e) => setResource({ ...resource, body: e.target.value })} /></div>
              <Button type="submit" disabled={create.isPending}><BookOpenCheck className="w-4 h-4 mr-2" />Save resource draft</Button>
            </form>
          </CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base">Publication safeguards</CardTitle></CardHeader><CardContent className="space-y-3 text-sm text-muted-foreground"><p className="flex gap-2"><ShieldCheck className="w-4 h-4 text-primary shrink-0" />Approved or published and substantive is required for public exposure.</p><p className="flex gap-2"><ShieldCheck className="w-4 h-4 text-primary shrink-0" />Links require public HTTPS URLs; user-supplied, sponsored, and unsafe link types are controlled server-side.</p><p className="flex gap-2"><ShieldCheck className="w-4 h-4 text-primary shrink-0" />Public views receive an allow-listed projection, never outreach or contact data.</p></CardContent></Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-3 mt-6">
          <Collection title="Resources" icon={BookOpenCheck} items={data.resources} entityPath="/admin/editorial/resources" empty="No resources yet." />
          <Collection title="Organisation profiles" icon={UsersRound} items={data.organisations} entityPath="/admin/editorial/organisations" empty="No organisation profiles yet." />
          <Collection title="Contributor profiles" icon={UsersRound} items={data.contributors} entityPath="/admin/editorial/contributors" empty="No contributor profiles yet." />
        </div>

        <div className="grid gap-5 lg:grid-cols-2 mt-6">
          <Card><CardHeader><CardTitle className="text-base">Add optional organisation profile</CardTitle><CardDescription>Only verified, substantive profiles should progress beyond draft.</CardDescription></CardHeader><CardContent><form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); create.mutate({ path: "/admin/editorial/organisations", body: { ...organisation, substantive: true } }); }}>
            <div className="grid grid-cols-2 gap-3"><Input required placeholder="Organisation name" value={organisation.name} onChange={(e) => setOrganisation({ ...organisation, name: e.target.value })} /><Input required placeholder="URL slug" value={organisation.slug} onChange={(e) => setOrganisation({ ...organisation, slug: e.target.value })} /></div><Textarea required placeholder="Public summary" value={organisation.summary} onChange={(e) => setOrganisation({ ...organisation, summary: e.target.value })} /><Textarea required placeholder="Plain-text profile" value={organisation.body} onChange={(e) => setOrganisation({ ...organisation, body: e.target.value })} /><Input placeholder="https:// public website (optional)" value={organisation.websiteUrl} onChange={(e) => setOrganisation({ ...organisation, websiteUrl: e.target.value })} /><Button type="submit" variant="outline">Save organisation draft</Button>
          </form></CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base">Add optional contributor profile</CardTitle><CardDescription>Publish only a genuine contribution, verified role, and useful expertise.</CardDescription></CardHeader><CardContent><form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); create.mutate({ path: "/admin/editorial/contributors", body: { ...contributor, substantive: true } }); }}>
            <div className="grid grid-cols-2 gap-3"><Input required placeholder="Display name" value={contributor.displayName} onChange={(e) => setContributor({ ...contributor, displayName: e.target.value })} /><Input required placeholder="URL slug" value={contributor.slug} onChange={(e) => setContributor({ ...contributor, slug: e.target.value })} /></div><Input required placeholder="Role title" value={contributor.roleTitle} onChange={(e) => setContributor({ ...contributor, roleTitle: e.target.value })} /><Input required placeholder="Relevant expertise" value={contributor.expertise} onChange={(e) => setContributor({ ...contributor, expertise: e.target.value })} /><Textarea required placeholder="Plain-text contributor bio" value={contributor.bio} onChange={(e) => setContributor({ ...contributor, bio: e.target.value })} /><Input placeholder="https:// public website (optional)" value={contributor.websiteUrl} onChange={(e) => setContributor({ ...contributor, websiteUrl: e.target.value })} /><Button type="submit" variant="outline">Save contributor draft</Button>
          </form></CardContent></Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-3 mt-6">
          <Card><CardHeader><CardTitle className="flex gap-2 items-center text-base"><ClipboardList className="w-4 h-4 text-primary" />Private contact record</CardTitle></CardHeader><CardContent><form className="space-y-3" onSubmit={(event) => { event.preventDefault(); create.mutate({ path: "/admin/editorial/contacts", body: contact }); setContact({ name: "", email: "", lawfulBasis: "legitimate_interest" }); }}><Input required placeholder="Contact name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} /><Input required type="email" placeholder="Email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /><Input required placeholder="Lawful basis" value={contact.lawfulBasis} onChange={(e) => setContact({ ...contact, lawfulBasis: e.target.value })} /><Button type="submit" variant="outline">Save private contact</Button></form><div className="mt-4 space-y-2">{contacts.data?.slice(0, 3).map((item) => <p className="text-xs text-muted-foreground" key={item.id}>{item.name} · {item.lawfulBasis}</p>)}</div></CardContent></Card>
          <Card><CardHeader><CardTitle className="flex gap-2 items-center text-base"><Send className="w-4 h-4 text-primary" />Log outreach</CardTitle><CardDescription>Private activity only. This does not create public listings or links.</CardDescription></CardHeader><CardContent><form className="space-y-3" onSubmit={(event) => { event.preventDefault(); create.mutate({ path: "/admin/editorial/outreach", body: outreach }); setOutreach({ targetTitle: "", targetUrl: "", followUpDate: "" }); }}><Input required placeholder="Target content or asset" value={outreach.targetTitle} onChange={(e) => setOutreach({ ...outreach, targetTitle: e.target.value })} /><Input placeholder="https:// target URL (optional)" value={outreach.targetUrl} onChange={(e) => setOutreach({ ...outreach, targetUrl: e.target.value })} /><Input type="date" value={outreach.followUpDate} onChange={(e) => setOutreach({ ...outreach, followUpDate: e.target.value })} /><Button type="submit" variant="outline">Log outreach activity</Button></form></CardContent></Card>
          <Collection title="Outreach status" icon={Send} items={data.outreach} entityPath="/admin/editorial/outreach" empty="No outreach activity has been logged." />
        </div>

        <Card className="mt-6"><CardHeader><CardTitle className="text-base">Recent moderation audit</CardTitle><CardDescription>Lifecycle transitions and material changes are retained for accountable review.</CardDescription></CardHeader><CardContent><div className="space-y-2">{audits.data?.length ? audits.data.slice(0, 10).map((audit) => <p key={audit.id} className="text-sm border-b pb-2 last:border-0"><span className="font-medium">{audit.entityType} #{audit.entityId}</span> · {audit.action}{audit.toStatus ? ` → ${audit.toStatus}` : ""}<span className="text-muted-foreground"> · {new Date(audit.createdAt).toLocaleString()}</span></p>) : <p className="text-sm text-muted-foreground">No editorial audit entries yet.</p>}</div></CardContent></Card>
      </div>
    </AdminLayout>
  );
}