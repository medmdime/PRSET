import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Extrapolation, ZoomIn, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTranslation } from 'react-i18next';
import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';

import { RecordBadge } from '@/components/records/RecordBadge';
import { NumberDisplayField } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { IconCheck, IconTrash } from '@/components/ui/icons';
import { draftDisplay } from '@/domain/keypad';
import { placeholderFor, repsLabelFor } from '@/domain/placeholders';
import { haptics } from '@/lib/haptics';
import {
  DRAG_HYSTERESIS_PT,
  EASE_IN_OUT,
  EASE_OUT,
  SET_ROW_COLLAPSE_DELAY_MS,
  SWIPE_DELETE_FLICK_PT_S,
  SWIPE_DELETE_THRESHOLD_PT,
  SWIPE_OVERSHOOT_FRICTION,
  duration,
  spring,
} from '@/theme/motion';
import { radius, space } from '@/theme/tokens';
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

/**
 * Sets that left through the swipe. When one of them comes back (the undo of
 * the toast), its row mounts collapsed and grows in, like a new set.
 */
const swipedAway = new Set<string>();

/** While `present` is 1 the row is not constrained: it takes the height of its content. */
const UNCONSTRAINED = 10000;

/** Side of the check box: the height of the value cells of the row. */
const CHECK_SIZE = 40;
/** The box is 40 pt; with this it answers on 48 pt (the logger's touch target) without reaching into the cell on its left. */
const CHECK_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 8 } as const;

