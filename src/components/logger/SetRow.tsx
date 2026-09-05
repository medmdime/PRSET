import React, { useCallback, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTranslation } from 'react-i18next';

import { NumberDisplayField } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { IconCheck } from '@/components/ui/icons';
import { placeholderFor, repsLabelFor } from '@/domain/placeholders';
import { haptics } from '@/lib/haptics';
import { DRAG_HYSTERESIS_PT, SWIPE_DELETE_THRESHOLD_PT, spring } from '@/theme/motion';
import { radius, space, withAlpha } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { formatChrono, formatNumber, kgToUnit } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useActiveWorkout } from '@/store/active-workout';
import { showToast } from '@/store/toast';
import { useLoggerUi } from '@/store/logger-ui';
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import type { WorkoutSet } from '@/db/schema';
import type { MeasureType, SetType } from '@/domain/enums';
import * as PopoverPrimitive from '@rn-primitives/popover';
import type { TriggerRef } from '@rn-primitives/popover';

export type SetRowField = 'weight' | 'reps' | 'duration' | 'distance' | 'rpe';

// I-006: memoised on primitive props only (plus one stable onFocus ref), so a
// keystroke re-render of one row never cascades to its siblings. No object
// props: the store row and its previous/target are flattened by SetTable.
export const SetRow = React.memo(function SetRow({
  setId,
  setType,
  completed,
  weightKg,
  reps,
  durationS,
  distanceM,
  rpe,
  index,
  displayIndex,
  measureType,
  prevWeightKg,
  prevReps,
  prevDurationS,
  prevDistanceM,
  prevRpe,
  targetWeightKg,
  targetRepsMin,
  targetRepsMax,
  targetDurationS,
  targetDistanceM,
  targetRpe,
  isRecord,
  showRpe,
  onFocus,
  workoutExerciseId,
  setNumber,
}: {
  setId: string;
  setType: SetType;
  completed: boolean;
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
  rpe: number | null;
  index: number;
  displayIndex: string | number;
  measureType: MeasureType;
  prevWeightKg: number | null;
  prevReps: number | null;
  prevDurationS: number | null;
  prevDistanceM: number | null;
  prevRpe: number | null;
  targetWeightKg: number | null;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  targetDurationS: number | null;
  targetDistanceM: number | null;
  targetRpe: number | null;
  isRecord: boolean;
  showRpe: boolean;
  onFocus: (setId: string, field: SetRowField) => void;
  workoutExerciseId: string;
  setNumber: number;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  // G-058: per-row focus slice — rows whose set is not focused get null on
  // every focus change and therefore do not re-render.
  const focused = useLoggerUi((s) => (s.focusedField?.setId === setId ? s.focusedField : null));
  const weightUnit = useSettings((s) => s.weightUnit);
  const previousAsPlaceholder = useSettings((s) => s.previousAsPlaceholder);
  const locale = useLocale();
  const updateSet = useActiveWorkout((s) => s.updateSet);
  const toggleSet = useActiveWorkout((s) => s.toggleSet);
  const deleteSet = useActiveWorkout((s) => s.deleteSet);
  const restoreSet = useActiveWorkout((s) => s.restoreSet);
  const translateX = useSharedValue(0);
  const engagedSv = useSharedValue(false);
  const typeTriggerRef = useRef<TriggerRef>(null);
  const rowBg = useSharedValue(0);

  const onDelete = useCallback(() => {
    deleteSet(setId);
    showToast({ message: t('workout.setDeleted'), action: { label: t('common.undo'), onPress: () => restoreSet(setId) } });
    haptics.rigid();
  }, [deleteSet, restoreSet, setId, t]);

  // Created once: the worklet only touches shared values — the "engaged"
  // highlight is a shared value driving an Animated.View opacity, never React
  // state. Past the delete threshold the clamp yields with rubber-band
  // resistance instead of a hard stop.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
        .failOffsetY([-10, 10])
        .onUpdate((e) => {
          const raw = Math.min(0, Math.max(-160, e.translationX));
          const over = Math.abs(raw) - SWIPE_DELETE_THRESHOLD_PT;
          translateX.set(over > 0 ? -(SWIPE_DELETE_THRESHOLD_PT + over * 0.4) : raw);
          engagedSv.set(Math.abs(raw) > SWIPE_DELETE_THRESHOLD_PT);
        })
        .onEnd((e) => {
          const shouldDelete = (Math.abs(e.velocityX) > 200 && e.velocityX < 0) || (Math.abs(e.velocityX) <= 200 && translateX.get() < -SWIPE_DELETE_THRESHOLD_PT);
          const shouldCancel = (Math.abs(e.velocityX) > 200 && e.velocityX > 0) || !shouldDelete;
          if (shouldDelete) {
            translateX.set(withSpring(-300, spring('ui', { velocity: e.velocityX })));
            scheduleOnRN(onDelete);
          } else if (shouldCancel) {
            translateX.set(withSpring(0, spring('ui', { velocity: e.velocityX })));
          }
        }),
    [translateX, engagedSv, onDelete],
  );

  const animatedRow = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));
  const animatedDeleteBg = useAnimatedStyle(() => ({ opacity: engagedSv.get() ? 1 : 0 }));
  const animatedHighlight = useAnimatedStyle(() => ({ opacity: rowBg.get() }));

  // placeholderFor reads a WorkoutSet-like previous and a target-like object;
  // both are rebuilt here from scalar props (plain consts — they never cross
  // the memo boundary, so they cost nothing to sibling rows).
  const previousLike = { weightKg: prevWeightKg, reps: prevReps, durationS: prevDurationS, distanceM: prevDistanceM, rpe: prevRpe } as unknown as WorkoutSet;
  const targetLike = { weightKg: targetWeightKg, repsMin: targetRepsMin, repsMax: targetRepsMax, durationS: targetDurationS, distanceM: targetDistanceM, rpe: targetRpe };
  const weightPlaceholder = placeholderFor('weight', targetLike, previousLike, previousAsPlaceholder);
  const repsPlaceholder = placeholderFor('reps', targetLike, previousLike, previousAsPlaceholder);
  const durationPlaceholder = placeholderFor('duration', targetLike, previousLike, previousAsPlaceholder);
  const distancePlaceholder = placeholderFor('distance', targetLike, previousLike, previousAsPlaceholder);
  const rpePlaceholder = placeholderFor('rpe', targetLike, previousLike, previousAsPlaceholder);

  // G-067: values, placeholders and previous cells show at most 1 decimal
  // in the user's locale — never a raw or 2-decimal conversion.
  const weightVal = weightKg != null ? formatNumber(kgToUnit(weightKg, weightUnit), locale, 1) : null;
  const repsVal = reps != null ? String(reps) : null;
  const durationVal = durationS != null ? formatChrono(durationS) : null;
  const distanceVal = distanceM != null ? formatNumber(distanceM / 1000, locale, 1) : null;
  const rpeVal = rpe != null ? String(rpe).replace('.', ',') : null;

  const weightPlace = weightPlaceholder != null ? formatNumber(kgToUnit(weightPlaceholder, weightUnit), locale, 1) : null;
  const repsLabel = repsLabelFor(targetLike);
  const repsPlace = repsLabel ?? (repsPlaceholder != null ? String(repsPlaceholder) : null);
  const durationPlaceAlt = durationPlaceholder != null ? formatChrono(durationPlaceholder as number) : null;
  const distancePlace = distancePlaceholder != null ? formatNumber((distancePlaceholder as number) / 1000, locale, 1) : null;
  const rpePlace = rpePlaceholder != null ? String(rpePlaceholder).replace('.', ',') : null;

  const typeColor = setType === 'W' ? c.warm : setType === 'F' ? c.fail : setType === 'D' ? c.drop : null;
  const shortLabel = setType === 'W' ? t('setTypes.short.W') : setType === 'F' ? t('setTypes.short.F') : setType === 'D' ? t('setTypes.short.D') : '—';
  const typeRows = [
    { key: 'W' as const, letter: t('setTypes.short.W'), name: t('workout.setTypes.W'), desc: t('workout.setTypes.WDesc'), dot: c.warm },
    { key: 'N' as const, letter: '—', name: t('workout.setTypes.N'), desc: t('workout.setTypes.NDesc'), dot: null as string | null },
    { key: 'F' as const, letter: t('setTypes.short.F'), name: t('workout.setTypes.F'), desc: t('workout.setTypes.FDesc'), dot: c.fail },
    { key: 'D' as const, letter: t('setTypes.short.D'), name: t('workout.setTypes.D'), desc: t('workout.setTypes.DDesc'), dot: c.drop },
  ];

  const commitPlaceholders = () => {
    const patch: Record<string, number | null> = {};
    if (weightKg == null && weightPlaceholder != null) patch.weightKg = weightPlaceholder as number;
    if (reps == null && repsPlaceholder != null) patch.reps = repsPlaceholder as number;
    if (durationS == null && durationPlaceholder != null) patch.durationS = durationPlaceholder as number;
    if (distanceM == null && distancePlaceholder != null) patch.distanceM = distancePlaceholder as number;
    if (rpe == null && rpePlaceholder != null) patch.rpe = rpePlaceholder as number;
    return patch;
  };

  const handlePressIn = () => {
    haptics.light();
    rowBg.set(withSpring(0.08, spring('ui')));
    const patch = commitPlaceholders();
    void toggleSet(setId, patch as unknown as Partial<WorkoutSet>).then((res) => {
      if (res === 'completed') void useTimer.getState().onSetCompleted(workoutExerciseId, Number(setNumber) || index + 1);
    });
  };

  const handlePressOut = () => {
    rowBg.set(withSpring(0, spring('ui')));
  };

  const handlePreviousTap = () => {
    if (prevWeightKg == null && prevReps == null && prevDurationS == null && prevDistanceM == null) return;
    updateSet(setId, { weightKg: prevWeightKg, reps: prevReps, durationS: prevDurationS, distanceM: prevDistanceM } as unknown as Partial<WorkoutSet>);
  };

  const previousText = (() => {
    if (prevWeightKg == null && prevReps == null && prevDurationS == null && prevDistanceM == null) return '—';
    if (measureType === 'duration') return prevDurationS != null ? formatChrono(prevDurationS) : '—';
    if (measureType === 'cardio') {
      const km = prevDistanceM != null ? formatNumber(prevDistanceM / 1000, locale, 1) : '—';
      const tm = prevDurationS != null ? formatChrono(prevDurationS) : '—';
      return `${km} · ${tm}`;
    }
    return `${prevWeightKg != null ? formatNumber(kgToUnit(prevWeightKg, weightUnit), locale, 1) : '—'} × ${prevReps ?? '—'}`;
  })();

  // G-067: the row announces its values (or "vide") in the user's unit.
  const weightA11y = weightKg != null ? `${formatNumber(kgToUnit(weightKg, weightUnit), locale, 1)} ${weightUnit}` : t('workout.setEmpty');
  const repsA11y = reps != null ? t('workout.setReps', { count: reps }) : t('workout.setEmpty');

  const isFocused = (field: string) => focused?.setId === setId && focused?.field === field;

  const renderFields = () => {
    if (measureType === 'duration') {
      return <NumberDisplayField value={durationVal} placeholder={durationPlaceAlt ?? undefined} focused={isFocused('duration')} onPress={() => onFocus(setId, 'duration')} width={96} />;
    }
    if (measureType === 'cardio') {
      return (
        <>
          <NumberDisplayField value={distanceVal} placeholder={distancePlace ?? undefined} focused={isFocused('distance')} onPress={() => onFocus(setId, 'distance')} width={64} />
          <NumberDisplayField value={durationVal} placeholder={durationPlaceAlt ?? undefined} focused={isFocused('duration')} onPress={() => onFocus(setId, 'duration')} width={64} />
        </>
      );
    }
    return (
      <>
        <NumberDisplayField value={weightVal} placeholder={weightPlace ?? undefined} focused={isFocused('weight')} onPress={() => onFocus(setId, 'weight')} width={64} />
        <NumberDisplayField value={repsVal} placeholder={repsPlace ?? undefined} focused={isFocused('reps')} onPress={() => onFocus(setId, 'reps')} width={64} />
      </>
    );
  };

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.deleteBg, { backgroundColor: c.fail }, animatedDeleteBg]} />
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, animatedRow, { backgroundColor: completed ? withAlpha(c.success, 0.08) : 'transparent' }]}>
          <Animated.View pointerEvents="none" style={[styles.pressHighlight, { backgroundColor: withAlpha(c.success, 0.08) }, animatedHighlight]} />
          <PopoverPrimitive.Root>
            <PopoverPrimitive.Trigger ref={typeTriggerRef} asChild>
              {/* G-067: SÉRIE shows the set number plus the W/F/D pill (never "—" — that is the detail screen's convention). */}
              <Pressable hitSlop={10} style={styles.serieCell} accessibilityRole="button" accessibilityLabel={t('workout.setTypeSheetTitle')}>
                {setType === 'W' ? null : (
                  <Text variant="caption" tabular tone="t1" numberOfLines={1} style={styles.setNum}>
                    {displayIndex}
                  </Text>
                )}
                {setType === 'N' ? null : (
                  <View style={[styles.pill, { borderColor: c.line, backgroundColor: typeColor ?? 'transparent' }]}>
                    <Text variant="caption" tone="ink">
                      {shortLabel}
                    </Text>
                  </View>
                )}
              </Pressable>
            </PopoverPrimitive.Trigger>
            <PopoverPrimitive.Portal>
              <PopoverPrimitive.Overlay style={StyleSheet.absoluteFill as unknown as Record<string, unknown> as never} />
              <PopoverPrimitive.Content style={{ ...styles.popover, backgroundColor: c.s2, borderColor: c.line } as unknown as never}>
                <Text variant="headline">{t('workout.setTypeSheetTitle')}</Text>
                {typeRows.map((row) => (
                  <Pressable
                    key={row.key}
                    accessibilityRole="button"
                    accessibilityLabel={`${row.letter} — ${row.name}`}
                    onPress={() => {
                      updateSet(setId, { setType: row.key } as unknown as Partial<WorkoutSet>);
                      typeTriggerRef.current?.close();
                    }}
                    style={[styles.typeRow, { borderColor: setType === row.key ? c.edge : c.line }]}
                  >
                    <View style={[styles.typeDot, { backgroundColor: row.dot ?? 'transparent', borderColor: c.line }]} />
                    <Text variant="headline">{row.letter}</Text>
                    <View style={styles.typeTexts}>
                      <Text variant="bodySm">{row.name}</Text>
                      <Text variant="caption" tone="t3">
                        {row.desc}
                      </Text>
                    </View>
                  </Pressable>
                ))}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('workout.deleteSet')}
                  onPress={() => {
                    typeTriggerRef.current?.close();
                    onDelete();
                  }}
                  style={[styles.typeRow, { borderColor: c.fail }]}
                >
                  <Text variant="bodySm" tone="fail">
                    {t('workout.deleteSet')}
                  </Text>
                </Pressable>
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
            <NumberDisplayField value={rpeVal} placeholder={rpePlace ?? undefined} focused={isFocused('rpe')} onPress={() => onFocus(setId, 'rpe')} width={48} />
          ) : null}
          {/* G-068: ✓ + PR flag share one 48-pt cell (board grid); the flag
              is an absolute corner so nothing renders past the card padding. */}
          <View style={styles.checkCell}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('workout.setA11y', { n: String(displayIndex), weight: weightA11y, reps: repsA11y, status: completed ? t('workout.setDone') : t('workout.setTodo') })}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              hitSlop={10}
              style={[styles.check, { backgroundColor: completed ? c.success : 'transparent', borderColor: c.line }]}
            >
              <IconCheck size={16} color={completed ? c.ink : c.t1} />
            </Pressable>
            {isRecord ? (
              <View style={[styles.badge, { backgroundColor: c.primary }]}>
                <Text variant="caption" tone="ink">
                  🏆
                </Text>
              </View>
            ) : null}
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
});

const styles = StyleSheet.create({
  // T-111 font-scale audit: rows are min-height, never fixed — at 130 % they
  // grow in height instead of truncating (no numberOfLines anywhere in the row).
  wrapper: { minHeight: 48, overflow: 'hidden' },
  deleteBg: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'flex-end', paddingRight: space.lg },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xs, gap: space.sm, borderRadius: radius.row },
  pressHighlight: { ...StyleSheet.absoluteFill },
  serieCell: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, minWidth: 40, minHeight: 44 },
  setNum: { minWidth: 16, textAlign: 'center' },
  pill: { width: 28, height: 28, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  popover: { padding: space.md, gap: space.sm, borderWidth: 1, borderRadius: radius.md, width: 280 },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: space.s10, padding: space.s10, borderWidth: 1, borderRadius: radius.row },
  typeDot: { width: 10, height: 10, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
  typeTexts: { flex: 1, gap: space.xxs },
  check: { width: 32, height: 32, borderRadius: radius.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  // G-068: the 48-pt ✓ column of the board grid (40 · 96 · 64 · 64 · 48);
  // the PR flag pins to its corner, inside the cell.
  checkCell: { width: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 0, right: 0, width: 28, height: 16, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
