import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const MOCK_WEEKS = [2, 3, 4, 2, 3, 4, 3, 4];
const MAX = 7;

export function FrequencyPreview({ goal }: { goal: number }) {
  const { c } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.wrap}>
      <Text variant="micro" tone="t3">
        {t('onboarding.q.frequency.previewTitle')}
      </Text>
      <Card>
        <View
          style={styles.chart}
          accessibilityRole="image"
          accessibilityLabel={t('onboarding.q.frequency.previewLegend')}
        >
          {MOCK_WEEKS.map((v, i) => (
            <View
              key={i}
              style={[
                styles.bar,
                {
                  height: `${Math.round((v / MAX) * 100)}%`,
                  backgroundColor: v >= goal ? c.t1 : c.t4,
                  opacity: v >= goal ? 1 : 0.4,
                },
              ]}
            />
          ))}
          <View style={[styles.goalLine, { bottom: `${Math.round((goal / MAX) * 100)}%`, borderColor: c.t3 }]} />
        </View>
      </Card>
      <Text variant="caption" tone="t3">
        {t('onboarding.q.frequency.previewLegend')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  chart: { height: 120, flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, position: 'relative' },
  bar: { flex: 1, borderRadius: 4 },
  goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed' },
});
