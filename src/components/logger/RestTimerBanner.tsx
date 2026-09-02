import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { TimerRing } from '@/components/logger/TimerRing';
import { formatChrono } from '@/domain/calc';
import { resolveExercise } from '@/catalog/index';
import { haptics } from '@/lib/haptics';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { useTimer, useTimerRemaining } from '@/store/timer';
import { RestQuickSetSheet, type RestQuickSetHandle } from '@/components/logger/RestQuickSetSheet';

export function RestTimerBanner() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const active = useTimer((s) => s.active);
  const adjust = useTimer((s) => s.adjust);
  const skip = useTimer((s) => s.skip);
  const onEnded = useTimer((s) => s.onEnded);
  const remaining = useTimerRemaining();
  const height = useSharedValue(active ? 64 : 0);
  const opacity = useSharedValue(active ? 1 : 0);
  const scale = useSharedValue(active ? 1 : 0.96);
  const sheetRef = useRef<RestQuickSetHandle>(null);
  const endedRef = useRef(false);

  useEffect(() => {
    height.set(withSpring(active ? 64 : 0, spring('sheet')));
    opacity.set(withSpring(active ? 1 : 0, spring('sheet')));
    scale.set(withSpring(active ? 1 : 0.96, spring('sheet')));
  }, [active, height, opacity, scale]);

  useEffect(() => {
    if (remaining === 0 && active && !endedRef.current) {
      endedRef.current = true;
      haptics.medium();
      const timer = setTimeout(() => {
        void onEnded();
        endedRef.current = false;
      }, 450);
      return () => clearTimeout(timer);
    }
    if (remaining !== 0) endedRef.current = false;
  }, [remaining, active, onEnded]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: height.get(),
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
    overflow: 'hidden' as const,
  }));

  const view = useMemo(() => {
    if (!active) return null;
    try {
      return resolveExercise(active.exerciseId, [], 'fr');
    } catch {
      return null;
    }
  }, [active]);

  const label = useMemo(() => {
    if (!active) return '';
    if (view) return `${view.name} · série ${active.setNumber}`;
    return `série ${active.setNumber}`;
  }, [view, active]);

  const remainingText = useMemo(() => {
    if (!active) return '';
    if (remaining != null) return formatChrono(remaining);
    // eslint-disable-next-line react-hooks/purity
    return formatChrono(Math.max(0, Math.ceil((active.endsAt - Date.now()) / 1000)));
  }, [remaining, active]);

  if (!active) {
    return <Animated.View style={[styles.slot, animatedStyle, { backgroundColor: c.s2, borderColor: c.line }]} />;
  }

  return (
    <>
      <Animated.View style={[styles.container, animatedStyle, { backgroundColor: c.s2, borderColor: c.line }]}>
        <TimerRing remainingS={remaining ?? 0} totalS={active.totalS} size={40} />
        <Pressable onPress={() => sheetRef.current?.present()} accessibilityLabel={t('workout.timer.remainingA11y', { time: remainingText })}>
          <Text variant="num" tabular>
            {remainingText}
          </Text>
        </Pressable>
        <Text variant="caption" tone="t3" style={{ flex: 1 }} numberOfLines={1}>
          {label}
        </Text>
        <Button title={t('workout.timer.minus15')} variant="ghost" size="sm" onPress={() => adjust(-15)} style={styles.btn} />
        <Button title={t('workout.timer.plus15')} variant="ghost" size="sm" onPress={() => adjust(15)} style={styles.btn} />
        <Button title={t('workout.timer.skip')} variant="ghost" size="sm" onPress={() => skip()} style={styles.btn} />
      </Animated.View>
      <RestQuickSetSheet ref={sheetRef} workoutExerciseId={active.workoutExerciseId} exerciseId={active.exerciseId} currentTotal={active.totalS} />
    </>
  );
}

const styles = StyleSheet.create({
  slot: { height: 0, borderBottomWidth: StyleSheet.hairlineWidth },
  container: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  btn: { minWidth: 56 },
});
