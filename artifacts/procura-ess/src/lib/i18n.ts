import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

// Phase 1 — partial to full translations
import en from '@/locales/en';
import fi from '@/locales/fi';
import sv from '@/locales/sv';
import et from '@/locales/et';
import da from '@/locales/da';

// Phase 2 — pending translations (empty stubs; fall back to English entirely)
import de from '@/locales/de';
import fr from '@/locales/fr';
import it from '@/locales/it';
import es from '@/locales/es';
import pl from '@/locales/pl';
import ro from '@/locales/ro';
import nl from '@/locales/nl';
import cs from '@/locales/cs';
import pt from '@/locales/pt';

i18next.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    fi: { translation: fi },
    sv: { translation: sv },
    et: { translation: et },
    da: { translation: da },
    de: { translation: de },
    fr: { translation: fr },
    it: { translation: it },
    es: { translation: es },
    pl: { translation: pl },
    ro: { translation: ro },
    nl: { translation: nl },
    cs: { translation: cs },
    pt: { translation: pt },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  // Do not trigger Suspense — all resources are bundled synchronously.
  react: { useSuspense: false },
});

export default i18next;
