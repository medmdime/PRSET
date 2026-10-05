import React, { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTranslation } from 'react-i18next';
import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';

import { NumberDisplayField } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { IconCheck, IconTrash } from '@/components/ui/icons';
import { draftDisplay } from '@/domain/keypad';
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
  // The focused cell shows what is being typed, key by key. Only the row that
  // holds the focus reads the draft, so a key press re-renders one row.
  const draft = useLoggerUi((s) => (s.focusedField?.setId === setId ? s.draft : null));
  const weightUnit = useSettings((s) => s.weightUnit);
  const previousAsPlaceholder = useSettings((s) => s.previousAsPlaceholder);
  const locale = useLocale();
  const updateSet = useActiveWorkout((s) => s.updateSet);
  const toggleSet = useActiveWorkout((s) => s.toggleSet);
  const deleteSet = useActiveWorkout((s) => s.deleteSet);
  const restoreSet = useActiveWorkout((s) => s.restoreSet);
  const translateX = useSharedValue(0);
  const engagedSv = useSharedValue(false);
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
          // K-007: rigid haptic the moment the threshold is crossed (before
          // delete), not only after. scheduleOnRN(haptics.rigid) follows the
          // celebration.tsx precedent; the engaged guard fires it once.
          const engaged = Math.abs(raw) > SWIPE_DELETE_THRESHOLD_PT;
          if (engaged && !engagedSv.get()) scheduleOnRN(haptics.rigid);
          engagedSv.set(engaged);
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
  const shown = (field: SetRowField, saved: string | null) => (draft != null && focused?.field === field ? draftDisplay(field, draft) : saved);
  const weightVal = shown('weight', weightKg != null ? formatNumber(kgToUnit(weightKg, weightUnit), locale, 1) : null);
  const repsVal = shown('reps', reps != null ? String(reps) : null);
  const durationVal = shown('duration', durationS != null ? formatChrono(durationS) : null);
  const distanceVal = shown('distance', distanceM != null ? formatNumber(distanceM / 1000, locale, 1) : null);
  const rpeVal = shown('rpe', rpe != null ? String(rpe).replace('.', ',') : null);

  const weightPlace = weightPlaceholder != null ? formatNumber(kgToUnit(weightPlaceholder, weightUnit), locale, 1) : null;
  const repsLabel = repsLabelFor(targetLike);
  const repsPlace = repsLabel ?? (repsPlaceholder != null ? String(repsPlaceholder) : null);
  const durationPlaceAlt = durationPlaceholder != null ? formatChrono(durationPlaceholder as number) : null;
  const distancePlace = distancePlaceholder != null ? formatNumber((distancePlaceholder as number) / 1000, locale, 1) : null;
  const rpePlace = rpePlaceholder != null ? String(rpePlaceholder).replace('.', ',') : null;

  const typeColor = setType === 'W' ? c.warm : setType === 'F' ? c.fail : setType === 'D' ? c.drop : null;
  const shortLabel = setType === 'W' ? t('setTypes.short.W') : setType === 'F' ? t('setTypes.short.F') : setType === 'D' ? t('setTypes.short.D') : '—';
  // K-007: native set-type menu (Normal / Échauffement / Échec / Drop). The
  // current type shows the system checkmark; delete lives on the swipe only.
  const menuActions: MenuAction[] = [
    { id: 'N', title: t('workout.setTypes.N'), state: setType === 'N' ? 'on' : 'off' },
    { id: 'W', title: t('workout.setTypes.W'), state: setType === 'W' ? 'on' : 'off' },
    { id: 'F', title: t('workout.setTypes.F'), state: setType === 'F' ? 'on' : 'off' },
    { id: 'D', title: t('workout.setTypes.D'), state: setType === 'D' ? 'on' : 'off' },
  ];
  const onPressMenuAction = (event: NativeActionEvent) => {
    updateSet(setId, { setType: event.nativeEvent.event as SetType } as unknown as Partial<WorkoutSet>);
  };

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
    // K-007: inputs shrink to fit a 393-pt phone (52 pt, duration 64 pt).
    if (measureType === 'duration') {
      return <NumberDisplayField value={durationVal} placeholder={durationPlaceAlt ?? undefined} focused={isFocused('duration')} onPress={() => onFocus(setId, 'duration')} width={64} />;
    }
    if (measureType === 'cardio') {
      return (
        <>
          <NumberDisplayField value={distanceVal} placeholder={distancePlace ?? undefined} focused={isFocused('distance')} onPress={() => onFocus(setId, 'distance')} width={52} />
          <NumberDisplayField value={durationVal} placeholder={durationPlaceAlt ?? undefined} focused={isFocused('duration')} onPress={() => onFocus(setId, 'duration')} width={52} />
        </>
      );
    }
    return (
      <>
        <NumberDisplayField value={weightVal} placeholder={weightPlace ?? undefined} focused={isFocused('weight')} onPress={() => onFocus(setId, 'weight')} width={52} />
        <NumberDisplayField value={repsVal} placeholder={repsPlace ?? undefined} focused={isFocused('reps')} onPress={() => onFocus(setId, 'reps')} width={52} />
      </>
    );
  };

  return (
    <View style={styles.wrapper}>
      {/* K-007: the revealed background is c.fail with a white trash glyph
          (c.t1 is white in the default dark register). */}
      <Animated.View style={[styles.deleteBg, { backgroundColor: c.fail }, animatedDeleteBg]}>
        <IconTrash size={20} color={c.t1} />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, animatedRow, { backgroundColor: completed ? withAlpha(c.success, 0.08) : 'transparent' }]}>
          <Animated.View pointerEvents="none" style={[styles.pressHighlight, { backgroundColor: withAlpha(c.success, 0.08) }, animatedHighlight]} />
          {/* K-007: the série cell opens the native MenuView (same pattern as
              WorkoutCard's ⋯ menu); the popover and its overlay are gone. */}
          <MenuView title={t('workout.setTypeSheetTitle')} actions={menuActions} onPressAction={onPressMenuAction} style={styles.serieMenu}>
            {/* G-067: SÉRIE shows the set number plus the W/F/D pill (never "—" — that is the detail screen's convention). */}
            <View style={styles.serieCell} accessibilityRole="button" accessibilityLabel={t('workout.setTypeSheetTitle')}>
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
            </View>
          </MenuView>
          <Pressable onPress={handlePreviousTap} style={styles.prevCell}>
            <Text variant="caption" tone="t3" numberOfLines={1}>
              {previousText}
            </Text>
          </Pressable>
          {renderFields()}
          {showRpe ? (
            <NumberDisplayField value={rpeVal} placeholder={rpePlace ?? undefined} focused={isFocused('rpe')} onPress={() => onFocus(setId, 'rpe')} width={44} />
          ) : null}
          {/* K-007: ✓ is 36 pt inside a 40-pt cell (board grid tightened to
              fit 393 pt); the PR flag is an absolute corner so nothing
              renders past the card padding. */}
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
  // K-007: the série slot is a fixed 52 pt (num min 20 + gap 4 + pill 28),
  // so the column stays aligned across rows; MenuView owns the tap, hence a
  // plain View trigger (WorkoutCard ⋯ pattern).
  serieMenu: { width: 52, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  serieCell: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, minHeight: 44 },
  setNum: { minWidth: 20, textAlign: 'center' },
  pill: { width: 28, height: 28, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  // K-007: PRÉCÉDENT is the flexible column — it takes whatever the fixed
  // columns leave of the measured row width (one Yoga pass, no JS remeasure),
  // so the ✓ never leaves the card on a 393-pt phone.
  prevCell: { flex: 1, minWidth: 0, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  check: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkCell: { width: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 0, right: 0, width: 28, height: 16, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
