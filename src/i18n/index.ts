// i18n — French is the reference language (spec 00 §2: "FR impeccable dès le jour 1").
// English is the second language. Keys are grouped by screen; never hard-code
// user-facing strings in components.

import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './en.json';
import fr from './fr.json';

export const resources = { fr: { translation: fr }, en: { translation: en } } as const;
export type Locale = keyof typeof resources;

const i18n = createInstance();

export function deviceLocale(): Locale {
  const code = getLocales()[0]?.languageCode ?? 'fr';
  return code === 'en' ? 'en' : 'fr';
}

export function initI18n(language: 'system' | Locale) {
  const lng = language === 'system' ? deviceLocale() : language;
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng,
      fallbackLng: 'fr',
      interpolation: { escapeValue: false },
      returnNull: false,
    });
  } else if (i18n.language !== lng) {
    void i18n.changeLanguage(lng);
  }
  return i18n;
}

export default i18n;
