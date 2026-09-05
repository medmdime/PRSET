import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { SafeBlurView } from '@/components/ui/SafeBlurView';
import { Text } from '@/components/ui/Text';
import { IconBackspace, IconChevronDown } from '@/components/ui/icons';
import { applyKey, digitsFromDuration, durationFromDigits, formatDigitsToMSS, nextFocus, parseDraft, stepValue } from '@/domain/keypad';
import { placeholderFor } from '@/domain/placeholders';
import { formatNumber, kgToUnit } from '@/domain/calc';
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
import { useLoggerUi } from '@/store/logger-ui';
import { usePlateBridge } from '@/store/plate-bridge';
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';
import * as PopoverPrimitive from '@rn-primitives/popover';

const TOOLBAR_H = 44;
const STEPPER_H = 48;
const KEY_H = 56;
const KEY_GAP = 8;
// G-068: the panel wraps its content exactly — handle 20 + toolbar 44 +
// stepper 48 + keys (top pad xs 4 + 4 × 56 + 3 × 8 gaps + bottom pad md 12).
// The old 280 clipped the `,` `0` `⌫` row below the screen edge.
// NOTE: src/app/logger/index.tsx duplicates this as `280 + insets.bottom`
// for the list's bottom padding — it must follow this constant (out of scope
// for this ticket, see Notes).
export const NUMERIC_KEYBOARD_PANEL = 20 + TOOLBAR_H + STEPPER_H + space.xs + 4 * KEY_H + 3 * KEY_GAP + space.md;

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

  useEffect(() => {
    translateY.set(withSpring(visible ? 0 : height, spring('sheet')));
  }, [visible, height, translateY]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(10)
        .failOffsetX([-10, 10])
        .onUpdate((e) => {
          const y = Math.max(0, e.translationY);
          translateY.set(y);
        })
        .onEnd((e) => {
          if (e.translationY > 80 || e.velocityY > 600) {
            translateY.set(withSpring(height, spring('sheet', { velocity: e.velocityY })));
            // Pan-down dismiss clears focus so the panel is not stuck hidden.
            scheduleOnRN(blur);
          } else {
            translateY.set(withSpring(0, spring('sheet', { velocity: e.velocityY })));
          }
        }),
    [height, translateY, blur],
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
    return placeholderFor(focusedField.field as unknown as 'weight' | 'reps' | 'duration' | 'distance' | 'rpe', tar as never, prev, previousAsPlaceholder);
  }, [focusedField, focusedSet, workout, focusedIndex, prevList, targets, previousAsPlaceholder]);

  const isLastField = useMemo(() => {
    if (!focusedField) return false;
    return nextFocus(columns as unknown as { key: string }[], focusedField.field) === 'validate';
  }, [columns, focusedField]);

  const displayValue = useMemo(() => {
    if (!focusedField) return '';
    if (draft) {
      if (focusedField.field === 'duration') return formatDigitsToMSS(draft);
      if (focusedField.field === 'distance' && draft) return draft;
      return draft;
    }
    if (placeholder == null) return '—';
    // G-067: a focused field with only a placeholder shows the formatted
    // placeholder in the display unit (at most 1 decimal), never a raw float.
    if (focusedField.field === 'weight') return formatNumber(kgToUnit(placeholder as number, weightUnit), locale, 1);
    if (focusedField.field === 'distance') return formatNumber((placeholder as number) / 1000, locale, 1);
    if (focusedField.field === 'duration') return formatDigitsToMSS(digitsFromDuration(placeholder as number));
    return String(placeholder);
  }, [draft, placeholder, focusedField, weightUnit, locale]);

  const placeholderDisplay = useMemo(() => {
    if (draft) return null;
    if (placeholder == null) return null;
    return displayValue;
  }, [draft, placeholder, displayValue]);

  const commitDraft = (nextDraft: string) => {
    // G-058: keystrokes only touch the logger-ui draft (this panel is its
    // only subscriber). The parsed value reaches the workout store via
    // flushDraft — from handleNext, blur and the pan-down dismiss.
    setDraft(nextDraft);
  };

  const handleKey = (k: '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ',' | 'back') => {
    if (!focusedField) return;
    haptics.selection();
    if (focusedField.field === 'duration') {
      if (k === 'back') {
        const next = draft.slice(0, -1) || '0';
        commitDraft(next);
        return;
      }
      if (k === ',') return;
      const next = draft === '0' ? k : `${draft}${k}`;
      const limited = next.slice(-4);
      commitDraft(limited);
      return;
    }
    const decimal = focusedField.field === 'weight' || focusedField.field === 'distance' || focusedField.field === 'rpe';
    const next = applyKey(draft, k as unknown as import('@/domain/keypad').Key, { decimal, maxDecimals: focusedField.field === 'rpe' ? 1 : 2 });
    commitDraft(next);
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
    const nxt = nextFocus(columns as unknown as { key: string }[], focusedField.field);
    if (nxt !== 'validate') {
      const nextField = nxt as 'weight' | 'reps' | 'duration' | 'distance';
      // setFocus commits the current field's draft via flushDraft first.
      useLoggerUi.getState().setFocus({ setId: focusedField.setId, field: nextField });
      return;
    }
    haptics.light();
    const setId = focusedField.setId;
    const weId = focusedSet.we.id;
    const idx = focusedSet.we.sets.findIndex((s) => s.id === setId);
    const tarList = targets[weId] ?? [];
    const tar = tarList[idx] ?? null;
    const prev = (prevList[idx] as unknown as import('@/db/schema').WorkoutSet) ?? null;
    const setIdx = workout.exercises.flatMap((e) => e.sets).findIndex((s) => s.id === setId);
    const flat = workout.exercises.flatMap((e) => e.sets.map((s) => ({ weId: e.id, s })));
    const nextFlat = flat[setIdx + 1];
    const setNumber = idx + 1;
    void (async () => {
      // Commit the keystrokes, then re-read the fresh set so placeholder
      // fill only touches fields that are still null after the flush.
      await useLoggerUi.getState().flushDraft();
      const fresh = useActiveWorkout.getState().workout?.exercises.flatMap((e) => e.sets).find((s) => s.id === setId) as unknown as import('@/db/schema').WorkoutSet | undefined;
      const patch: Record<string, number | null> = {};
      const wPh = placeholderFor('weight', tar as never, prev, previousAsPlaceholder);
      const rPh = placeholderFor('reps', tar as never, prev, previousAsPlaceholder);
      const dPh = placeholderFor('distance', tar as never, prev, previousAsPlaceholder);
      const duPh = placeholderFor('duration', tar as never, prev, previousAsPlaceholder);
      if ((fresh?.weightKg ?? null) == null && wPh != null) patch.weightKg = wPh as number;
      if ((fresh?.reps ?? null) == null && rPh != null) patch.reps = rPh as number;
      if ((fresh?.distanceM ?? null) == null && dPh != null) patch.distanceM = dPh as number;
      if ((fresh?.durationS ?? null) == null && duPh != null) patch.durationS = duPh as number;
      toggleSet(setId, patch as unknown as Partial<import('@/db/schema').WorkoutSet>).then((res) => {
        if (res === 'completed') void useTimer.getState().onSetCompleted(weId, setNumber);
        if (nextFlat) {
          const nextWorkout = useActiveWorkout.getState().workout;
          const nextView = resolveExercise(nextWorkout?.exercises.find((e) => e.id === nextFlat.weId)?.exerciseId ?? '', (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
          const mt = nextView?.measureType ?? 'weight_reps';
          const nextCols = mt === 'duration' ? ['duration'] : mt === 'cardio' ? ['distance'] : ['weight'];
          useLoggerUi.getState().setFocus({ setId: nextFlat.s.id, field: nextCols[0] as never });
        } else {
          blur();
        }
      });
    })();
  };

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.get() }] }));

  if (!visible) {
    return (
      <Animated.View pointerEvents="none" style={[styles.container, { height, borderColor: c.line }, animatedStyle, { paddingBottom: insets.bottom }]}>
        <KeyboardBackdrop backgroundColor={c.keyboard} rounded={false} />
        <View style={styles.handleWrap}>
          <View style={[styles.handle, { backgroundColor: c.t4 }]} />
        </View>
      </Animated.View>
    );
  }

  const isIntegerField = focusedField?.field === 'reps' || focusedField?.field === 'duration';

  return (
    // G-067: opaque board surface (c.keyboard over a BlurView) so the list
    // never shows through the keys; keys stay a t1 veil.
    <Animated.View style={[styles.container, { height, borderTopColor: c.line, borderTopWidth: StyleSheet.hairlineWidth, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet }, animatedStyle, { paddingBottom: insets.bottom }]}>
      <KeyboardBackdrop backgroundColor={c.keyboard} rounded />
      <GestureDetector gesture={pan}>
        <View style={styles.handleWrap}>
          <View style={[styles.handle, { backgroundColor: c.t4 }]} />
        </View>
      </GestureDetector>
      <View style={[styles.toolbar, { height: TOOLBAR_H, borderBottomColor: c.line }]}>
        {focusedField?.field === 'weight' ? (
          <Pressable onPress={() => focusedField && openPlate(focusedField.setId)} accessibilityLabel={t('workout.keyboard.plates')} style={styles.plateBtn} hitSlop={8}>
            <Text variant="caption">🧮</Text>
          </Pressable>
        ) : null}
        <PopoverPrimitive.Root>
          <PopoverPrimitive.Trigger asChild>
            <Pressable style={[styles.chipBtn, { borderColor: c.line }]} hitSlop={8}>
              <Text variant="caption">{t('workout.keyboard.setType')}</Text>
            </Pressable>
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Overlay style={StyleSheet.absoluteFill as unknown as never} />
            <PopoverPrimitive.Content style={{ ...styles.popover, backgroundColor: c.s2, borderColor: c.line } as unknown as never}>
              {(['W', 'N', 'F', 'D'] as const).map((k) => (
                <Button key={k} title={`${k} — ${t(`workout.setTypes.${k}`)}`} variant={focusedSet?.set.setType === k ? 'primary' : 'ghost'} size="sm" onPress={() => focusedField && updateSet(focusedField.setId, { setType: k } as unknown as never)} />
              ))}
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
        {showRpe ? (
          <PopoverPrimitive.Root>
            <PopoverPrimitive.Trigger asChild>
              <Pressable style={[styles.chipBtn, { borderColor: c.line }]} hitSlop={8}>
                <Text variant="caption">{t('workout.rpe')}</Text>
              </Pressable>
            </PopoverPrimitive.Trigger>
            <PopoverPrimitive.Portal>
              <PopoverPrimitive.Overlay style={StyleSheet.absoluteFill as unknown as never} />
              <PopoverPrimitive.Content style={{ ...styles.popover, backgroundColor: c.s2, borderColor: c.line } as unknown as never}>
                <Text variant="caption">{t('workout.keyboard.rpeTitle')}</Text>
                <View style={styles.rpeRow}>
                  {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => (
                    <Pressable key={v} onPress={() => focusedField && updateSet(focusedField.setId, { rpe: v } as unknown as never)} hitSlop={8} style={[styles.rpeChip, { borderColor: c.line, backgroundColor: focusedSet?.set.rpe === v ? c.primary : 'transparent' }]}>
                      <Text variant="caption" tone={focusedSet?.set.rpe === v ? 'ink' : 't1'}>
                        {String(v).replace('.', ',')}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Button title={t('common.clear')} variant="ghost" size="sm" onPress={() => focusedField && updateSet(focusedField.setId, { rpe: null } as unknown as never)} />
              </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
          </PopoverPrimitive.Root>
        ) : null}
        <View style={{ flex: 1 }} />
        <Button title={isLastField ? t('workout.keyboard.validate') : t('common.next')} variant={isLastField ? 'success' : 'secondary'} size="sm" onPress={handleNext} accessibilityLabel={isLastField ? t('workout.keyboard.validate') : t('common.next')} />
        {/* K-006: explicit dismiss key, top-right of the toolbar — blur() flushes the draft. */}
        <Pressable
          onPress={() => {
            haptics.light();
            blur();
          }}
          accessibilityRole="button"
          accessibilityLabel={t('workout.keyboard.dismiss')}
          testID="chevron-down-dismiss"
          hitSlop={8}
          style={styles.dismissBtn}
        >
          <IconChevronDown size={22} />
        </Pressable>
      </View>
      <View style={styles.stepper}>
        <Pressable onPressIn={() => startLong(-1)} onPressOut={stopLong} style={[styles.stepBtn, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('workout.keyboard.decrement')}>
          <Text variant="headline">−</Text>
        </Pressable>
        <View style={styles.stepValue}>
          {/* T-111: shrinks to fit instead of truncating at 130 % font scale. */}
          <Text variant="numXl" style={{ textAlign: 'center' }} tone={draft ? 't1' : 't3'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {displayValue}
          </Text>
          {placeholderDisplay && draft ? null : null}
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
                    // T-111: keys stay 72 × 56; the digit shrinks to fit at 130 % instead of clipping.
                    <Text variant="timer" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                      {k}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  handleWrap: { alignItems: 'center', paddingVertical: space.sm, height: 20 },
  handle: { width: 36, height: 4, borderRadius: radius.pill },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, borderBottomWidth: StyleSheet.hairlineWidth },
  plateBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dismissBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chipBtn: { paddingHorizontal: space.md, height: 32, borderWidth: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  popover: { padding: space.md, gap: space.sm, borderWidth: 1, borderRadius: radius.md, width: 260 },
  rpeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s6 },
  rpeChip: { width: 48, height: 36, borderWidth: 1, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48, paddingHorizontal: space.lg, gap: space.md },
  stepBtn: { width: 48, height: 48, borderWidth: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  stepValue: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  keys: { gap: space.sm, padding: space.md, paddingTop: space.xs },
  keyRow: { flexDirection: 'row', gap: space.sm },
  key: { flex: 1, height: 56, minWidth: 72, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
