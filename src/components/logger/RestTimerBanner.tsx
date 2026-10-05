import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { TimerRing } from '@/components/logger/TimerRing';
import { formatChrono } from '@/domain/calc';
import { resolveExercise } from '@/catalog/index';
import { exercises } from '@/db/schema';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { EASE_OUT, duration } from '@/theme/motion';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useTimer, useTimerRemaining } from '@/store/timer';
import { RestQuickSetSheet, type RestQuickSetHandle } from '@/components/logger/RestQuickSetSheet';

/** Height the banner takes above the end of the list, margin included: the list pads its end by this while a rest runs. */
export const REST_BANNER_SPACE = 76;

// Built once (layout-animation builders are not cheap to make on every render).
const BANNER_IN = FadeInDown.duration(duration.base).easing(EASE_OUT);
const BANNER_OUT = FadeOut.duration(duration.fast).easing(EASE_OUT);

/**
 * The running rest: ring, time left, −15 / +15 / skip. It floats over the end
 * of the exercise list (placed by `LoggerExerciseList`), so it stays in view
 * wherever the list is scrolled and never pushes the row that was just validated.
 */
export function RestTimerBanner({ custom }: { custom: typeof exercises.$inferSelect[] }) {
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
  // I-006 item 3: no per-banner live query — the custom-exercise rows are
  // queried once in the logger screen and passed down through the list.
  const customs = useMemo(() => custom ?? [], [custom]);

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
          entering={BANNER_IN}
          exiting={BANNER_OUT}
          // Opaque: the list scrolls underneath.
          style={[styles.card, { backgroundColor: c.sheet, borderColor: c.line }]}
        >
          <View style={styles.row}>
            <TimerRing remainingS={remaining ?? 0} totalS={active.totalS} size={40} />
            <View style={styles.middle}>
              <Text variant="microSm" tone="t3" numberOfLines={1}>
                {label}
              </Text>
              <Pressable
                onPress={() => sheetRef.current?.present()}
                accessibilityRole="button"
                hitSlop={8}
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
