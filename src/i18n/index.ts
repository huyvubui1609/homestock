import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import vi from './locales/vi.json';

export const resources = {
  vi: {
    translation: vi,
  },
} as const;

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'vi',
    supportedLngs: ['vi'],
    initAsync: false,
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
