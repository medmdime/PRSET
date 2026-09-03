import React from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { formatRecordValue } from '@/domain/records';
import type { PrKind } from '@/domain/enums';
import type { WeightUnit } from '@/domain/calc';

export interface SummaryRecordItem {
  exerciseId: string;
  exerciseName: string;
  kind: PrKind;
  value: number;
}

export function SummaryRecords({ items, unit }: { items: SummaryRecordItem[]; unit: WeightUnit }) {
  const { t } = useTranslation();
  if (items.length === 0) return null;
  return (
    <Card style={styles.card}>
      {items.map((r) => (
        <Text key={`${r.exerciseId}:${r.kind}`} variant="caption">
          🏆 {r.exerciseName} · {t(`records.kind.${r.kind}`)} {formatRecordValue(r.kind, r.value, unit)}
        </Text>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, padding: 12 },
});
