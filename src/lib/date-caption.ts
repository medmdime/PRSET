import { format, formatDistanceToNowStrict } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import type { TFunction } from 'i18next';

import type { AppLocale } from './locale';

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

/**
 * Caption under a workout title: « aujourd'hui » for today,
 * « il y a {{time}} » (common.ago) within 7 days, else the short
 * date « 10 août » (d MMM, spec 02 §1.1).
 */
export function dateCaption(ts: number, locale: AppLocale, t: TFunction): string {
  if (Date.now() - ts < DAY_MS) return t('common.today');
  if (Date.now() - ts >= WEEK_MS) return format(new Date(ts), 'd MMM', { locale: locale === 'en' ? enUS : fr });
  const time = formatDistanceToNowStrict(new Date(ts), { locale: locale === 'en' ? enUS : fr });
  return t('common.ago', { time });
}