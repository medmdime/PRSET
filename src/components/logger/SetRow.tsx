import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { NumberDisplayField } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { IconCheck } from '@/components/ui/icons';
import { placeholderFor, repsLabelFor } from '@/domain/placeholders';
import { haptics } from '@/lib/haptics';
import { DRAG_HYSTERESIS_PT, SWIPE_DELETE_THRESHOLD_PT, spring } from '@/theme/motion';
import { withAlpha } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { formatChrono, formatNumber, kgToUnit } from '@/domain/calc';
import { useActiveWorkout } from '@/store/active-workout';
import { showToast } from '@/store/toast';
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import type { WorkoutSet } from '@/db/schema';
import type { MeasureType } from '@/domain/enums';
import * as PopoverPrimitive from '@rn-primitives/popover';
import { Button } from '@/components/ui/Button';

export function SetRow({
  set,
  index,
  displayIndex,
  measureType,
  previous,
  target,
  isRecord,
  showRpe,
  onFocus,
  focused,
  workoutExerciseId,
  setNumber,
}: {
  set: WorkoutSet;
  index: number;
  displayIndex: string | number;
  measureType: MeasureType;
  previous: WorkoutSet | null;
  target: { weightKg?: number | null; repsMin?: number | null; repsMax?: number | null; durationS?: number | null; distanceM?: number | null; rpe?: number | null } | null;
  isRecord: boolean;
  showRpe: boolean;
  focused: { setId: string; field: string } | null;
  onFocus: (field: 'weight' | 'reps' | 'duration' | 'distance' | 'rpe') => void;
  workoutExerciseId: string;
  setNumber: number;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const weightUnit = useSettings((s) => s.weightUnit);
  const previousAsPlaceholder = useSettings((s) => s.previousAsPlaceholder);
  const updateSet = useActiveWorkout((s) => s.updateSet);
  const toggleSet = useActiveWorkout((s) => s.toggleSet);
  const deleteSet = useActiveWorkout((s) => s.deleteSet);
  const restoreSet = useActiveWorkout((s) => s.restoreSet);
  const translateX = useSharedValue(0);
  const [engaged, setEngaged] = useState(false);
  const rowBg = useSharedValue(0);

  const onDelete = () => {
    deleteSet(set.id);
    showToast({ message: t('workout.setDeleted'), action: { label: t('common.undo'), onPress: () => restoreSet(set.id) } });
    haptics.rigid();
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      const x = Math.min(0, Math.max(-160, e.translationX));
      translateX.set(x);
      if (Math.abs(x) > SWIPE_DELETE_THRESHOLD_PT && !engaged) runOnJS(setEngaged)(true);
      if (Math.abs(x) <= SWIPE_DELETE_THRESHOLD_PT && engaged) runOnJS(setEngaged)(false);
    })
    .onEnd((e) => {
      const shouldDelete = (Math.abs(e.velocityX) > 200 && e.velocityX < 0) || (Math.abs(e.velocityX) <= 200 && translateX.get() < -SWIPE_DELETE_THRESHOLD_PT);
      const shouldCancel = (Math.abs(e.velocityX) > 200 && e.velocityX > 0) || !shouldDelete;
      if (shouldDelete) {
        translateX.set(withSpring(-300, spring('ui')));
        runOnJS(onDelete)();
      } else if (shouldCancel) {
        translateX.set(withSpring(0, spring('ui')));
      }
    });

  const animatedRow = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));
  const animatedHighlight = useAnimatedStyle(() => ({ opacity: rowBg.get() }));

  const weightPlaceholder = placeholderFor('weight', target as unknown as { weightKg?: number | null }, previous, previousAsPlaceholder);
  const repsPlaceholder = placeholderFor('reps', target as unknown as { repsMin?: number | null; repsMax?: number | null }, previous, previousAsPlaceholder);
  const durationPlaceholder = placeholderFor('duration', target as unknown as { durationS?: number | null }, previous, previousAsPlaceholder);
  const distancePlaceholder = placeholderFor('distance', target as unknown as { distanceM?: number | null }, previous, previousAsPlaceholder);
  const rpePlaceholder = placeholderFor('rpe', target as unknown as { rpe?: number | null }, previous, previousAsPlaceholder);

  const weightVal = set.weightKg != null ? formatNumber(kgToUnit(set.weightKg, weightUnit), 'fr', 2) : null;
  const repsVal = set.reps != null ? String(set.reps) : null;
  const durationVal = set.durationS != null ? formatChrono(set.durationS) : null;
  const distanceVal = set.distanceM != null ? formatNumber(set.distanceM / 1000, 'fr', 2) : null;
  const rpeVal = set.rpe != null ? String(set.rpe).replace('.', ',') : null;

  const weightPlace = weightPlaceholder != null ? formatNumber(kgToUnit(weightPlaceholder, weightUnit), 'fr', 2) : null;
  const repsLabel = repsLabelFor(target as unknown as { repsMin?: number | null; repsMax?: number | null });
  const repsPlace = repsLabel ?? (repsPlaceholder != null ? String(repsPlaceholder) : null);
  const durationPlaceAlt = durationPlaceholder != null ? formatChrono(durationPlaceholder as number) : null;
  const distancePlace = distancePlaceholder != null ? formatNumber((distancePlaceholder as number) / 1000, 'fr', 2) : null;
  const rpePlace = rpePlaceholder != null ? String(rpePlaceholder).replace('.', ',') : null;

  const isWarm = set.setType === 'W';
  const tone = set.setType === 'W' ? 'warm' : set.setType === 'F' ? 'fail' : set.setType === 'D' ? 'drop' : 't1';

  const commitPlaceholders = () => {
    const patch: Record<string, number | null> = {};
    if (set.weightKg == null && weightPlaceholder != null) patch.weightKg = weightPlaceholder as number;
    if (set.reps == null && repsPlaceholder != null) patch.reps = repsPlaceholder as number;
    if (set.durationS == null && durationPlaceholder != null) patch.durationS = durationPlaceholder as number;
    if (set.distanceM == null && distancePlaceholder != null) patch.distanceM = distancePlaceholder as number;
    if (set.rpe == null && rpePlaceholder != null) patch.rpe = rpePlaceholder as number;
    return patch;
  };

  const handlePressIn = () => {
    haptics.light();
    rowBg.set(withSpring(0.08, spring('ui')));
    const patch = commitPlaceholders();
    void toggleSet(set.id, patch as unknown as Partial<WorkoutSet>).then((res) => {
      if (res === 'completed') void useTimer.getState().onSetCompleted(workoutExerciseId, Number(setNumber) || index + 1);
    });
  };

  const handlePressOut = () => {
    rowBg.set(withSpring(0, spring('ui')));
  };

  const handlePreviousTap = () => {
    if (!previous) return;
    updateSet(set.id, { weightKg: previous.weightKg, reps: previous.reps, durationS: previous.durationS, distanceM: previous.distanceM } as unknown as Partial<WorkoutSet>);
  };

  const previousText = (() => {
    if (!previous) return '—';
    if (measureType === 'duration') return previous.durationS != null ? formatChrono(previous.durationS) : '—';
    if (measureType === 'cardio') {
      const km = previous.distanceM != null ? formatNumber(previous.distanceM / 1000, 'fr', 2) : '—';
      const tm = previous.durationS != null ? formatChrono(previous.durationS) : '—';
      return `${km} · ${tm}`;
    }
    return `${previous.weightKg != null ? formatNumber(kgToUnit(previous.weightKg, weightUnit), 'fr', 2) : '—'} × ${previous.reps ?? '—'}`;
  })();

  const isFocused = (field: string) => focused?.setId === set.id && focused?.field === field;

  const renderFields = () => {
    if (measureType === 'duration') {
      return <NumberDisplayField value={durationVal} placeholder={durationPlaceAlt ?? undefined} focused={isFocused('duration')} onPress={() => onFocus('duration')} width={96} />;
    }
    if (measureType === 'cardio') {
      return (
        <>
          <NumberDisplayField value={distanceVal} placeholder={distancePlace ?? undefined} focused={isFocused('distance')} onPress={() => onFocus('distance')} width={64} />
          <NumberDisplayField value={durationVal} placeholder={durationPlaceAlt ?? undefined} focused={isFocused('duration')} onPress={() => onFocus('duration')} width={64} />
        </>
      );
    }
    return (
      <>
        <NumberDisplayField value={weightVal} placeholder={weightPlace ?? undefined} focused={isFocused('weight')} onPress={() => onFocus('weight')} width={64} />
        <NumberDisplayField value={repsVal} placeholder={repsPlace ?? undefined} focused={isFocused('reps')} onPress={() => onFocus('reps')} width={64} />
      </>
    );
  };

  return (
    <View style={styles.wrapper}>
      <View style={[styles.deleteBg, { backgroundColor: c.fail, opacity: engaged ? 1 : 0 }]} />
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, animatedRow, { backgroundColor: set.completed ? c.s1 : 'transparent' }]}>
          <Animated.View pointerEvents="none" style={[styles.pressHighlight, { backgroundColor: withAlpha(c.success, 0.08) }, animatedHighlight]} />
          <PopoverPrimitive.Root>
            <PopoverPrimitive.Trigger asChild>
              <Pressable hitSlop={8} style={[styles.pill, { borderColor: c.line, backgroundColor: isWarm ? c.warm : 'transparent' }]}>
                <Text variant="caption" tone={isWarm ? 'ink' : (tone as unknown as import('@/components/ui/Text').TextTone)}>
                  {String(displayIndex)}
                </Text>
              </Pressable>
            </PopoverPrimitive.Trigger>
            <PopoverPrimitive.Portal>
              <PopoverPrimitive.Overlay style={StyleSheet.absoluteFill as unknown as Record<string, unknown> as never} />
              <PopoverPrimitive.Content style={{ ...styles.popover, backgroundColor: c.s2, borderColor: c.line } as unknown as never}>
                {(['W', 'N', 'F', 'D'] as const).map((k) => (
                  <Button key={k} title={`${k} — ${t(`workout.setTypes.${k}`)}`} variant={set.setType === k ? 'primary' : 'ghost'} size="sm" onPress={() => updateSet(set.id, { setType: k } as unknown as Partial<WorkoutSet>)} />
                ))}
              </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
          </PopoverPrimitive.Root>
          <Pressable onPress={handlePreviousTap} style={{ width: 96, alignItems: 'center' }}>
            <Text variant="caption" tone="t3">
              {previousText}
            </Text>
          </Pressable>
          {renderFields()}
          {showRpe ? (
            <NumberDisplayField value={rpeVal} placeholder={rpePlace ?? undefined} focused={isFocused('rpe')} onPress={() => onFocus('rpe')} width={48} />
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('workout.setA11y', { n: String(displayIndex), weight: String(set.weightKg ?? ''), reps: String(set.reps ?? ''), status: set.completed ? t('workout.setDone') : t('workout.setTodo') })}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            hitSlop={8}
            style={[styles.check, { backgroundColor: set.completed ? c.success : 'transparent', borderColor: c.line }]}
          >
            <IconCheck size={16} color={set.completed ? c.ink : c.t1} />
          </Pressable>
          {isRecord ? (
            <View style={[styles.badge, { backgroundColor: c.primary }]}>
              <Text variant="caption" tone="ink">
                🏆
              </Text>
            </View>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { height: 48, overflow: 'hidden' },
  deleteBg: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'flex-end', paddingRight: 16 },
  row: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, gap: 4 },
  pressHighlight: { ...StyleSheet.absoluteFill },
  pill: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  popover: { padding: 8, gap: 4, borderWidth: 1, borderRadius: 12, width: 220 },
  check: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badge: { width: 28, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
});
