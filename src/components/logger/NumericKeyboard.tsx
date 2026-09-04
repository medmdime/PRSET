import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { IconBackspace } from '@/components/ui/icons';
import { applyKey, digitsFromDuration, durationFromDigits, formatDigitsToMSS, nextFocus, parseDraft, stepValue } from '@/domain/keypad';
import { placeholderFor } from '@/domain/placeholders';
import { kgToUnit, unitToKg } from '@/domain/calc';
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

const PANEL_HEIGHT = 280;
const TOOLBAR_H = 44;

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
  const height = PANEL_HEIGHT + insets.bottom;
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
    if (focusedField.field === 'weight') return String(kgToUnit(placeholder as number, weightUnit)).replace('.', ',').replace(/0+$/, '').replace(/,$/, '') || '0';
    if (focusedField.field === 'distance') return String((placeholder as number) / 1000).replace('.', ',');
    if (focusedField.field === 'duration') return formatDigitsToMSS(digitsFromDuration(placeholder as number));
    return String(placeholder);
  }, [draft, placeholder, focusedField, weightUnit]);

  const placeholderDisplay = useMemo(() => {
    if (draft) return null;
    if (placeholder == null) return null;
    return displayValue;
  }, [draft, placeholder, displayValue]);

  const commitDraft = (nextDraft: string) => {
    if (!focusedField || !focusedSet) return;
    setDraft(nextDraft);
    const field = focusedField.field;
    if (field === 'weight') {
      const n = parseDraft(nextDraft);
      const kg = n == null ? null : unitToKg(n, weightUnit);
      updateSet(focusedField.setId, { weightKg: kg } as unknown as Partial<import('@/db/schema').WorkoutSet>);
    } else if (field === 'reps') {
      const n = nextDraft ? parseInt(nextDraft, 10) : null;
      updateSet(focusedField.setId, { reps: Number.isNaN(n as number) ? null : n } as unknown as Partial<import('@/db/schema').WorkoutSet>);
    } else if (field === 'distance') {
      const n = parseDraft(nextDraft);
      const m = n == null ? null : Math.round(n * 1000);
      updateSet(focusedField.setId, { distanceM: m } as unknown as Partial<import('@/db/schema').WorkoutSet>);
    } else if (field === 'duration') {
      const s = durationFromDigits(nextDraft);
      updateSet(focusedField.setId, { durationS: s } as unknown as Partial<import('@/db/schema').WorkoutSet>);
    } else if (field === 'rpe') {
      const n = parseDraft(nextDraft);
      updateSet(focusedField.setId, { rpe: n } as unknown as Partial<import('@/db/schema').WorkoutSet>);
    }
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
      const str = String(nxt).replace('.', ',');
      commitDraft(str);
    } else if (focusedField.field === 'reps') {
      const cur = draft ? parseInt(draft, 10) : null;
      const ph = (placeholder as number | null) ?? null;
      const nxt = stepValue(cur, 1, dir, ph);
      commitDraft(String(nxt));
    } else if (focusedField.field === 'distance') {
      const cur = parseDraft(draft);
      const ph = placeholder != null ? (placeholder as number) / 1000 : null;
      const nxt = stepValue(cur, 0.1, dir, ph);
      commitDraft(String(nxt).replace('.', ','));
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
      useLoggerUi.getState().setFocus({ setId: focusedField.setId, field: nextField });
      return;
    }
    haptics.light();
    const idx = focusedSet.we.sets.findIndex((s) => s.id === focusedField.setId);
    const tarList = targets[focusedSet.we.id] ?? [];
    const tar = tarList[idx] ?? null;
    const prev = (prevList[idx] as unknown as import('@/db/schema').WorkoutSet) ?? null;
    const patch: Record<string, number | null> = {};
    const wPh = placeholderFor('weight', tar as never, prev, previousAsPlaceholder);
    const rPh = placeholderFor('reps', tar as never, prev, previousAsPlaceholder);
    const dPh = placeholderFor('distance', tar as never, prev, previousAsPlaceholder);
    const duPh = placeholderFor('duration', tar as never, prev, previousAsPlaceholder);
    if (focusedSet.set.weightKg == null && wPh != null) patch.weightKg = wPh as number;
    if (focusedSet.set.reps == null && rPh != null) patch.reps = rPh as number;
    if (focusedSet.set.distanceM == null && dPh != null) patch.distanceM = dPh as number;
    if (focusedSet.set.durationS == null && duPh != null) patch.durationS = duPh as number;
    const setIdx = workout.exercises.flatMap((e) => e.sets).findIndex((s) => s.id === focusedField.setId);
    const flat = workout.exercises.flatMap((e) => e.sets.map((s) => ({ weId: e.id, s })));
    const nextFlat = flat[setIdx + 1];
    const setNumber = idx + 1;
    toggleSet(focusedField.setId, patch as unknown as Partial<import('@/db/schema').WorkoutSet>).then((res) => {
      if (res === 'completed') void useTimer.getState().onSetCompleted(focusedSet.we.id, setNumber);
      if (nextFlat) {
        const nextView = resolveExercise(workout.exercises.find((e) => e.id === nextFlat.weId)!.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
        const mt = nextView?.measureType ?? 'weight_reps';
        const nextCols = mt === 'duration' ? ['duration'] : mt === 'cardio' ? ['distance'] : ['weight'];
        useLoggerUi.getState().setFocus({ setId: nextFlat.s.id, field: nextCols[0] as never });
      } else {
        blur();
      }
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.get() }] }));

  if (!visible) {
    return (
      <Animated.View pointerEvents="none" style={[styles.container, { height, backgroundColor: c.s2, borderColor: c.line }, animatedStyle, { paddingBottom: insets.bottom }]}>
        <View style={styles.handleWrap}>
          <View style={[styles.handle, { backgroundColor: c.t4 }]} />
        </View>
      </Animated.View>
    );
  }

  const isIntegerField = focusedField?.field === 'reps' || focusedField?.field === 'duration';

  return (
    <Animated.View style={[styles.container, { height, backgroundColor: c.s2, borderTopColor: c.line, borderTopWidth: StyleSheet.hairlineWidth, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet }, animatedStyle, { paddingBottom: insets.bottom }]}>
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
      </View>
      <View style={styles.stepper}>
        <Pressable onPressIn={() => startLong(-1)} onPressOut={stopLong} style={[styles.stepBtn, { borderColor: c.line }]} accessibilityLabel={t('workout.keyboard.decrement')}>
          <Text variant="headline">−</Text>
        </Pressable>
        <View style={styles.stepValue}>
          {/* T-111: shrinks to fit instead of truncating at 130 % font scale. */}
          <Text variant="numXl" style={{ textAlign: 'center' }} tone={draft ? 't1' : 't3'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {displayValue}
          </Text>
          {placeholderDisplay && draft ? null : null}
        </View>
        <Pressable onPressIn={() => startLong(1)} onPressOut={stopLong} style={[styles.stepBtn, { borderColor: c.line }]} accessibilityLabel={t('workout.keyboard.increment')}>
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
              const a11y = k === ',' ? t('workout.keyboard.decimal') : k === 'back' ? t('workout.keyboard.backspace') : t('workout.keyboard.a11yKey', { key: k });
              return (
                <Pressable
                  key={k}
                  disabled={disabled}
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
                    <Text variant="num" style={{ fontSize: 22 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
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
  chipBtn: { paddingHorizontal: space.md, height: 32, borderWidth: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  popover: { padding: space.md, gap: space.sm, borderWidth: 1, borderRadius: radius.md, width: 260 },
  rpeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rpeChip: { width: 48, height: 36, borderWidth: 1, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48, paddingHorizontal: space.lg, gap: space.md },
  stepBtn: { width: 48, height: 48, borderWidth: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  stepValue: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  keys: { gap: space.sm, padding: space.md, paddingTop: space.xs },
  keyRow: { flexDirection: 'row', gap: space.sm },
  key: { flex: 1, height: 56, minWidth: 72, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
