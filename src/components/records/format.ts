// All-records value + delta formatting (spec 03 §3.13, 05.2 d). Pure.
import { formatNumber, formatWeight, type WeightUnit } from '@/domain/calc';
import type { PrKind } from '@/domain/enums';

export type RecordLike = {
  kind: PrKind;
  value: number;
  weightKg: number | null;
  previousValue: number | null;
};

export type FormatLocale = 'fr' | 'en';

/** Display value of one current record: weight kinds in the user unit, reps kinds as a rep count. */
export function formatRecordValue(record: Pick<RecordLike, 'kind' | 'value'>, unit: WeightUnit, locale: FormatLocale = 'fr'): string {
  if (record.kind === 'reps_at_weight') {
    const n = formatNumber(record.value, locale, 0);
    return record.value === 1 ? `${n} rep` : `${n} reps`;
  }
  return formatWeight(record.value, unit, { locale });
}

/** Signed delta `value − previousValue` in the user unit; null when the record is the first one. */
export function formatRecordDelta(
  record: Pick<RecordLike, 'kind' | 'value' | 'previousValue'>,
  unit: WeightUnit,
  locale: FormatLocale = 'fr',
): string | null {
  if (record.previousValue == null) return null;
  const diff = record.value - record.previousValue;
  if (record.kind === 'reps_at_weight') {
    const n = formatNumber(diff, locale, 0);
    return diff === 1 ? `+${n} rep` : `+${n} reps`;
  }
  return `+${formatWeight(diff, unit, { locale })}`;
}
