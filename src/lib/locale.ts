// Locale helpers (F-006 §12) — single place deciding 'fr' | 'en'.
// `getLocale()` for plain modules, `useLocale()` for components.

import { useTranslation } from 'react-i18next';

import i18n from '@/i18n';

export type AppLocale = 'fr' | 'en';

function coerce(lang: string | undefined): AppLocale {
  return lang === 'en' ? 'en' : 'fr';
}

/** Non-hook accessor for stores, repos and utils. */
export function getLocale(): AppLocale {
  return coerce(i18n.language);
}

/** Hook version — re-renders when the language changes. */
export function useLocale(): AppLocale {
  const { i18n: inst } = useTranslation();
  return coerce(inst.language);
}
