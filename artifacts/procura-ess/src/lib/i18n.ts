import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/locales/en';
import fi from '@/locales/fi';
import sv from '@/locales/sv';
import et from '@/locales/et';
import da from '@/locales/da';

i18next.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    fi: { translation: fi },
    sv: { translation: sv },
    et: { translation: et },
    da: { translation: da },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  // Do not trigger Suspense — all resources are bundled synchronously.
  react: { useSuspense: false },
});

export default i18next;
