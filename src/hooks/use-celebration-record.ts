import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { listRecords } from '@/db/repo/records';
import { formatNumber, formatWeight, type WeightUnit } from '@/domain/calc';
import { formatRecordValue } from '@/domain/records';
import type { AppLocale } from '@/lib/locale';

type CelebrationRecord = NonNullable<ReturnType<typeof listRecords>[number]>;

// F-010 §3: celebration record maths (value, delta vs previous, custom name)
// extracted from the celebration route into a pure-ish hook.
export function useCelebrationRecord(first: CelebrationRecord, customs: { id: string }[], locale: AppLocale, unit: WeightUnit) {
  const { t } = useTranslation();
  return useMemo(() => {
    const nameOf = (id: string) => {
      try {
        return resolveExercise(id, customs as never, locale)?.name ?? id;
      } catch {
        return id;
      }
    };
    const kindLabel = t(`records.kind.${first.kind}`);
    const valueText = first.kind === 'reps_at_weight' && first.weightKg != null
      ? `${formatRecordValue(first.kind, first.value, unit)} @ ${formatWeight(first.weightKg, unit)}`
      : formatRecordValue(first.kind as never, first.value, unit);
    const deltaVal = first.previousValue != null ? first.value - first.previousValue : null;
    const prevSame = (() => {
      try {
        const older = listRecords(db, { exerciseId: first.exerciseId, kind: first.kind as never }).filter((r) => r.achievedAt < first.achievedAt);
        return older.length > 0 ? older[0] : null;
      } catch {
        return null;
      }
    })();
    // celebration.delta already embeds the "+{{delta}}" pattern of workoutDetail.recordDelta:
    // passing a signed value here would render "++". Raw (unsigned) delta, single render.
    const rawDelta = deltaVal != null ? (first.kind === 'reps_at_weight' ? `${formatNumber(deltaVal, 'fr', 0)} rep${deltaVal > 1 ? 's' : ''}` : formatWeight(deltaVal, unit)) : null;
    const deltaLine = rawDelta != null && prevSame
      ? t('workout.celebration.delta', { kind: kindLabel, delta: rawDelta, date: format(new Date(prevSame.achievedAt), 'd MMM yyyy', { locale: locale === 'en' ? enUS : fr }) })
      : t('workout.celebration.first', { kind: kindLabel });
    return { name: nameOf(first.exerciseId), valueText, deltaLine, kindLabel, nameOf };
  }, [first, customs, locale, unit, t]);
}