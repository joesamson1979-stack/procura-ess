import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageMeta } from "@/components/seo/page-meta";

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-b from-muted/30 to-background px-4">
      <PageMeta title="Page not found — Procura ESS™" description="The requested Procura ESS page could not be found." noindex />
      <div className="text-center max-w-md">
        <p className="text-8xl font-bold text-primary/20 select-none mb-2">404</p>
        <h1 className="text-2xl font-bold text-foreground mb-3">{t("notFound.heading")}</h1>
        <p className="text-muted-foreground mb-8 leading-relaxed">
          {t("notFound.description")}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button asChild>
            <Link href="/">
              <Home className="w-4 h-4 mr-2" />
              {t("notFound.goHome")}
            </Link>
          </Button>
          <Button variant="outline" onClick={() => window.history.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("notFound.goBack")}
          </Button>
        </div>
        <p className="mt-10 text-xs text-muted-foreground">
          {t("notFound.helpText")}{" "}
          <a
            href="mailto:hello@procuraess.fi"
            className="underline underline-offset-2 hover:text-foreground transition-colors"
          >
            {t("notFound.contactUs")}
          </a>
        </p>
      </div>
    </div>
  );
}
