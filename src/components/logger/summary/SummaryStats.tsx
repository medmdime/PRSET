import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { formatChrono, formatWeight, type WeightUnit } from '@/domain/calc';
import { space } from '@/theme/tokens';

export function SummaryStats({ durationS, volumeKg, recordCount, unit }: { durationS: number; volumeKg: number; recordCount: number; unit: WeightUnit }) {
  const { t } = useTranslation();
  return (
    <Card style={styles.stats}>
      <View style={styles.col}>
        <Text variant="numLg" tabular>
          {formatChrono(durationS)}
        </Text>
        <Text variant="micro" tone="t3">
          {t('workout.summary.duration')}
        </Text>
      </View>
      <View style={styles.col}>
        <Text variant="numLg" tabular>
          {formatWeight(volumeKg, unit, { tonnes: true })}
        </Text>
        <Text variant="micro" tone="t3">
          {t('workout.summary.volume')}
        </Text>
      </View>
      <View style={styles.col}>
        <Text variant="numLg" tabular>
          🏆 {recordCount}
        </Text>
        <Text variant="micro" tone="t3">
          {t('workout.summary.records')}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', justifyContent: 'space-around', padding: space.lg },
  col: { alignItems: 'center', gap: space.xs },
});
