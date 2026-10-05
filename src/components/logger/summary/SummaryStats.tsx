import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { IconTrophy } from '@/components/ui/icons';
import { formatChrono, formatWeight, type WeightUnit } from '@/domain/calc';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export function SummaryStats({ durationS, volumeKg, recordCount, unit }: { durationS: number; volumeKg: number; recordCount: number; unit: WeightUnit }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  return (
    <Card material="chrome" style={styles.stats}>
      <View style={styles.col}>
        {/* One line, shrinking to fit: a 3 h session (« 3:28:13 ») used to break in the middle of the seconds. */}
        <Text variant="numLg" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.value}>
          {formatChrono(durationS)}
        </Text>
        {/* G-068: labels stay on one line (autoshrink) so "RECORDS BATTUS"
            never wraps to two lines while its neighbours stay on one. */}
        <Text variant="micro" tone="t3" style={styles.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {t('workout.summary.duration')}
        </Text>
      </View>
      <View style={styles.col}>
        <Text variant="numLg" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.value}>
          {formatWeight(volumeKg, unit, { tonnes: true })}
        </Text>
        <Text variant="micro" tone="t3" style={styles.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {t('workout.summary.volume')}
        </Text>
      </View>
      <View style={styles.col}>
        <View style={styles.records}>
          <IconTrophy size={24} color={c.record} />
          <Text variant="numLg" tabular numberOfLines={1} style={styles.value}>
            {recordCount}
          </Text>
        </View>
        <Text variant="micro" tone="t3" style={styles.label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {t('workout.summary.records')}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', justifyContent: 'space-around', padding: space.lg, gap: space.sm },
  col: { flex: 1, alignItems: 'center', gap: space.xs },
  value: { textAlign: 'center' },
  records: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s6 },
  label: { textAlign: 'center' },
});
