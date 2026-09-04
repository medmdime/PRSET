import React from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { formatRecordDelta, formatRecordValue } from '@/domain/records';
import type { PrKind } from '@/domain/enums';
import type { WeightUnit } from '@/domain/calc';
import { space } from '@/theme/tokens';

export interface SummaryRecordItem {
  exerciseId: string;
  exerciseName: string;
  kind: PrKind;
  value: number;
  /** best before this workout; null on a first record → no delta shown */
  previous: number | null;
}

export function SummaryRecords({ items, unit }: { items: SummaryRecordItem[]; unit: WeightUnit }) {
  const { t } = useTranslation();
  if (items.length === 0) return null;
  return (
    <Card style={styles.card}>
      {items.map((r) => {
        const delta = formatRecordDelta(r.kind, r.value, r.previous, unit);
        return (
          <Text key={`${r.exerciseId}:${r.kind}`} variant="caption">
            {t('workoutDetail.recordLine', { exercise: r.exerciseName, kind: t(`records.kind.${r.kind}`), value: formatRecordValue(r.kind, r.value, unit) })}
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
