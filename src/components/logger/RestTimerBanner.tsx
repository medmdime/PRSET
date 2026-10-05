import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { TimerRing } from '@/components/logger/TimerRing';
import { formatChrono } from '@/domain/calc';
import { resolveExercise } from '@/catalog/index';
import { exercises } from '@/db/schema';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { EASE_OUT, duration, spring } from '@/theme/motion';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useTimer, useTimerRemaining } from '@/store/timer';
import { RestQuickSetSheet, type RestQuickSetHandle } from '@/components/logger/RestQuickSetSheet';

/** Height of the card: padding 10 + label 12 + gap 4 + controls 32 + padding 10. */
const BANNER_HEIGHT = 68;
/** Height the banner takes above the end of the list, margin included: the list pads its end by this while a rest runs. */
export const REST_BANNER_SPACE = BANNER_HEIGHT + space.lg;

/** The time stays at 0:00 this long before the banner leaves. */
const END_BEAT_MS = 450;
/** Scale of an action while the finger is on it (the kit's 0.97 does not read on a 32-pt control). */
const ACTION_PRESS_SCALE = 0.92;
/** Scale the time jumps to when the timer is moved, before it settles back. */
const TIME_BUMP_SCALE = 1.14;

// Built once (layout-animation builders are not cheap to make on every render).
const BANNER_IN = FadeInDown.duration(duration.base).easing(EASE_OUT);
const BANNER_OUT = FadeOutDown.duration(duration.fast).easing(EASE_OUT);

/**
 * The time left. The only part of the banner that renders every second; a
 * move of the timer (±15 s) is shown in the frame of the press (`useTimerRemaining`).
 */
const RestTime = memo(function RestTime({ bump, onPress }: { bump: SharedValue<number>; onPress: () => void }) {
  const { t } = useTranslation();
  const remaining = useTimerRemaining();
  const text = formatChrono(remaining ?? 0);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: bump.get() }] }));
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} accessibilityLabel={t('workout.timer.remainingA11y', { time: text })} style={styles.time}>
      <Animated.View style={[styles.timeBump, animated]}>
        <Text variant="timer" tabular numberOfLines={1}>
          {text}
        </Text>
      </Animated.View>
    </Pressable>
  );
});

/**
 * −15 s / +15 s / skip: a small rounded rectangle on the veil. It answers at
 * touch-down (scale, lighter ground). `immediate` actions also act at
 * touch-down, like the keys of the numeric keyboard; the others act when the
 * press completes.
 */
const RestAction = memo(function RestAction({ label, immediate = false, onAct }: { label: string; immediate?: boolean; onAct: () => void }) {
  const { c } = useTheme();
  const pressed = useSharedValue(0);
  /** The action already ran at touch-down: the press that follows must not run it again. */
  const acted = useRef(false);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: 1 - (1 - ACTION_PRESS_SCALE) * pressed.get() }] }));
  const animatedLit = useAnimatedStyle(() => ({ opacity: pressed.get() }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={ACTION_HIT_SLOP}
      onPressIn={() => {
        pressed.set(withSpring(1, spring('snappy', { duration: duration.fast })));
        if (immediate) {
          acted.current = true;
          onAct();
        }
      }}
      onPressOut={() => {
        pressed.set(withSpring(0, spring('ui')));
      }}
      onPress={() => {
        // Without a touch-down (VoiceOver, switch control) the action runs here.
        if (!acted.current) onAct();
        acted.current = false;
      }}
    >
      <Animated.View style={[styles.action, { backgroundColor: c.s1, borderColor: c.line }, animated]}>
        <Animated.View pointerEvents="none" style={[styles.actionLit, { backgroundColor: c.s2 }, animatedLit]} />
        <Text variant="labelSm" numberOfLines={1}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
});

/**
 * The running rest: ring, what it follows, time left, −15 / +15 / skip. It
 * floats over the end of the exercise list (placed by `LoggerExerciseList`),
 * so it stays in view wherever the list is scrolled and never pushes the row
 * that was just validated.
 *
 * Nothing here renders every second except the time itself (`RestTime`); the
 * ring runs on the UI thread from `endsAt`.
 */
