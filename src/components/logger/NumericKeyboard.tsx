import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, type GestureType } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { SafeBlurView } from '@/components/ui/SafeBlurView';
import { Text } from '@/components/ui/Text';
import { RpePopover, SetTypePopover } from '@/components/logger/KeyboardPopovers';
import { IconBackspace, IconCalculator, IconChevronDown } from '@/components/ui/icons';
import {
  applyDurationKey,
  applyKey,
  digitsFromDuration,
  draftDisplay,
  durationFromDigits,
  formatDigitsToMSS,
  keypadDismisses,
  keypadDragOffset,
  nextFocus,
  parseDraft,
  stepValue,
  type Key,
} from '@/domain/keypad';
import { placeholderFor } from '@/domain/placeholders';
import { formatNumber, kgToUnit } from '@/domain/calc';
import type { SetType } from '@/domain/enums';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { previousPerformance } from '@/db/repo/workouts';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, withAlpha } from '@/theme/tokens';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi, type FocusedField } from '@/store/logger-ui';
import { usePlateBridge } from '@/store/plate-bridge';
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import { ids } from '@/testing/ids';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

const HANDLE_H = 20;
const TOOLBAR_H = 44;
const STEPPER_H = 48;
const KEY_H = 56;
const KEY_GAP = 8;
// G-068: the panel wraps its content exactly — handle 20 + toolbar 44 +
// stepper 48 + keys (top pad xs 4 + 4 × 56 + 3 × 8 gaps + bottom pad md 12).
// The list of the session pads its end by this height while the keyboard is
// open (`LoggerScreenContent`), so a focused row is never behind it.
export const NUMERIC_KEYBOARD_PANEL = HANDLE_H + TOOLBAR_H + STEPPER_H + space.xs + 4 * KEY_H + 3 * KEY_GAP + space.md;

/**
 * The keyboard's own drag (grabber and toolbar: pull down to put it away).
 * The session sheet waits for it to fail before it takes a drag, otherwise the
 * sheet — whose pan covers the keyboard too — wins the touch and the keyboard
 * never moves. One keyboard exists at a time, hence a module-level ref.
 */
export const numericKeyboardPanRef: React.MutableRefObject<GestureType | undefined> = { current: undefined };

// K-006: the blurred board surface hoisted out of the per-keystroke render
// path — memoised so every draft change (each key) re-renders the keys only,
// never the BlurView.
const KeyboardBackdrop = React.memo(function KeyboardBackdrop({ backgroundColor, rounded }: { backgroundColor: string; rounded: boolean }) {
  return (
    <>
      <SafeBlurView intensity={30} style={StyleSheet.absoluteFill} />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor },
          rounded ? { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet } : null,
        ]}
      />
    </>
  );
});

