/**
 * analytics-context.tsx — React context bridge for analytics consent state.
 *
 * Wrap the app with <AnalyticsProvider> so any component can read the current
 * consent state via useAnalyticsConsent() without prop-drilling.
 */
import { createContext, useContext, useEffect, useState } from "react";
import {
  getConsentState,
  subscribeToConsent,
  type ConsentState,
} from "@/lib/analytics";

interface AnalyticsContextValue {
  consentState: ConsentState;
}

const AnalyticsContext = createContext<AnalyticsContextValue>({ consentState: null });

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const [consentState, setConsentState] = useState<ConsentState>(getConsentState);

  useEffect(() => {
    // Hydrate in case initAnalytics() was called before React mounted
    setConsentState(getConsentState());
    return subscribeToConsent(setConsentState);
  }, []);

  return (
    <AnalyticsContext.Provider value={{ consentState }}>
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalyticsConsent(): AnalyticsContextValue {
  return useContext(AnalyticsContext);
}
