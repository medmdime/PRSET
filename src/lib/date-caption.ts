import { formatDistanceToNowStrict } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import type { TFunction } from 'i18next';

import type { AppLocale } from './locale';

const DAY_MS = 86_400_000;

/** « aujourd'hui » for today, else « il y a {{time}} » (common.ago) with the date-fns locale. */
export function dateCaption(ts: number, locale: AppLocale, t: TFunction): string {
  if (Date.now() - ts < DAY_MS) return t('common.today');
  const time = formatDistanceToNowStrict(new Date(ts), { locale: locale === 'en' ? enUS : fr });
  return t('common.ago', { time });
}