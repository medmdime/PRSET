import React from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { formatRecordDelta, formatRecordValue } from '@/domain/records';
import type { PrKind } from '@/domain/enums';
import type { WeightUnit } from '@/domain/calc';
import { formatWeight } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

export interface SummaryRecordItem {
  exerciseId: string;
  exerciseName: string;
  kind: PrKind;
  value: number;
  /** best before this workout; null on a first record → no delta shown */
  previous: number | null;
  /** tier for reps_at_weight (null for the other kinds) */
  weightKg: number | null;
}

export function SummaryRecords({ items, unit }: { items: SummaryRecordItem[]; unit: WeightUnit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  if (items.length === 0) return null;
  return (
    <Card material="chrome" style={styles.card}>
      {items.map((r) => {
        const delta = formatRecordDelta(r.kind, r.value, r.previous, unit);
        // Same fix as G-066 on the detail screen: reps_at_weight labels
        // interpolate the tier ("Reps @ {{weight}}"), never the raw key.
        const kindLabel =
          r.kind === 'reps_at_weight' && r.weightKg != null
            ? t('records.kind.reps_at_weight', { weight: formatWeight(r.weightKg, unit, { locale }) })
            : t(`records.kind.${r.kind}`);
        return (
          <Text key={`${r.exerciseId}:${r.kind}`} variant="caption">
            {t('workoutDetail.recordLine', { exercise: r.exerciseName, kind: kindLabel, value: formatRecordValue(r.kind, r.value, unit) })}
            {delta != null ? ` (${t('workoutDetail.recordDelta', { delta })})` : null}
          </Text>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.xs, padding: space.md },
});
