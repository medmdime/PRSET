import { createInstance } from 'i18next';

import en from '@/i18n/en.json';
import fr from '@/i18n/fr.json';

const MIN_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

// Dedicated instance so this pure module never imports expo-localization
// (kept testable under bun). Labels come from the `relative.*` dictionary.
const rt = createInstance();
void rt.init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: 'fr',
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
});

export function relativeDays(t: number, now: number = Date.now(), locale: 'fr' | 'en' = 'fr'): string {
  const days = Math.floor((now - t) / DAY_MS);
  if (days <= 0) return rt.t('relative.today', { lng: locale });
  if (days === 1) return rt.t('relative.yesterday', { lng: locale });
  if (days < 7) return rt.t('relative.daysAgo', { count: days, lng: locale });
  const weeks = Math.floor(days / 7);
  return rt.t('relative.weeksAgo', { count: weeks, lng: locale });
}

export function relativeAgo(t: number, now: number = Date.now(), locale: 'fr' | 'en' = 'fr'): string {
  const diff = now - t;
  const minutes = Math.floor(diff / MIN_MS);
  if (minutes < 1) return rt.t('relative.justNow', { lng: locale });
  if (minutes < 60) return rt.t('relative.minutesAgo', { count: minutes, lng: locale });
  const hours = Math.floor(diff / HOUR_MS);
  if (hours < 24) return rt.t('relative.hoursAgo', { count: hours, lng: locale });
  return relativeDays(t, now, locale);
}