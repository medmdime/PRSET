// Words for the routine summaries: the figures come from
// `src/domain/routine-summary.ts`, the words from i18n. Shared by the routine
// card, the routine preview, the program page and the editor.

import type { TFunction } from 'i18next';

import type { WeightUnit } from '@/domain/calc';
import type { MeasureType, SetType } from '@/domain/enums';
import { summarizeSets, targetParts, type TargetKind, type TargetSetLike } from '@/domain/routine-summary';

const SEP = ' · ';

const worded = (t: TFunction, main: string, kind: TargetKind): string => (kind === 'reps' ? t('routines.summary.reps', { value: main }) : main);

/** « 1 échauffement + 3 séries · 8–12 reps » for one exercise of a routine. */
export function setsSummaryText(t: TFunction, sets: TargetSetLike[], measureType: MeasureType, locale: 'fr' | 'en'): string {
  const s = summarizeSets(sets, measureType, locale);
  const work = t('routines.summary.sets', { count: s.work });
  const warmups = t('routines.summary.warmups', { count: s.warmups });
  const counts = s.warmups === 0 ? work : s.work === 0 ? warmups : t('routines.summary.warmupsPlusSets', { warmups, sets: work });
  return s.range == null ? counts : `${counts}${SEP}${worded(t, s.range, s.kind)}`;
}

/** « 8–12 reps · 80 kg · RPE 8 » for one set; « Cible libre » when it has no target. */
export function targetText(t: TFunction, set: TargetSetLike, measureType: MeasureType, unit: WeightUnit, locale: 'fr' | 'en'): string {
  const p = targetParts(set, measureType, unit, locale);
  const parts = [...(p.main != null ? [worded(t, p.main, p.kind)] : []), ...p.extras];
  return parts.length > 0 ? parts.join(SEP) : t('routines.summary.noTarget');
}

/** « 5 exercices · 18 séries » for a whole routine. */
export function routineCountsText(t: TFunction, exerciseCount: number, setCount: number): string {
  return `${t('routines.programs.exerciseCount', { count: exerciseCount })}${SEP}${t('routines.summary.sets', { count: setCount })}`;
}

/**
 * The label of each set in reading order: warm-ups read « Échauffement »,
 * the others are numbered among themselves (« Série 1 », « Série 2 »…) and
 * name their type when it is not the normal one (« Série 3 · Échec »).
 */
export function setLabels(t: TFunction, sets: { setType?: string | null }[]): string[] {
  let n = 0;
  return sets.map((s) => {
    const type = (s.setType ?? 'N') as SetType;
    if (type === 'W') return t('setTypes.W');
    n += 1;
    const numbered = t('routines.summary.setN', { n });
    return type === 'N' ? numbered : `${numbered}${SEP}${t(`setTypes.${type}`)}`;
  });
}
