import { useEffect, useState } from "react";
import { useUser, SignIn } from "@clerk/react";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowRight, FileText, Calendar, MapPin, Zap, PlusCircle, Building2 } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface Rfq {
  id: number;
  rfqNumber: string;
  projectType?: string;
  municipality?: string;
  createdAt: string;
  status: string;
  customerType?: string;
  project?: {
    projectNumber: string;
    status: string;
  };
}

const STATUS_BADGE: Record<string, { color: string; label: string; description: string }> = {
  New: {
    color: "bg-slate-100 text-slate-700",
    label: "New",
    description: "Submitted, awaiting review",
  },
  InReview: {
    color: "bg-blue-100 text-blue-700",
    label: "In Review",
    description: "Our team is reviewing your submission",
  },
  Active: {
    color: "bg-amber-100 text-amber-700",
    label: "Active",
    description: "Project is active and in progress",
  },
  Completed: {
    color: "bg-emerald-100 text-emerald-700",
    label: "Completed",
    description: "Project completed",
  },
  Rejected: {
    color: "bg-red-100 text-red-700",
    label: "Rejected",
    description: "Not progressed at this time",
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_BADGE[status];
  if (!cfg) return <Badge className="bg-gray-100 text-gray-600">{status}</Badge>;
  return <Badge className={cfg.color}>{cfg.label}</Badge>;
}

function RfqCard({ rfq }: { rfq: Rfq }) {
  const cfg = STATUS_BADGE[rfq.status];
  const formattedDate = new Date(rfq.createdAt).toLocaleDateString("en-IE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="border border-border rounded-xl p-6 bg-card">
      <div className="flex items-start justify-between mb-4 gap-4">
        <div>
          <p className="text-xs text-muted-foreground mb-1">Reference</p>
          <p className="font-mono font-bold text-lg tracking-tight">{rfq.rfqNumber}</p>
        </div>
        <StatusBadge status={rfq.status} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 text-sm text-muted-foreground">
        {rfq.projectType && (
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 flex-shrink-0" />
            {rfq.projectType}
          </div>
        )}
        {rfq.municipality && (
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            {rfq.municipality}
          </div>
        )}
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 flex-shrink-0" />
          Submitted {formattedDate}
        </div>
        {rfq.project && (
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 flex-shrink-0" />
            Project: {rfq.project.projectNumber}
          </div>
        )}
      </div>

      {cfg && (
        <p className="text-xs text-muted-foreground">{cfg.description}</p>
      )}

      {rfq.project && (
        <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
          <span>Project status</span>
          <StatusBadge status={rfq.project.status} />
        </div>
      )}
    </div>
  );
}

export default function CommercialPortalPage() {
  const { isLoaded, isSignedIn } = useUser();
  const [rfqs, setRfqs] = useState<Rfq[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasDraft(!!localStorage.getItem("procura_draft_commercial"));
    }
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    setLoading(true);
    setError(null);
    fetch(`${BASE}/api/customer-portal/rfqs`, { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(`${res.status}: ${text}`);
        }
        return res.json();
      })
      .then((data: Rfq[]) => setRfqs(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [isSignedIn]);

  // Show spinner while Clerk loads
  if (!isLoaded) {
    return (
      <PublicLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </PublicLayout>
    );
  }

  // Not signed in — show sign-in
  if (!isSignedIn) {
    return (
      <PublicLayout>
        <div className="flex min-h-[calc(100dvh-4rem)] items-center justify-center bg-muted/30 px-4 py-20">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">Sign in to view your quotes</h1>
              <p className="text-muted-foreground">Access your commercial project quote history.</p>
            </div>
            <SignIn routing="hash" />
          </div>
        </div>
      </PublicLayout>
    );
  }

  const filteredRfqs = rfqs.filter((r) => r.customerType === "commercial");

  return (
    <PublicLayout>
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12">
        <div className="container mx-auto max-w-3xl px-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Customer Portal</p>
              <h1 className="text-3xl font-bold tracking-tight">Commercial Projects</h1>
              <p className="text-muted-foreground mt-1">50–1,000 kW commercial energy storage</p>
            </div>
            <Button asChild>
              <Link href="/quote-request?type=commercial">
                <PlusCircle className="w-4 h-4 mr-2" />
                Get a new quote
              </Link>
            </Button>
          </div>

          {/* Info note */}
          <div className="mb-6 border border-border bg-card rounded-xl p-5 flex items-start gap-4">
            <Building2 className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Your account supports multiple commercial projects across different sites. Each project is tracked independently.
            </p>
          </div>

          {/* Draft resume card */}
          {hasDraft && (
            <div className="mb-6 border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 rounded-xl p-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-sm">You have an unfinished commercial quote</p>
                <p className="text-xs text-muted-foreground mt-0.5">Pick up where you left off.</p>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/quote-request?type=commercial">
                  Resume Draft <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="flex justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive mb-6">
              Failed to load quotes: {error}
            </div>
          )}

          {/* RFQ list */}
          {!loading && !error && filteredRfqs.length > 0 && (
            <div className="space-y-4">
              {filteredRfqs.map((rfq) => (
                <RfqCard key={rfq.id} rfq={rfq} />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && filteredRfqs.length === 0 && (
            <div className="border border-border rounded-xl p-12 text-center bg-card">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-5">
                <Building2 className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-bold mb-2">No quotes submitted yet</h2>
              <p className="text-muted-foreground mb-6 max-w-xs mx-auto">
                Request a quote for your commercial energy storage project (50–1,000 kW).
              </p>
              <Button asChild>
                <Link href="/quote-request?type=commercial">
                  Get your first quote <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            </div>
          )}

          {/* Footer note */}
          <p className="text-center text-xs text-muted-foreground mt-10">
            Looking for residential or small business quotes?{" "}
            <Link href="/portal" className="underline underline-offset-2 hover:text-foreground transition-colors">
              Visit your Residential Portal
            </Link>
            .
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