export function RestTimerBanner({ custom }: { custom: typeof exercises.$inferSelect[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { c } = useTheme();
  const active = useTimer((s) => s.active);
  const adjust = useTimer((s) => s.adjust);
  const skip = useTimer((s) => s.skip);
  const onEnded = useTimer((s) => s.onEnded);
  const sheetRef = useRef<RestQuickSetHandle>(null);
  /** Scale of the time: jumps when the timer is moved, then settles. */
  const bump = useSharedValue(1);
  // I-006 item 3: no per-banner live query — the custom-exercise rows are
  // queried once in the logger screen and passed down through the list.
  const customs = useMemo(() => custom ?? [], [custom]);

  const emphasise = useCallback(() => {
    bump.set(TIME_BUMP_SCALE);
    bump.set(withSpring(1, spring('snappy')));
  }, [bump]);

  // The end, armed from `endsAt` (re-armed when the timer is moved): medium
  // haptic at zero, a beat on 0:00, then the store ends the rest and the
  // banner leaves.
  const endsAt = active?.endsAt ?? null;
  useEffect(() => {
    if (endsAt == null) return;
    let beat: ReturnType<typeof setTimeout> | undefined;
    const atZero = setTimeout(
      () => {
        haptics.medium();
        emphasise();
        beat = setTimeout(() => void onEnded(), END_BEAT_MS);
      },
      Math.max(0, endsAt - Date.now()),
    );
    return () => {
      clearTimeout(atZero);
      clearTimeout(beat);
    };
  }, [endsAt, onEnded, emphasise]);

  // ±15 s: the store changes in this call, so label and ring are redrawn in
  // the frame of the touch-down. The time jumps only if it really moved (it
  // does not at the 15-s floor or the 10-min ceiling).
  const nudge = useCallback(
    (deltaS: number) => {
      haptics.light();
      const before = useTimer.getState().active?.endsAt;
      void adjust(deltaS);
      if (useTimer.getState().active?.endsAt !== before) emphasise();
    },
    [adjust, emphasise],
  );
  const minus = useCallback(() => nudge(-15), [nudge]);
  const plus = useCallback(() => nudge(15), [nudge]);
  const handleSkip = useCallback(() => {
    haptics.rigid();
    void skip();
  }, [skip]);
  const openSheet = useCallback(() => sheetRef.current?.present(), []);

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

  return (
    <>
      {active ? (
        <Animated.View
          entering={BANNER_IN}
          exiting={BANNER_OUT}
          // Opaque: the list scrolls underneath.
          style={[styles.card, { backgroundColor: c.sheet, borderColor: c.line }]}
        >
          <TimerRing endsAt={active.endsAt} totalS={active.totalS} size={40} />
          <View style={styles.body}>
            {/* On its own line, across the whole card: an exercise name is not cut by the actions. */}
            <Text variant="microSm" tone="t3" numberOfLines={1}>
              {label}
            </Text>
            <View style={styles.controls}>
              <RestTime bump={bump} onPress={openSheet} />
              <RestAction label={t('workout.timer.minus15')} immediate onAct={minus} />
              <RestAction label={t('workout.timer.plus15')} immediate onAct={plus} />
              <RestAction label={t('workout.timer.skip')} onAct={handleSkip} />
            </View>
          </View>
        </Animated.View>
      ) : null}
      {active ? (
        <RestQuickSetSheet ref={sheetRef} workoutExerciseId={active.workoutExerciseId} exerciseId={active.exerciseId} currentTotal={active.totalS} />
      ) : null}
    </>
  );
}

/** The actions are 32 pt high (board): with this they answer on 44 pt, without reaching into their neighbours. */
const ACTION_HIT_SLOP = { top: 6, bottom: 6, left: 2, right: 2 } as const;

const styles = StyleSheet.create({
  card: {
    minHeight: BANNER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: space.s10,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  body: { flex: 1, minWidth: 0, gap: space.xs },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space.s6 },
  time: { flex: 1, minWidth: 0, height: 32, justifyContent: 'center' },
  // Grows from its left edge: the jump never reaches the actions.
  timeBump: { alignSelf: 'flex-start', transformOrigin: 'left center' },
  action: {
    height: 32,
    minWidth: 56,
    borderRadius: radius.pillSm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    overflow: 'hidden',
  },
  actionLit: { ...StyleSheet.absoluteFill },
});
