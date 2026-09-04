import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { TimerRing } from '@/components/logger/TimerRing';
import { formatChrono } from '@/domain/calc';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { EASE_OUT, duration } from '@/theme/motion';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useTimer, useTimerRemaining } from '@/store/timer';
import { RestQuickSetSheet, type RestQuickSetHandle } from '@/components/logger/RestQuickSetSheet';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

export function RestTimerBanner() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { c } = useTheme();
  const active = useTimer((s) => s.active);
  const adjust = useTimer((s) => s.adjust);
  const skip = useTimer((s) => s.skip);
  const onEnded = useTimer((s) => s.onEnded);
  const remaining = useTimerRemaining();
  const sheetRef = useRef<RestQuickSetHandle>(null);
  const endedRef = useRef(false);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const customs = useMemo(() => (custom as unknown as typeof exercises.$inferSelect[]) ?? [], [custom]);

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

  const view = useMemo(() => {
    if (!active) return null;
    try {
      return resolveExercise(active.exerciseId, customs, locale);
    } catch {
      return null;
    }
  }, [active, customs, locale]);

  const label = useMemo(() => {
    if (!active) return '';
    const exercise = view?.name ?? active.exerciseId;
    return t('workout.timer.context', { exercise, n: active.setNumber });
  }, [view, active, t]);

  const remainingText = useMemo(() => {
    if (!active) return '';
    if (remaining != null) return formatChrono(remaining);
    return formatChrono(active.totalS);
  }, [remaining, active]);

  return (
    <>
      {active ? (
        <Animated.View
          entering={FadeIn.duration(duration.fast).easing(EASE_OUT)}
          exiting={FadeOut.duration(duration.fast).easing(EASE_OUT)}
          layout={LinearTransition.springify().dampingRatio(1).duration(duration.slow)}
          style={[styles.card, { backgroundColor: c.s2, borderColor: c.line, marginBottom: 4 }]}
        >
          <View style={styles.row}>
            <TimerRing remainingS={remaining ?? 0} totalS={active.totalS} size={40} />
            <View style={styles.middle}>
              <Text variant="microSm" tone="t3" numberOfLines={1}>
                {label}
              </Text>
              <Pressable
                onPress={() => sheetRef.current?.present()}
                accessibilityLabel={t('workout.timer.remainingA11y', { time: remainingText })}
              >
                <Text variant="timer" tabular>
                  {remainingText}
                </Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('workout.timer.minus15')}
              onPress={() => {
                haptics.medium();
                adjust(-15);
              }}
              style={[styles.action, { backgroundColor: c.s1 }]}
            >
              <Text variant="labelSm">{t('workout.timer.minus15')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('workout.timer.plus15')}
              onPress={() => {
                haptics.medium();
                adjust(15);
              }}
              style={[styles.action, { backgroundColor: c.s1 }]}
            >
              <Text variant="labelSm">{t('workout.timer.plus15')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('workout.timer.skip')}
              onPress={() => {
                haptics.rigid();
                skip();
              }}
              style={[styles.action, { backgroundColor: c.s1 }]}
            >
              <Text variant="labelSm">{t('workout.timer.skip')}</Text>
            </Pressable>
          </View>
        </Animated.View>
      ) : null}
      {active ? (
        <RestQuickSetSheet ref={sheetRef} workoutExerciseId={active.workoutExerciseId} exerciseId={active.exerciseId} currentTotal={active.totalS} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: space.md,
    marginTop: 0,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.s10,
  },
  middle: { flex: 1, minWidth: 0, gap: space.xxs },
  action: {
    height: 32,
    borderRadius: radius.pillSm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.s10,
  },
});