/** The record badge pops in once, when the set becomes a record. Built once (layout-animation builders are not cheap). */
const BADGE_IN = ZoomIn.duration(duration.base).easing(EASE_OUT);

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
  animateIn,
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
  /** The set was added after its table was drawn: the row grows in instead of appearing. */
  animateIn: boolean;
}) {
  const { t } = useTranslation();
  const { c, a11y } = useTheme();
  const reduceMotion = a11y.reduceMotion;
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
  const dragStart = useSharedValue(0);
  const engagedSv = useSharedValue(false);
  const trashScale = useSharedValue(1);
  /** True from the release that deletes: the row no longer answers the finger. */
  const leaving = useSharedValue(false);
  const rowWidth = useSharedValue(0);
  const rowHeight = useSharedValue(0);
  // 1 = in the table, 0 = collapsed. The height of the row and its opacity
  // follow it, so the rows below (and the blocks below) move with real layout:
  // nothing jumps when a set is added or removed.
  const [startsCollapsed] = useState(() => animateIn || swipedAway.has(setId));
  const present = useSharedValue(startsCollapsed ? 0 : 1);
  const needsEnter = useRef(startsCollapsed);
  // 1 = validated. One value drives the fill of the row and the check button;
  // no colour of the row depends on React state.
  const done = useSharedValue(completed ? 1 : 0);
  const checkScale = useSharedValue(1);
  /** What the row currently shows (or is animating to), to tell a real change of `completed` from our own. */
  const shownDone = useRef(completed);
  const press = useRef<{ committed: boolean } | null>(null);

  useEffect(() => {
    swipedAway.delete(setId);
  }, [setId]);

  const showDone = useCallback(
    (on: boolean, pop: boolean) => {
      shownDone.current = on;
      // Reduced motion: both springs land at once — instant fill, no pop.
      done.set(withSpring(on ? 1 : 0, spring('ui')));
      if (pop) {
        checkScale.set(on ? 0.8 : 0.9);
        checkScale.set(withSpring(1, spring(on ? 'slam' : 'ui')));
      }
    },
    [done, checkScale],
  );

  // Validated from elsewhere ("validate all", the keyboard's ✓, an undo): follow the store.
  useEffect(() => {
    if (shownDone.current !== completed) showDone(completed, false);
  }, [completed, showDone]);

  const onInnerLayout = (e: LayoutChangeEvent) => {
    rowHeight.set(e.nativeEvent.layout.height);
    rowWidth.set(e.nativeEvent.layout.width);
    if (needsEnter.current) {
      needsEnter.current = false;
      present.set(withTiming(1, { duration: duration.base, easing: EASE_OUT }));
    }
  };

  // Runs once the row has collapsed: the store removes the set, the toast offers the undo.
  const onDelete = useCallback(() => {
    swipedAway.add(setId);
    showToast({ message: t('workout.setDeleted'), action: { label: t('common.undo'), onPress: () => restoreSet(setId) } });
    deleteSet(setId).catch(() => {
      // The set is still there: give the row back.
      swipedAway.delete(setId);
      leaving.set(false);
      translateX.set(0);
      present.set(withTiming(1, { duration: duration.base, easing: EASE_OUT }));
    });
  }, [deleteSet, restoreSet, setId, t, leaving, translateX, present]);

  // Created once: the worklets only touch shared values. The row follows the
  // finger 1:1 up to the threshold, then with resistance; the destructive
  // surface comes in from the right edge with it. Released past the threshold
  // (or flicked), the row leaves, its height closes, then the set is removed.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX(-DRAG_HYSTERESIS_PT)
        .failOffsetX(DRAG_HYSTERESIS_PT)
        .failOffsetY([-10, 10])
        .onStart((e) => {
          // The gesture activates after the hysteresis: start from there, not with a jump.
          dragStart.set(e.translationX);
        })
        .onUpdate((e) => {
          if (leaving.get()) return;
          const raw = Math.min(0, e.translationX - dragStart.get());
          const over = -raw - SWIPE_DELETE_THRESHOLD_PT;
          translateX.set(over > 0 ? -(SWIPE_DELETE_THRESHOLD_PT + over * SWIPE_OVERSHOOT_FRICTION) : raw);
          const engaged = over > 0;
          if (engaged !== engagedSv.get()) {
            engagedSv.set(engaged);
            trashScale.set(withSpring(engaged ? 1.25 : 1, spring('ui')));
            // K-007: rigid haptic the moment the threshold is crossed.
            if (engaged) scheduleOnRN(haptics.rigid);
          }
        })
        .onEnd((e) => {
          if (leaving.get()) return;
          const flicked = e.velocityX < -SWIPE_DELETE_FLICK_PT_S && translateX.get() < -DRAG_HYSTERESIS_PT * 3;
          // A finger going back to the right cancels, wherever the row is.
          const shouldDelete = e.velocityX < 200 && (engagedSv.get() || flicked);
          if (!shouldDelete) {
            engagedSv.set(false);
            trashScale.set(withSpring(1, spring('ui')));
            translateX.set(withSpring(0, spring('ui', { velocity: e.velocityX })));
            return;
          }
          leaving.set(true);
          if (!engagedSv.get()) scheduleOnRN(haptics.rigid);
          if (reduceMotion) {
            present.set(0);
            scheduleOnRN(onDelete);
            return;
          }
          translateX.set(withSpring(-rowWidth.get(), spring('ui', { velocity: e.velocityX })));
          present.set(
            withDelay(
              SET_ROW_COLLAPSE_DELAY_MS,
              withTiming(0, { duration: duration.base, easing: EASE_IN_OUT }, (finished) => {
                if (finished) scheduleOnRN(onDelete);
              }),
            ),
          );
        }),
    [translateX, dragStart, engagedSv, trashScale, leaving, rowWidth, present, onDelete, reduceMotion],
  );

  // The same exit without the swipe, for the accessibility action "delete".
  const collapseAndDelete = () => {
    leaving.set(true);
    haptics.rigid();
    if (reduceMotion) {
      present.set(0);
      onDelete();
      return;
    }
    present.set(
      withTiming(0, { duration: duration.base, easing: EASE_IN_OUT }, (finished) => {
        if (finished) scheduleOnRN(onDelete);
      }),
    );
  };

  const animatedWrapper = useAnimatedStyle(() => {
    const p = present.get();
    return { maxHeight: p >= 1 ? UNCONSTRAINED : rowHeight.get() * p, opacity: p };
  });
  const animatedRow = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));
  // The destructive surface is as wide as the row and sits against its right
  // edge: it is uncovered exactly as far as the row has moved.
  const animatedDeleteBg = useAnimatedStyle(() => {
    const tx = translateX.get();
    return { opacity: tx < 0 ? 1 : 0, transform: [{ translateX: Math.max(0, rowWidth.get() + tx) }] };
  });
  const animatedTrash = useAnimatedStyle(() => {
    const pulled = -translateX.get();
    return {
      // From the moment the row has cleared the glyph's place, to two thirds of the threshold.
      opacity: interpolate(pulled, [36, 64], [0, 1], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(pulled, [36, 64], [0.6, 1], Extrapolation.CLAMP) * trashScale.get() }],
    };
  });
  // The fill sweeps from the check button (right) across the whole row.
  const animatedFill = useAnimatedStyle(() => {
    const d = Math.min(1, Math.max(0, done.get()));
    return { opacity: Math.min(1, d * 3), transform: [{ scaleX: Math.max(0.001, d) }] };
  });
  const animatedCheck = useAnimatedStyle(() => ({ transform: [{ scale: checkScale.get() }] }));
  const animatedCheckFill = useAnimatedStyle(() => {
    const d = Math.min(1, Math.max(0, done.get()));
    return { opacity: d, transform: [{ scale: 0.6 + 0.4 * d }] };
  });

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

  // Feedback at press-down (fill, pop, haptic); the set is written when the
  // press completes. A press that turns into a swipe or a scroll is cancelled
  // by the gesture: the fill goes back and nothing was validated (M-021 §7).
  const handlePressIn = () => {
    press.current = { committed: false };
    haptics.light();
    showDone(!completed, true);
  };

  const handlePress = () => {
    const p = press.current;
    if (p) p.committed = true;
    else {
      // Activated without a touch (VoiceOver, switch control): no press-down happened.
      haptics.light();
      showDone(!completed, true);
    }
    const patch = commitPlaceholders();
    toggleSet(setId, patch as unknown as Partial<WorkoutSet>)
      .then((res) => {
        if (res === 'completed') void useTimer.getState().onSetCompleted(workoutExerciseId, Number(setNumber) || index + 1);
      })
      .catch(() => showDone(completed, false));
  };

  // The press-out and the press do not come in a fixed order (a short tap
  // delays the press-out), so the cancel is decided one tick later.
  const handlePressOut = () => {
    const p = press.current;
    if (!p) return;
    setTimeout(() => {
      if (press.current === p) press.current = null;
      if (!p.committed) showDone(completed, false);
    }, 0);
  };

  const handleCheckAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'delete') collapseAndDelete();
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
      return <NumberDisplayField value={durationVal} placeholder={durationPlaceAlt ?? undefined} focused={isFocused('duration')} onPress={() => onFocus(setId, 'duration')} width={64} flat={completed} />;
    }
    if (measureType === 'cardio') {
      return (
        <>
          <NumberDisplayField value={distanceVal} placeholder={distancePlace ?? undefined} focused={isFocused('distance')} onPress={() => onFocus(setId, 'distance')} width={52} flat={completed} />
          <NumberDisplayField value={durationVal} placeholder={durationPlaceAlt ?? undefined} focused={isFocused('duration')} onPress={() => onFocus(setId, 'duration')} width={52} flat={completed} />
        </>
      );
    }
    return (
      <>
        <NumberDisplayField value={weightVal} placeholder={weightPlace ?? undefined} focused={isFocused('weight')} onPress={() => onFocus(setId, 'weight')} width={52} flat={completed} />
        <NumberDisplayField value={repsVal} placeholder={repsPlace ?? undefined} focused={isFocused('reps')} onPress={() => onFocus(setId, 'reps')} width={52} flat={completed} />
      </>
    );
  };

  return (
    <Animated.View style={[styles.wrapper, animatedWrapper]}>
      <View style={styles.inner} onLayout={onInnerLayout}>
      <View style={styles.clip}>
      {/* K-007: the revealed background is c.fail with a white trash glyph
          (c.t1 is white in the default dark register). */}
      <Animated.View pointerEvents="none" style={[styles.deleteBg, { backgroundColor: c.fail }, animatedDeleteBg]} />
      <Animated.View pointerEvents="none" style={[styles.trash, animatedTrash]}>
        <IconTrash size={20} color={c.t1} />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, animatedRow]}>
          <Animated.View pointerEvents="none" style={[styles.fill, { backgroundColor: c.successTint }, animatedFill]} />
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
            <Text variant="caption" tone="t3" numberOfLines={1} style={styles.prevText}>
              {previousText}
            </Text>
            {/* The record mark sits with the value it beat: clear of the check
                box, and no column moves when it appears. */}
            {isRecord ? (
              <Animated.View entering={BADGE_IN}>
                <RecordBadge size={20} />
              </Animated.View>
            ) : null}
          </Pressable>
          {renderFields()}
          {showRpe ? (
            <NumberDisplayField value={rpeVal} placeholder={rpePlace ?? undefined} focused={isFocused('rpe')} onPress={() => onFocus(setId, 'rpe')} width={44} flat={completed} />
          ) : null}
          {/* The check is a box of the kit, the same height, radius and
              hairline as the value cells beside it; it fills with `success`
              when the set is validated. */}
          <View style={styles.checkCell}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('workout.setA11y', { n: String(displayIndex), weight: weightA11y, reps: repsA11y, status: completed ? t('workout.setDone') : t('workout.setTodo') })}
              accessibilityState={{ selected: completed }}
              accessibilityActions={[{ name: 'delete', label: t('workout.deleteSet') }]}
              onAccessibilityAction={handleCheckAction}
              onPressIn={handlePressIn}
              onPress={handlePress}
              onPressOut={handlePressOut}
              hitSlop={CHECK_HIT_SLOP}
            >
              <Animated.View style={[styles.check, { borderColor: c.line, backgroundColor: c.s2 }, animatedCheck]}>
                <IconCheck size={18} color={c.t3} />
                <Animated.View style={[styles.checkFill, { backgroundColor: c.success }, animatedCheckFill]}>
                  <IconCheck size={18} color={c.ink} />
                </Animated.View>
              </Animated.View>
            </Pressable>
          </View>
        </Animated.View>
      </GestureDetector>
      </View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // T-111 font-scale audit: rows are min-height, never fixed — at 130 % they
  // grow in height instead of truncating (no numberOfLines anywhere in the row).
  // Three boxes: `wrapper` is the animated height (add / delete), `inner`
  // carries the gap above the row so it opens and closes with it, `clip`
  // rounds the row and hides what the swipe pushes out.
  wrapper: { overflow: 'hidden' },
  inner: { paddingTop: space.xs },
  clip: { minHeight: 48, overflow: 'hidden', borderRadius: radius.row },
  deleteBg: { ...StyleSheet.absoluteFill },
  trash: { position: 'absolute', top: 0, bottom: 0, right: space.lg, justifyContent: 'center' },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xs, gap: space.sm },
  fill: { ...StyleSheet.absoluteFill, transformOrigin: 'right center' },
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
  prevCell: { flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs },
  prevText: { flexShrink: 1 },
  // Same box as a value cell (`NumberDisplayField`: 40 high, `radius.md`, `s2` + hairline).
  check: { width: CHECK_SIZE, height: CHECK_SIZE, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  // Covers the box, hairline included, when the set is validated.
  checkFill: {
    position: 'absolute',
    top: -StyleSheet.hairlineWidth,
    left: -StyleSheet.hairlineWidth,
    right: -StyleSheet.hairlineWidth,
    bottom: -StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCell: { width: CHECK_SIZE, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
