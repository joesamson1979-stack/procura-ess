import { createContext, useContext, ReactNode, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Locale, localePath, htmlLang } from './locale';
import i18n from './i18n';

interface LocaleContextValue {
  locale: Locale;
  /** Navigate to the same page in a different locale. */
  switchLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  switchLocale: () => {},
});

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [location] = useLocation();

  // Keep i18next in sync with the active locale.
  useEffect(() => {
    if (i18n.language !== locale) i18n.changeLanguage(locale);
    document.documentElement.lang = htmlLang(locale);
  }, [locale]);

  function switchLocale(next: Locale) {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    // location is relative to the inner router's base (locale-stripped path)
    const newHref = localePath(location, next, base);
    window.location.href = newHref;
  }

  return (
    <LocaleContext.Provider value={{ locale, switchLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
