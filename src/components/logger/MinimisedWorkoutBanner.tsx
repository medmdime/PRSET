import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { IconChevronUp } from '@/components/ui/icons';
import { TimerRing } from '@/components/logger/TimerRing';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { useTimer } from '@/store/timer';

// I-001: the old 56-pt minimised banner is reduced to this mini row, rendered
// by `WorkoutOverlay` in its mini state (floating card 72 pt high above the
// tab bar). Board anatomy: ● title · chrono · ▲, plus the rest ring while a
// rest timer runs.
export function MiniWorkoutRow({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const workout = useActiveWorkout((s) => s.workout);
  // The header chrono keeps ticking here: same useChrono store subscription.
  const chrono = useChrono();
  const active = useTimer((s) => s.active);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  if (!workout) return null;
  const remainingS = active ? Math.max(0, Math.ceil((active.endsAt - nowMs) / 1000)) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('workout.banner.a11y', { title: workout.title, time: chrono })}
      style={styles.row}
      onPress={onPress}
    >
      <View style={[styles.dot, { backgroundColor: c.success }]} />
      <Text variant="headline" numberOfLines={1} style={styles.title}>
        {workout.title}
      </Text>
      {remainingS != null && active ? <TimerRing remainingS={remainingS} totalS={active.totalS} size={28} /> : null}
      <Text variant="num" tabular tone="t3">
        {chrono}
      </Text>
      <IconChevronUp size={16} color={c.t3} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, height: 72 },
  title: { flex: 1 },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