export function NumericKeyboard() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const focusedField = useLoggerUi((s) => s.focusedField);
  const draft = useLoggerUi((s) => s.draft);
  // The field was just focused and still shows its value: the next key replaces it.
  const pristine = useLoggerUi((s) => s.pristine);
  const setDraft = useLoggerUi((s) => s.setDraft);
  const blur = useLoggerUi((s) => s.blur);
  const workout = useActiveWorkout((s) => s.workout);
  const targets = useActiveWorkout((s) => s.targets);
  const updateSet = useActiveWorkout((s) => s.updateSet);
  const toggleSet = useActiveWorkout((s) => s.toggleSet);
  const weightUnit = useSettings((s) => s.weightUnit);
  const previousAsPlaceholder = useSettings((s) => s.previousAsPlaceholder);
  const weightIncrement = useSettings((s) => s.weightIncrement);
  const showRpe = useSettings((s) => s.showRpe);
  const openPlate = usePlateBridge((s) => s.openPlateCalculator);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));

  const visible = focusedField != null;
  // Anchored to the safe-area bottom: the logger is a modal stack above the
  // tabs, so no tab-bar offset applies — only the device inset.
  const height = NUMERIC_KEYBOARD_PANEL + insets.bottom;
  const translateY = useSharedValue(visible ? 0 : height);
  // The gesture reads the height from the UI thread, so it is built once and
  // keeps its handler (the session sheet's pan refers to it).
  const panelHeight = useSharedValue(height);
  // Set when the finger has thrown the keyboard away: the spring that carries
  // the finger's velocity is already running, the effect must not restart it.
  const thrown = useSharedValue(false);

  useEffect(() => {
    panelHeight.set(height);
    if (!visible && thrown.get()) {
      thrown.set(false);
      return;
    }
    thrown.set(false);
    translateY.set(withSpring(visible ? 0 : height, spring('sheet')));
  }, [visible, height, translateY, panelHeight, thrown]);

  // Pull the keyboard down by its grabber or its toolbar: it follows the
  // finger, then leaves or comes back (`keypadDismisses`). The keys and the
  // − / + buttons are left out on purpose: they act on touch-down, so a drag
  // that started on one would first type a digit or step the value.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .withRef(numericKeyboardPanRef)
        .activeOffsetY(8)
        .failOffsetY(-8)
        .failOffsetX([-24, 24])
        .onUpdate((e) => {
          'worklet';
          translateY.set(keypadDragOffset(e.translationY, panelHeight.get()));
        })
        .onEnd((e) => {
          'worklet';
          const h = panelHeight.get();
          if (keypadDismisses(e.translationY, e.velocityY, h)) {
            thrown.set(true);
            translateY.set(withSpring(h, spring('sheet', { velocity: e.velocityY, overshootClamping: true })));
            // blur() commits the draft and gives the list its end padding back.
            scheduleOnRN(blur);
          } else {
            translateY.set(withSpring(0, spring('sheet', { velocity: e.velocityY })));
          }
        })
        .onFinalize((_e, success) => {
          'worklet';
          // Interrupted by the system (call, alert…): no release, so come back.
          if (!success && !thrown.get()) translateY.set(withSpring(0, spring('sheet')));
        }),
    [translateY, panelHeight, thrown, blur],
  );

  // Derived during render (React Compiler memoizes): the focused set and block.
  const focusedSet = (() => {
    if (!focusedField || !workout) return null;
    for (const we of workout.exercises) {
      const s = we.sets.find((x) => x.id === focusedField.setId);
      if (s) return { we, set: s };
    }
    return null;
  })();

  const locale = useLocale();

  const measureType = useMemo(() => {
    if (!focusedSet) return 'weight_reps' as const;
    const view = resolveExercise(focusedSet.we.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
    return (view?.measureType ?? 'weight_reps') as string;
  }, [focusedSet, custom, locale]);

  const columns = useMemo(() => {
    if (measureType === 'duration') return [{ key: 'duration' }];
    if (measureType === 'cardio') return [{ key: 'distance' }, { key: 'duration' }];
    return [{ key: 'weight' }, { key: 'reps' }];
  }, [measureType]);

  // Index of the focused set inside its block — the previous-performance
  // query below runs once per focused set, not on every render.
  const focusedIndex = useMemo(() => {
    if (!focusedField || !focusedSet) return -1;
    return focusedSet.we.sets.findIndex((s) => s.id === focusedField.setId);
  }, [focusedField, focusedSet]);

  const focusedWeId = focusedSet?.we.id;
  const focusedExerciseId = focusedSet?.we.exerciseId;
  const workoutId = workout?.id;
  const prevList = useMemo(() => {
    if (!focusedWeId || !focusedExerciseId || !workoutId || focusedIndex < 0) return [];
    try {
      return previousPerformance(db, focusedExerciseId, { excludeWorkoutId: workoutId });
    } catch {
      return [];
    }
    // Keyed by (workoutExerciseId, setIndex): one query per focused set.
  }, [focusedWeId, focusedExerciseId, focusedIndex, workoutId]);

  const placeholder = useMemo(() => {
    if (!focusedField || !focusedSet || !workout || focusedIndex < 0) return null;
    const tarList = targets[focusedSet.we.id] ?? [];
    const tar = tarList[focusedIndex] ?? null;
    const prev = (prevList[focusedIndex] as unknown as import('@/db/schema').WorkoutSet) ?? null;
    return placeholderFor(focusedField.field, tar, prev, previousAsPlaceholder);
  }, [focusedField, focusedSet, workout, focusedIndex, prevList, targets, previousAsPlaceholder]);

  const isLastField = useMemo(() => {
    if (!focusedField) return false;
    return nextFocus(columns, focusedField.field) === 'validate';
  }, [columns, focusedField]);
  // The key validates only a set that is not validated yet; otherwise it is "Suivant".
  const validates = isLastField && focusedSet?.set.completed !== true;

  const displayValue = useMemo(() => {
    if (!focusedField) return '';
    const typed = draftDisplay(focusedField.field, draft);
    if (typed != null) return typed;
    if (placeholder == null) return '—';
    // G-067: a focused field with only a placeholder shows the formatted
    // placeholder in the display unit (at most 1 decimal), never a raw float.
    if (focusedField.field === 'weight') return formatNumber(kgToUnit(placeholder as number, weightUnit), locale, 1);
    if (focusedField.field === 'distance') return formatNumber((placeholder as number) / 1000, locale, 1);
    if (focusedField.field === 'duration') return formatDigitsToMSS(digitsFromDuration(placeholder as number));
    return String(placeholder);
  }, [draft, placeholder, focusedField, weightUnit, locale]);

  const commitDraft = (nextDraft: string) => {
    // G-058: keystrokes only touch the logger-ui draft (this panel is its
    // only subscriber). The parsed value reaches the workout store via
    // flushDraft — from handleNext, blur and the pan-down dismiss.
    setDraft(nextDraft);
  };

  const handleKey = (k: Key) => {
    if (!focusedField) return;
    haptics.selection();
    if (focusedField.field === 'duration') {
      if (k !== ',') commitDraft(applyDurationKey(draft, k, { replace: pristine }));
      return;
    }
    const decimal = focusedField.field === 'weight' || focusedField.field === 'distance' || focusedField.field === 'rpe';
    commitDraft(applyKey(draft, k, { decimal, maxDecimals: focusedField.field === 'rpe' ? 1 : 2, replace: pristine }));
  };

  const stepDir = (dir: 1 | -1) => {
    if (!focusedField) return;
    haptics.selection();
    if (focusedField.field === 'weight') {
      const cur = parseDraft(draft);
      const ph = placeholder as number | null;
      const phUnit = ph != null ? kgToUnit(ph, weightUnit) : null;
      const nxt = stepValue(cur, weightIncrement, dir, phUnit);
      // G-067: the stepper value is a formatted 1-decimal display value, never a raw float.
      commitDraft(formatNumber(Math.round(nxt * 10) / 10, locale, 1));
    } else if (focusedField.field === 'reps') {
      const cur = draft ? parseInt(draft, 10) : null;
      const ph = (placeholder as number | null) ?? null;
      const nxt = stepValue(cur, 1, dir, ph);
      commitDraft(String(nxt));
    } else if (focusedField.field === 'distance') {
      const cur = parseDraft(draft);
      const ph = placeholder != null ? (placeholder as number) / 1000 : null;
      const nxt = stepValue(cur, 0.1, dir, ph);
      commitDraft(formatNumber(Math.round(nxt * 10) / 10, locale, 1));
    } else if (focusedField.field === 'duration') {
      const cur = draft ? durationFromDigits(draft) : (placeholder as number | null) ?? 0;
      const nxt = Math.max(0, stepValue(cur, 5, dir));
      commitDraft(digitsFromDuration(nxt));
    } else if (focusedField.field === 'rpe') {
      const cur = parseDraft(draft);
      const ph = (placeholder as number | null) ?? null;
      const nxt = Math.min(10, Math.max(6, stepValue(cur, 0.5, dir, ph)));
      commitDraft(String(nxt).replace('.', ','));
    }
  };

  const longRef = useRef<{ t: ReturnType<typeof setTimeout> | null; i: ReturnType<typeof setInterval> | null }>({ t: null, i: null });
  // Stepper.tsx pattern: the repeat timers die with the panel, never leak.
  useEffect(() => () => {
    if (longRef.current.t) clearTimeout(longRef.current.t);
    if (longRef.current.i) clearInterval(longRef.current.i);
  }, []);
  const startLong = (dir: 1 | -1) => {
    stepDir(dir);
    longRef.current.t = setTimeout(() => {
      longRef.current.i = setInterval(() => stepDir(dir), 120);
    }, 400);
  };
  const stopLong = () => {
    if (longRef.current.t) clearTimeout(longRef.current.t);
    if (longRef.current.i) clearInterval(longRef.current.i);
    longRef.current.t = null;
    longRef.current.i = null;
  };

  const handleNext = () => {
    if (!focusedField || !focusedSet || !workout) return;
    const nxt = nextFocus(columns, focusedField.field);
    if (nxt !== 'validate') {
      const nextField = nxt as 'weight' | 'reps' | 'duration' | 'distance';
      // setFocus commits the current field's draft via flushDraft first.
      useLoggerUi.getState().setFocus({ setId: focusedField.setId, field: nextField });
      return;
    }
    haptics.light();
    const setId = focusedField.setId;
    const weId = focusedSet.we.id;
    const alreadyValidated = focusedSet.set.completed;
    const idx = focusedSet.we.sets.findIndex((s) => s.id === setId);
    const tarList = targets[weId] ?? [];
    const tar = tarList[idx] ?? null;
    const prev = (prevList[idx] as unknown as import('@/db/schema').WorkoutSet) ?? null;
    const setIdx = workout.exercises.flatMap((e) => e.sets).findIndex((s) => s.id === setId);
    const flat = workout.exercises.flatMap((e) => e.sets.map((s) => ({ weId: e.id, s })));
    const nextFlat = flat[setIdx + 1];
    const setNumber = idx + 1;
    const focusNextSet = () => {
      if (!nextFlat) {
        blur();
        return;
      }
      const nextWorkout = useActiveWorkout.getState().workout;
      const nextView = resolveExercise(nextWorkout?.exercises.find((e) => e.id === nextFlat.weId)?.exerciseId ?? '', (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
      const mt = nextView?.measureType ?? 'weight_reps';
      const first: NonNullable<FocusedField>['field'] = mt === 'duration' ? 'duration' : mt === 'cardio' ? 'distance' : 'weight';
      useLoggerUi.getState().setFocus({ setId: nextFlat.s.id, field: first });
    };
    // A set that is already validated stays validated: the key saves what was
    // typed and moves on. Toggling here would un-validate it.
    if (alreadyValidated) {
      focusNextSet();
      return;
    }
    void (async () => {
      // Commit the keystrokes, then re-read the fresh set so placeholder
      // fill only touches fields that are still null after the flush.
      await useLoggerUi.getState().flushDraft();
      const fresh = useActiveWorkout.getState().workout?.exercises.flatMap((e) => e.sets).find((s) => s.id === setId) as unknown as import('@/db/schema').WorkoutSet | undefined;
      const patch: Record<string, number | null> = {};
      const wPh = placeholderFor('weight', tar, prev, previousAsPlaceholder);
      const rPh = placeholderFor('reps', tar, prev, previousAsPlaceholder);
      const dPh = placeholderFor('distance', tar, prev, previousAsPlaceholder);
      const duPh = placeholderFor('duration', tar, prev, previousAsPlaceholder);
      if ((fresh?.weightKg ?? null) == null && wPh != null) patch.weightKg = wPh as number;
      if ((fresh?.reps ?? null) == null && rPh != null) patch.reps = rPh as number;
      if ((fresh?.distanceM ?? null) == null && dPh != null) patch.distanceM = dPh as number;
      if ((fresh?.durationS ?? null) == null && duPh != null) patch.durationS = duPh as number;
      toggleSet(setId, patch as unknown as Partial<import('@/db/schema').WorkoutSet>).then((res) => {
        if (res === 'completed') void useTimer.getState().onSetCompleted(weId, setNumber);
        focusNextSet();
      });
    })();
  };

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.get() }] }));

  const isIntegerField = focusedField?.field === 'reps' || focusedField?.field === 'duration';

  return (
    // G-067: opaque board surface (c.keyboard over a BlurView) so the list
    // never shows through the keys; keys stay a t1 veil. One tree whether the
    // keyboard is up or away: the drag handler below is never re-created.
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={[styles.container, { height, borderTopColor: c.line }, animatedStyle, { paddingBottom: insets.bottom }]}
    >
      <KeyboardBackdrop backgroundColor={c.keyboard} rounded />
      <GestureDetector gesture={pan}>
        <View collapsable={false}>
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: c.t3 }]} />
          </View>
          <View style={[styles.toolbar, { borderBottomColor: c.line }]}>
            {visible ? (
              <>
                {focusedField.field === 'weight' ? (
                  <Pressable onPress={() => openPlate(focusedField.setId)} accessibilityRole="button" accessibilityLabel={t('workout.keyboard.plates')} style={styles.plateBtn} hitSlop={8}>
                    <IconCalculator size={22} />
                  </Pressable>
                ) : null}
                <SetTypePopover current={(focusedSet?.set.setType as SetType | undefined) ?? null} onSelect={(setType) => void updateSet(focusedField.setId, { setType })} />
                {showRpe ? <RpePopover current={focusedSet?.set.rpe ?? null} onSelect={(rpe) => void updateSet(focusedField.setId, { rpe })} /> : null}
                <View style={styles.spacer} />
                <Button title={validates ? t('workout.keyboard.validate') : t('common.next')} variant={validates ? 'success' : 'secondary'} size="sm" onPress={handleNext} accessibilityLabel={validates ? t('workout.keyboard.validate') : t('common.next')} testID={ids.keyboard.next} />
                {/* K-006: explicit dismiss key, top-right of the toolbar — blur() flushes the draft. */}
                <Pressable
                  onPress={() => {
                    haptics.light();
                    blur();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('workout.keyboard.dismiss')}
                  testID={ids.keyboard.dismiss}
                  hitSlop={8}
                  style={styles.dismissBtn}
                >
                  <IconChevronDown size={22} />
                </Pressable>
              </>
            ) : null}
          </View>
        </View>
      </GestureDetector>
      {visible ? (
        <>
          <View style={styles.stepper}>
            <Pressable onPressIn={() => startLong(-1)} onPressOut={stopLong} style={[styles.stepBtn, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('workout.keyboard.decrement')}>
              <Text variant="headline">−</Text>
            </Pressable>
            <View style={styles.stepValue}>
              {/* `numLg`, not `numXl`: the line box of `numXl` (43) is shorter than its glyphs (48) and
                  the top of the digits was cut off. The longest value fits this slot even at the largest
                  font scale, so the platform's shrink-to-fit is not used (see `fitScale`). */}
              <Text testID={ids.keyboard.value} variant="numLg" style={styles.stepText} tone={draft ? 't1' : 't3'} numberOfLines={1}>
                {displayValue}
              </Text>
            </View>
            <Pressable onPressIn={() => startLong(1)} onPressOut={stopLong} style={[styles.stepBtn, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('workout.keyboard.increment')}>
              <Text variant="headline">+</Text>
            </Pressable>
          </View>
          <View style={styles.keys}>
            {[
              ['7', '8', '9'],
              ['4', '5', '6'],
              ['1', '2', '3'],
              [',', '0', 'back'],
            ].map((row, ri) => (
              <View key={ri} style={styles.keyRow}>
                {row.map((k) => {
                  const disabled = k === ',' && isIntegerField;
                  // G-067: digits are buttons labelled with the digit itself.
                  const a11y = k === ',' ? t('workout.keyboard.decimal') : k === 'back' ? t('workout.keyboard.backspace') : k;
                  return (
                    <Pressable
                      key={k}
                      testID={ids.keyboard.key(k)}
                      disabled={disabled}
                      accessibilityRole="button"
                      onPressIn={() => {
                        if (disabled) return;
                        if (k === 'back') handleKey('back');
                        else if (k === ',') handleKey(',');
                        else handleKey(k as '0');
                      }}
                      style={[styles.key, { backgroundColor: withAlpha(c.t1, 0.07), opacity: disabled ? 0.3 : 1 }]}
                      accessibilityLabel={a11y}
                    >
                      {k === 'back' ? (
                        <IconBackspace size={22} />
                      ) : (
                        // One character in a key at least 72 pt wide: it fits at every font scale (T-111).
                        <Text variant="timer" numberOfLines={1}>
                          {k}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  // Same grabber as the session sheet (36 × 5): the sign that the panel can be pulled.
  handleWrap: { alignItems: 'center', justifyContent: 'center', height: HANDLE_H },
  handle: { width: 36, height: 5, borderRadius: radius.pill, opacity: 0.6 },
  toolbar: { height: TOOLBAR_H, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, borderBottomWidth: StyleSheet.hairlineWidth },
  spacer: { flex: 1 },
  plateBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dismissBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48, paddingHorizontal: space.lg, gap: space.md },
  stepBtn: { width: 48, height: 48, borderWidth: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  stepValue: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stepText: { textAlign: 'center' },
  keys: { gap: space.sm, padding: space.md, paddingTop: space.xs },
  keyRow: { flexDirection: 'row', gap: space.sm },
  key: { flex: 1, height: 56, minWidth: 72, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
