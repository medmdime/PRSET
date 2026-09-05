import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { PREVIEW_DAYS, previewBars } from '@/domain/frequency-preview';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const CHART_H = 96;
const BAR_W = 22;
const BAR_R = 6;
/** Unfilled day stubs render at 22 % opacity (board 0.8). */
const DIMMED_OPACITY = 0.22;
/** Unfilled day stubs render as an 8 pt stub. */
const STUB_H = 8;

/** One preview bar: filled height for a ticked day, stub for the rest; springs on goal change. */
function PreviewBar({ filled }: { filled: boolean }) {
  const { c } = useTheme();
  const height = useSharedValue(filled ? CHART_H : STUB_H);
  const opacity = useSharedValue(filled ? 1 : DIMMED_OPACITY);
  useEffect(() => {
    height.set(withSpring(filled ? CHART_H : STUB_H, spring('snappy')));
    opacity.set(withSpring(filled ? 1 : DIMMED_OPACITY, spring('snappy')));
  }, [filled, height, opacity]);
  const animated = useAnimatedStyle(() => ({ height: height.get(), opacity: opacity.get() }));
  return <Animated.View style={[styles.bar, { backgroundColor: c.t1 }, animated]} />;
}

export function FrequencyPreview({ goal }: { goal: number }) {
  const { t } = useTranslation();
  const bars = previewBars(goal);
  return (
    <View style={styles.wrap}>
      <Text variant="micro" tone="t3">
        {t('onboarding.q.frequency.previewTitle')}
      </Text>
      <Card>
        <View
          style={styles.chart}
          accessibilityRole="image"
          accessibilityLabel={t('onboarding.q.frequency.a11y', { count: goal })}
        >
          {bars.map((filled, i) => (
            <View key={WEEKDAY_KEYS[i % PREVIEW_DAYS]} style={styles.column}>
              <View style={styles.barSlot}>
                <PreviewBar filled={filled} />
              </View>
              <Text variant="micro" tone="t3">
                {t(`weekdays.short.${WEEKDAY_KEYS[i % PREVIEW_DAYS]}`)}
              </Text>
            </View>
          ))}
        </View>
      </Card>
      <Text variant="caption" tone="t3">
        {t('onboarding.q.frequency.previewCaption', { count: goal })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  column: { flex: 1, alignItems: 'center', gap: space.xs },
  barSlot: { height: CHART_H, justifyContent: 'flex-end' },
  bar: { width: BAR_W, borderRadius: BAR_R },
});
