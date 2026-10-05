import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TimerRing } from '@/components/logger/TimerRing';
import { Text } from '@/components/ui/Text';
import { SESSION_BAR_HEIGHT } from '@/domain/session-sheet';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { useTimer } from '@/store/timer';
import { ids } from '@/testing/ids';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * What the session sheet shows while it is docked on the tab bar: the workout
 * title over its elapsed time on the left, and the rest ring on the right
 * while a rest timer runs. The middle of its lower edge stays empty: the
 * centre disc of the tab bar rises into it. Tapping the bar opens the sheet;
 * dragging it is handled by the sheet.
 */
export function DockedSessionBar({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const title = useActiveWorkout((s) => s.workout?.title ?? '');
  const chrono = useChrono();
  const rest = useTimer((s) => s.active);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // The ring needs a tick only while a rest timer runs.
  useEffect(() => {
    if (!rest) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [rest]);

  const remainingS = rest ? Math.max(0, Math.ceil((rest.endsAt - nowMs) / 1000)) : null;

  return (
    <Pressable
      testID={ids.session.bar}
      accessibilityRole="button"
      accessibilityLabel={t('workout.banner.a11y', { title, time: chrono })}
      onPress={onPress}
      style={styles.bar}
    >
      <View style={styles.lead}>
        <View style={[styles.dot, { backgroundColor: c.success }]} />
      </View>
      <View style={styles.label}>
        <Text variant="headline" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="caption" tabular tone="t3">
          {chrono}
        </Text>
      </View>
      {remainingS != null && rest ? <TimerRing remainingS={remainingS} totalS={rest.totalS} size={28} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Same columns as the session header (✕ 40 · gap 10 · title): the title
  // holds its place while the docked bar and the header cross-fade.
  bar: { height: SESSION_BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: space.s10, paddingHorizontal: space.lg, paddingTop: space.lg },
  lead: { width: 40, alignItems: 'center' },
  label: { flex: 1, minWidth: 0 },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
