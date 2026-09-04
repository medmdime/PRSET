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
import type { MeasureType } from '@/domain/enums';
import * as PopoverPrimitive from '@rn-primitives/popover';
import type { TriggerRef } from '@rn-primitives/popover';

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
  onFocus: (field: 'weight' | 'reps' | 'duration' | 'distance' | 'rpe') => void;
  workoutExerciseId: string;
  setNumber: number;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  // G-058: per-row focus slice — rows whose set is not focused get null on
  // every focus change and therefore do not re-render.
  const focused = useLoggerUi((s) => (s.focusedField?.setId === set.id ? s.focusedField : null));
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
    deleteSet(set.id);
    showToast({ message: t('workout.setDeleted'), action: { label: t('common.undo'), onPress: () => restoreSet(set.id) } });
    haptics.rigid();
  }, [deleteSet, restoreSet, set.id, t]);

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

  const weightPlaceholder = placeholderFor('weight', target as unknown as { weightKg?: number | null }, previous, previousAsPlaceholder);
  const repsPlaceholder = placeholderFor('reps', target as unknown as { repsMin?: number | null; repsMax?: number | null }, previous, previousAsPlaceholder);
  const durationPlaceholder = placeholderFor('duration', target as unknown as { durationS?: number | null }, previous, previousAsPlaceholder);
  const distancePlaceholder = placeholderFor('distance', target as unknown as { distanceM?: number | null }, previous, previousAsPlaceholder);
  const rpePlaceholder = placeholderFor('rpe', target as unknown as { rpe?: number | null }, previous, previousAsPlaceholder);

  // G-067: values, placeholders and previous cells show at most 1 decimal
  // in the user's locale — never a raw or 2-decimal conversion.
  const weightVal = set.weightKg != null ? formatNumber(kgToUnit(set.weightKg, weightUnit), locale, 1) : null;
  const repsVal = set.reps != null ? String(set.reps) : null;
  const durationVal = set.durationS != null ? formatChrono(set.durationS) : null;
  const distanceVal = set.distanceM != null ? formatNumber(set.distanceM / 1000, locale, 1) : null;
  const rpeVal = set.rpe != null ? String(set.rpe).replace('.', ',') : null;

  const weightPlace = weightPlaceholder != null ? formatNumber(kgToUnit(weightPlaceholder, weightUnit), locale, 1) : null;
  const repsLabel = repsLabelFor(target as unknown as { repsMin?: number | null; repsMax?: number | null });
  const repsPlace = repsLabel ?? (repsPlaceholder != null ? String(repsPlaceholder) : null);
  const durationPlaceAlt = durationPlaceholder != null ? formatChrono(durationPlaceholder as number) : null;
  const distancePlace = distancePlaceholder != null ? formatNumber((distancePlaceholder as number) / 1000, locale, 1) : null;
  const rpePlace = rpePlaceholder != null ? String(rpePlaceholder).replace('.', ',') : null;

  const typeColor = set.setType === 'W' ? c.warm : set.setType === 'F' ? c.fail : set.setType === 'D' ? c.drop : null;
  const shortLabel = set.setType === 'W' ? t('setTypes.short.W') : set.setType === 'F' ? t('setTypes.short.F') : set.setType === 'D' ? t('setTypes.short.D') : '—';
  const typeRows = [
    { key: 'W' as const, letter: t('setTypes.short.W'), name: t('workout.setTypes.W'), desc: t('workout.setTypes.WDesc'), dot: c.warm },
    { key: 'N' as const, letter: '—', name: t('workout.setTypes.N'), desc: t('workout.setTypes.NDesc'), dot: null as string | null },
    { key: 'F' as const, letter: t('setTypes.short.F'), name: t('workout.setTypes.F'), desc: t('workout.setTypes.FDesc'), dot: c.fail },
    { key: 'D' as const, letter: t('setTypes.short.D'), name: t('workout.setTypes.D'), desc: t('workout.setTypes.DDesc'), dot: c.drop },
  ];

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
      const km = previous.distanceM != null ? formatNumber(previous.distanceM / 1000, locale, 1) : '—';
      const tm = previous.durationS != null ? formatChrono(previous.durationS) : '—';
      return `${km} · ${tm}`;
    }
    return `${previous.weightKg != null ? formatNumber(kgToUnit(previous.weightKg, weightUnit), locale, 1) : '—'} × ${previous.reps ?? '—'}`;
  })();

  // G-067: the row announces its values (or "vide") in the user's unit.
  const weightA11y = set.weightKg != null ? `${formatNumber(kgToUnit(set.weightKg, weightUnit), locale, 1)} ${weightUnit}` : t('workout.setEmpty');
  const repsA11y = set.reps != null ? t('workout.setReps', { count: set.reps }) : t('workout.setEmpty');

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
      <Animated.View style={[styles.deleteBg, { backgroundColor: c.fail }, animatedDeleteBg]} />
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, animatedRow, { backgroundColor: set.completed ? withAlpha(c.success, 0.08) : 'transparent' }]}>
          <Animated.View pointerEvents="none" style={[styles.pressHighlight, { backgroundColor: withAlpha(c.success, 0.08) }, animatedHighlight]} />
          <PopoverPrimitive.Root>
            <PopoverPrimitive.Trigger ref={typeTriggerRef} asChild>
              {/* G-067: SÉRIE shows the set number plus the W/F/D pill (never "—" — that is the detail screen's convention). */}
              <Pressable hitSlop={10} style={styles.serieCell} accessibilityRole="button" accessibilityLabel={t('workout.setTypeSheetTitle')}>
                {set.setType === 'W' ? null : (
                  <Text variant="caption" tabular tone="t1" numberOfLines={1} style={styles.setNum}>
                    {displayIndex}
                  </Text>
                )}
                {set.setType === 'N' ? null : (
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
                      updateSet(set.id, { setType: row.key } as unknown as Partial<WorkoutSet>);
                      typeTriggerRef.current?.close();
                    }}
                    style={[styles.typeRow, { borderColor: set.setType === row.key ? c.edge : c.line }]}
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
            <NumberDisplayField value={rpeVal} placeholder={rpePlace ?? undefined} focused={isFocused('rpe')} onPress={() => onFocus('rpe')} width={48} />
          ) : null}
          {/* G-068: ✓ + PR flag share one 48-pt cell (board grid); the flag
              is an absolute corner so nothing renders past the card padding. */}
          <View style={styles.checkCell}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('workout.setA11y', { n: String(displayIndex), weight: weightA11y, reps: repsA11y, status: set.completed ? t('workout.setDone') : t('workout.setTodo') })}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              hitSlop={10}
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
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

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
