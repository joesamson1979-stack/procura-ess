import { useEffect, useState } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { PublicLayout } from "@/components/public-layout";
import { PageMeta } from "@/components/seo/page-meta";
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

/** Status key → Tailwind colour classes (colour is not locale-specific). */
const STATUS_COLORS: Record<string, string> = {
  New:       "bg-slate-100 text-slate-700",
  InReview:  "bg-blue-100 text-blue-700",
  Active:    "bg-amber-100 text-amber-700",
  Completed: "bg-emerald-100 text-emerald-700",
  Rejected:  "bg-red-100 text-red-700",
};

/** Status API key → i18n sub-key used in portal.status.<key>.{label,description} */
const STATUS_I18N_KEY: Record<string, string> = {
  New:       "new",
  InReview:  "inReview",
  Active:    "active",
  Completed: "completed",
  Rejected:  "rejected",
};

function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const color  = STATUS_COLORS[status];
  const i18nKey = STATUS_I18N_KEY[status];
  if (!color || !i18nKey) return <Badge className="bg-gray-100 text-gray-600">{status}</Badge>;
  return <Badge className={color}>{t(`portal.status.${i18nKey}.label`)}</Badge>;
}

function RfqCard({ rfq }: { rfq: Rfq }) {
  const { t } = useTranslation();
  const i18nKey = STATUS_I18N_KEY[rfq.status];
  const formattedDate = new Date(rfq.createdAt).toLocaleDateString("fi-FI", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="border border-border rounded-xl p-6 bg-card">
      <div className="flex items-start justify-between mb-4 gap-4">
        <div>
          <p className="text-xs text-muted-foreground mb-1">{t("portal.rfqCard.reference")}</p>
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
          {t("portal.rfqCard.submitted")} {formattedDate}
        </div>
        {rfq.project && (
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 flex-shrink-0" />
            {t("portal.rfqCard.project")} {rfq.project.projectNumber}
          </div>
        )}
      </div>

      {i18nKey && (
        <p className="text-xs text-muted-foreground">{t(`portal.status.${i18nKey}.description`)}</p>
      )}

      {rfq.project && (
        <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
          <span>{t("portal.rfqCard.projectStatus")}</span>
          <StatusBadge status={rfq.project.status} />
        </div>
      )}
    </div>
  );
}

export default function CustomerPortalPage() {
  const { isLoading, isAuthenticated, login } = useAuth();
  const { t } = useTranslation();
  const [rfqs, setRfqs] = useState<Rfq[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasDraft(!!localStorage.getItem("procura_draft_residential"));
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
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
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) login();
  }, [isLoading, isAuthenticated, login]);

  // Show spinner while auth resolves or while redirecting
  if (isLoading || !isAuthenticated) {
    return (
      <PublicLayout>
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </PublicLayout>
    );
  }

  const filteredRfqs = rfqs.filter((r) => r.customerType !== "commercial");

  return (
    <PublicLayout>
      <PageMeta
        title="My Quotes — Procura ESS™"
        description="View and manage your battery storage quote requests and project status."
        noindex
      />
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] py-12">
        <div className="container mx-auto max-w-3xl px-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <p className="text-sm text-muted-foreground mb-1">{t("portal.header.eyebrow")}</p>
              <h1 className="text-3xl font-bold tracking-tight">{t("portal.header.h1")}</h1>
              <p className="text-muted-foreground mt-1">{t("portal.header.subtitle")}</p>
            </div>
            <Button asChild>
              <Link href="/quote-request">
                <PlusCircle className="w-4 h-4 mr-2" />
                {t("portal.header.newQuote")}
              </Link>
            </Button>
          </div>

          {/* Draft resume card */}
          {hasDraft && (
            <div className="mb-6 border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 rounded-xl p-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-sm">{t("portal.draft.title")}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("portal.draft.subtitle")}</p>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/quote-request">
                  {t("portal.draft.cta")} <ArrowRight className="ml-2 w-4 h-4" />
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
              {t("portal.error.prefix")} {error}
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
                <FileText className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-bold mb-2">{t("portal.empty.title")}</h2>
              <p className="text-muted-foreground mb-6 max-w-xs mx-auto">
                {t("portal.empty.description")}
              </p>
              <Button asChild>
                <Link href="/quote-request">
                  {t("portal.empty.cta")} <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            </div>
          )}

          {/* Commercial portal callout */}
          <div className="mt-10 border border-border rounded-xl p-5 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex-shrink-0 p-2 rounded-lg bg-primary/10">
                <Building2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm">{t("portal.commercial.title")}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t("portal.commercial.description")}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="flex-shrink-0">
              <Link href="/portal/commercial">
                {t("portal.commercial.cta")} <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
