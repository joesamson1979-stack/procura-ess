/**
 * consent-banner.tsx — GDPR-compliant analytics consent banner.
 *
 * Shown to first-time visitors whose consent is undecided (null).
 * Hides automatically once the user accepts or rejects.
 * "Cookie settings" triggers the settings modal managed by the parent.
 */
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  grantAnalytics,
  revokeAnalytics,
  getConsentState,
  subscribeToConsent,
  type ConsentState,
} from "@/lib/analytics";

interface ConsentBannerProps {
  onSettings?: () => void;
}

export function ConsentBanner({ onSettings }: ConsentBannerProps) {
  const { t } = useTranslation();
  // "loading" prevents a flash of the banner on returning visitors whose
  // consent is already stored — we read localStorage in useEffect.
  const [state, setState] = useState<ConsentState | "loading">("loading");

  useEffect(() => {
    setState(getConsentState());
    return subscribeToConsent(setState);
  }, []);

  // Hidden once decided (or while hydrating to prevent flash)
  if (state !== null) return null;

  const currentPath =
    typeof window !== "undefined" ? window.location.pathname : "/";

  return (
    <div
      role="region"
      aria-label={t("consent.bannerAriaLabel")}
      className="border-t border-border bg-background shadow-[0_-4px_12px_rgba(0,0,0,0.06)]"
    >
      <div className="container mx-auto max-w-6xl px-4 md:px-8 py-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <Shield
            className="w-5 h-5 text-primary flex-shrink-0 mt-0.5 hidden sm:block"
            aria-hidden
          />

          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground mb-0.5">
              {t("consent.bannerTitle")}
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("consent.bannerBody")}{" "}
              <Link
                href="/cookie-policy"
                className="text-primary underline hover:no-underline"
              >
                {t("consent.policyLink")}
              </Link>
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
            {onSettings && (
              <button
                onClick={onSettings}
                className="text-xs text-muted-foreground hover:text-foreground underline hover:no-underline"
              >
                {t("consent.settingsLink")}
              </button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => revokeAnalytics()}
            >
              {t("consent.rejectAnalytics")}
            </Button>
            <Button
              size="sm"
              className="h-8 text-xs font-semibold"
              onClick={() => grantAnalytics(currentPath)}
            >
              {t("consent.acceptAnalytics")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
