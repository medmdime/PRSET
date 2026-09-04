import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const MOCK_WEEKS = [2, 3, 4, 2, 3, 4, 3, 4];
const MAX = 7;
const CHART_H = 120;

/** One preview bar: height springs in on mount, opacity dims below the goal. */
function PreviewBar({ value, dimmed }: { value: number; dimmed: boolean }) {
  const { c } = useTheme();
  const height = useSharedValue(0);
  const opacity = useSharedValue(dimmed ? 0.4 : 1);
  useEffect(() => {
    height.set(withSpring((value / MAX) * CHART_H, spring('snappy')));
    opacity.set(withSpring(dimmed ? 0.4 : 1, spring('snappy')));
  }, [value, dimmed, height, opacity]);
  const animated = useAnimatedStyle(() => ({ height: height.get(), opacity: opacity.get() }));
  return <Animated.View style={[styles.bar, { backgroundColor: c.t1 }, animated]} />;
}

export function FrequencyPreview({ goal }: { goal: number }) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const goalSv = useSharedValue(goal);
  useEffect(() => {
    goalSv.set(withSpring(goal, spring('snappy')));
  }, [goal, goalSv]);
  const goalStyle = useAnimatedStyle(() => ({ bottom: (goalSv.get() / MAX) * CHART_H }));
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
          {MOCK_WEEKS.map((v, i) => (
            <PreviewBar key={i} value={v} dimmed={v < goal} />
          ))}
          <Animated.View style={[styles.goalLine, { borderColor: c.t3 }, goalStyle]} />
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
  chart: { height: CHART_H, flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, position: 'relative' },
  bar: { flex: 1, borderRadius: radius.xs },
  goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed' },
});
