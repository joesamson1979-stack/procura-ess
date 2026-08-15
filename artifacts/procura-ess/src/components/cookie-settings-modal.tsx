/**
 * cookie-settings-modal.tsx — Cookie / analytics preference panel.
 *
 * Accessible from:
 *   • "Cookie settings" button inside the consent banner
 *   • "Manage preferences" link in the public footer
 *
 * Necessary cookies are always-on and cannot be toggled.
 * Analytics can be toggled independently; state is persisted via analytics.ts.
 */
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { X, Lock, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  grantAnalytics,
  revokeAnalytics,
  getConsentState,
  subscribeToConsent,
  type ConsentState,
} from "@/lib/analytics";

interface CookieSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function CookieSettingsModal({ open, onClose }: CookieSettingsModalProps) {
  const { t } = useTranslation();
  const [consentState, setConsentState] = useState<ConsentState>(getConsentState);
  const [analyticsOn, setAnalyticsOn] = useState(consentState === "granted");

  useEffect(() => {
    return subscribeToConsent(s => {
      setConsentState(s);
      setAnalyticsOn(s === "granted");
    });
  }, []);

  // Keep toggle in sync with external consent changes
  useEffect(() => {
    setAnalyticsOn(consentState === "granted");
  }, [consentState]);

  if (!open) return null;

  function save() {
    const path =
      typeof window !== "undefined" ? window.location.pathname : "/";
    if (analyticsOn) grantAnalytics(path);
    else revokeAnalytics();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t("consent.settingsTitle")}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden
      />

      {/* Panel */}
      <div className="relative w-full sm:max-w-lg bg-background border border-border rounded-t-2xl sm:rounded-2xl shadow-xl p-6 space-y-5 max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-lg text-foreground">
            {t("consent.settingsTitle")}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground rounded-md transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          {t("consent.settingsIntro")}
        </p>

        {/* Necessary — always on */}
        <div className="flex items-start gap-4 p-4 border border-border rounded-xl bg-muted/30">
          <Lock
            className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5"
            aria-hidden
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">
                {t("consent.necessary.label")}
              </p>
              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full whitespace-nowrap">
                {t("consent.alwaysOn")}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {t("consent.necessary.desc")}
            </p>
          </div>
        </div>

        {/* Analytics — user-controlled */}
        <div
          className={`flex items-start gap-4 p-4 border rounded-xl transition-colors ${
            analyticsOn
              ? "border-primary bg-primary/5"
              : "border-border bg-muted/30"
          }`}
        >
          <BarChart3
            className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5"
            aria-hidden
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">
                {t("consent.analytics.label")}
              </p>
              {/* Toggle switch */}
              <button
                role="switch"
                aria-checked={analyticsOn}
                onClick={() => setAnalyticsOn(v => !v)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  analyticsOn
                    ? "bg-primary"
                    : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    analyticsOn ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {t("consent.analytics.desc")}
            </p>
          </div>
        </div>

        {/* Withdraw note */}
        <p className="text-xs text-muted-foreground leading-relaxed">
          {t("consent.withdrawNote")}{" "}
          <Link
            href="/cookie-policy"
            onClick={onClose}
            className="text-primary underline hover:no-underline"
          >
            {t("consent.policyLink")}
          </Link>
        </p>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <Button className="flex-1 font-semibold" onClick={save}>
            {t("consent.savePreferences")}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {t("consent.cancel")}
          </Button>
        </div>
      </div>
    </div>
  );
}
