// Strava activity description builder (spec 16.3 — "la description est le produit").
// Pure: no RN imports, no i18n hook. FR/EN labels are local tables — same
// precedent as `formatDurationHuman` in `domain/calc.ts` (a Strava payload,
// not app UI); the `strava.volume/sets/records/others/viaPrset` dict keys
// mirror them for UI use.

import type { MeasureType, PrKind } from '@/domain/enums';
import {
  formatChrono,
  formatDurationHuman,
  formatNumber,
  formatWeight,
  type WeightUnit,
} from '@/domain/calc';

export interface DescriptionRecord {
  exerciseName: string;
  kind: PrKind;
  /** kg for max_weight / e1rm / session_volume, reps for reps_at_weight. */
  value: number;
  /** Weight tier for reps_at_weight. */
  weightKg?: number;
}

export interface DescriptionExercise {
  name: string;
  workingSets: number;
  /** Heaviest completed working set (added weight for bodyweight). Null when none. */
  topWeightKg: number | null;
  /** Longest completed working set, for duration/cardio exercises. */
  topDurationS?: number | null;
  measureType: MeasureType;
}

export interface DescriptionInput {
  title: string;
  durationS: number;
  volumeKg: number;
  setCount: number;
  records: DescriptionRecord[];
  exercises: DescriptionExercise[];
}

type Locale = 'fr' | 'en';

const LABELS: Record<Locale, { volume: string; sets: string; records: string; others: (n: number) => string; via: string }> = {
  fr: {
    volume: 'Volume',
    sets: 'Séries',
    records: 'Records',
    others: (n) => `+ ${formatNumber(n, 'fr', 0)} autres`,
    via: 'via PRSET',
  },
  en: {
    volume: 'Volume',
    sets: 'Sets',
    records: 'Records',
    others: (n) => `+ ${formatNumber(n, 'en', 0)} more`,
    via: 'via PRSET',
  },
};

/** Short kind label appended after 🏆 on the exercise line (spec 16.3). */
function kindLabel(kind: PrKind): string {
  switch (kind) {
    case 'max_weight':
      return '1RM';
    case 'e1rm':
      return '1RM';
    case 'session_volume':
      return 'Volume';
    case 'reps_at_weight':
      return 'Reps';
  }
}

function formatRecordValue(r: DescriptionRecord, unit: WeightUnit, locale: Locale): string {
  if (r.kind === 'reps_at_weight') {
    const reps = `${formatNumber(r.value, locale, 0)} reps`;
    return r.weightKg != null ? `${reps} @ ${formatWeight(r.weightKg, unit, { locale })}` : reps;
  }
  return formatWeight(r.value, unit, { locale });
}

/** Right-hand side of the `N × …` exercise line: `82,5 kg`, `+20 kg`, `1:00`. */
function formatTopWeight(e: DescriptionExercise, unit: WeightUnit, locale: Locale): string {
  switch (e.measureType) {
    case 'weight_reps':
      return e.topWeightKg != null ? formatWeight(e.topWeightKg, unit, { locale }) : '—';
    case 'reps':
      return e.topWeightKg != null && e.topWeightKg > 0 ? `+${formatWeight(e.topWeightKg, unit, { locale })}` : '—';
    case 'assisted':
      return e.topWeightKg != null && e.topWeightKg > 0 ? `−${formatWeight(e.topWeightKg, unit, { locale })}` : '—';
    case 'duration':
    case 'cardio':
      return e.topDurationS != null ? formatChrono(e.topDurationS) : '—';
  }
}

/**
 * Build the Strava activity description (spec 16.3). Plain text: no URL, no
 * markdown. Records lead: exercises holding a record come first, then up to
 * 5 exercise lines, `+ N autres` beyond that. (spec §16.3)
 */
export function buildDescription(input: DescriptionInput, unit: WeightUnit, locale: Locale): string {
  const labels = LABELS[locale];
  const lines: string[] = [];
  lines.push(`${input.title} · ${formatDurationHuman(input.durationS, locale)}`);
  lines.push('');
  lines.push(`${labels.volume.padEnd(7)}   ${formatWeight(input.volumeKg, unit, { locale })}`);
  lines.push(`${labels.sets.padEnd(7)}   ${formatNumber(input.setCount, locale, 0)}`);
  if (input.records.length > 0) {
    lines.push(`${labels.records.padEnd(7)}   ${formatNumber(input.records.length, locale, 0)} 🏆`);
  }
  lines.push('');

  const recordByExercise = new Map<string, DescriptionRecord>();
  for (const r of input.records) {
    if (!recordByExercise.has(r.exerciseName)) recordByExercise.set(r.exerciseName, r);
  }
  const ranked = [...input.exercises].sort((a, b) => {
    const ra = recordByExercise.has(a.name) ? 0 : 1;
    const rb = recordByExercise.has(b.name) ? 0 : 1;
    return ra - rb;
  });
  const shown = ranked.slice(0, 5);
  const nameWidth = Math.max(0, ...shown.map((e) => e.name.length));
  for (const e of shown) {
    let line = `${e.name.padEnd(nameWidth)}  ${formatNumber(e.workingSets, locale, 0)} × ${formatTopWeight(e, unit, locale)}`;
    const rec = recordByExercise.get(e.name);
    if (rec) line += `   🏆 ${kindLabel(rec.kind)} ${formatRecordValue(rec, unit, locale)}`;
    lines.push(line);
  }
  if (ranked.length > shown.length) lines.push(labels.others(ranked.length - shown.length));
  lines.push('');
  lines.push(labels.via);
  return lines.join('\n');
}
