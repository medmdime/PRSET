import React, { useEffect, useRef } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { useRouter, useFocusEffect, useSegments } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { resolveExercise } from '@/catalog/index';
import { prefetchMediaKey } from '@/lib/media';
import { LoggerHeader, LoggerScrollEdge } from '@/components/logger/LoggerHeader';
import { NUMERIC_KEYBOARD_PANEL, NumericKeyboard } from '@/components/logger/NumericKeyboard';
import { shouldPromptStaleWorkout } from '@/domain/stale-workout';
import { LoggerExerciseList } from '@/components/logger/LoggerExerciseList';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { useFinishWorkout } from '@/hooks/use-finish-workout';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useLoggerUi } from '@/store/logger-ui';
import { useTimer } from '@/store/timer';
import { PlateCalculatorSheet } from '@/components/logger/PlateCalculatorSheet';
import { StaleWorkoutSheet } from '@/components/logger/StaleWorkoutSheet';
import { LogPastWorkoutSheet, type LogPastWorkoutSheetHandle } from '@/components/workout/LogPastWorkoutSheet';
import { loggerMargin, space } from '@/theme/tokens';

/** Workout ids whose thumbnails were already warmed (I-007: prefetch once per open). */
const warmedWorkouts = new Set<string>();

// The content of the session sheet (`SessionSheet`): header, exercise list,
// keyboard and the sheets it owns.
export function LoggerScreenContent() {
  const router = useRouter();
  const { t } = useTranslation();
  const locale = useLocale();
  const workout = useActiveWorkout((s) => s.workout);
  const mode = useActiveWorkout((s) => s.mode);
  const isEdit = mode === 'edit';
  const setTitle = useActiveWorkout((s) => s.setTitle);
  const keepAwake = useSettings((s) => s.keepAwake);
  const staleRef = useRef<SheetHandle>(null);
  const pastSheetRef = useRef<LogPastWorkoutSheetHandle>(null);
  // Past-log entry (G-065, spec 02.7): the Accueil ghost link calls
  // `present({ past: true })`; the T-055 date sheet opens instead of content.
  const { pastRequest, clearPastRequest, sheetHeaderHeight } = useWorkoutPresentation();
  const isPastRequest = pastRequest && !workout;
  const staleDismissedAt = useLoggerUi((s) => s.staleDismissedAt);
  const supersetPick = useLoggerUi((s) => s.supersetPick);
  const cancelSupersetPick = useLoggerUi((s) => s.cancelSupersetPick);
  const createSuperset = useActiveWorkout((s) => s.createSuperset);
  const useFocus = useFocusEffect;
  useFocus(
    React.useCallback(() => {
      if (keepAwake && workout) {
        activateKeepAwakeAsync('logger');
        return () => deactivateKeepAwake('logger');
      }
      return undefined;
    }, [keepAwake, workout]),
  );
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const insets = useSafeAreaInsets();
  const focusedField = useLoggerUi((s) => s.focusedField);
  const blur = useLoggerUi((s) => s.blur);
  const timerHydrate = useTimer((s) => s.hydrate);
  // I-001: ✕ minimises to the floating mini card (never abandons); the
  // workout stays active in the store and the overlay takes over.
  const { minimise, progress } = useWorkoutPresentation();
  const onFinish = useFinishWorkout(workout);
  // I-006: stable callback so the memoised list footer keeps its props.
  const handleAddExercise = React.useCallback(() => {
    router.push({ pathname: '/exercise/pick', params: { mode: 'add' } });
  }, [router]);

  useEffect(() => {
    timerHydrate();
  }, [timerHydrate]);

  useEffect(() => {
    if (!workout) return;
    // The rule (eight hours, live mode only, one answer per workout) is
    // `shouldPromptStaleWorkout`; it is checked now and on every return to
    // the foreground.
    const check = () => {
      const stale = shouldPromptStaleWorkout({
        startedAt: workout.startedAt,
        now: Date.now(),
        mode,
        dismissedAt: staleDismissedAt,
      });
      if (stale) staleRef.current?.present();
    };
    check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => sub.remove();
  }, [workout, staleDismissedAt, isEdit, mode]);

  // Past-log entry (G-065): no active workout + a past request presents the
  // T-055 date sheet. Confirming calls `startPast` exactly as from Accueil
  // (mode 'past': frozen chrono, no rest timer).
  useEffect(() => {
    if (isPastRequest) pastSheetRef.current?.open();
  }, [isPastRequest]);

  // I-007: warm the disk cache with the thumbnails of the active workout when
  // the logger opens (best-effort, once per workout — never blocks the UI).
  useEffect(() => {
    if (!workout || warmedWorkouts.has(workout.id)) return;
    warmedWorkouts.add(workout.id);
    const list = (custom as unknown as typeof exercises.$inferSelect[] | undefined) ?? [];
    for (const ex of workout.exercises) {
      const media = resolveExercise(ex.exerciseId, list)?.media;
      if (media) void prefetchMediaKey(media, false);
    }
  }, [workout, custom]);

  // Edit mode (T-024): ✕ becomes « Annuler » — a true cancel, the DB rows
  // were never touched (in-memory draft), so leaving discards everything.
  const onCancelEdit = async () => {
    const ok = await confirm({
      title: t('workout.edit.discardTitle'),
      body: t('workout.edit.discardBody'),
      confirmLabel: t('workout.abandon'),
      cancelLabel: t('workout.unvalidated.continue'),
      destructive: true,
    });
    if (ok === true) {
      useActiveWorkout.getState().cancelEdit();
    }
  };

  // Android's back button mirrors ✕: it docks the sheet (or closes the keyboard
  // first). Only while the sheet is open and in front — this content stays
  // mounted while the sheet is docked, and then the back button belongs to
  // the screen the person is looking at, as it does to a screen opened above
  // the session (exercise picker, exercise sheet).
  const inFront = useSegments()[0] === '(tabs)';
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!inFront || progress.get() < 0.5) return false;
      if (focusedField) {
        blur();
        return true;
      }
      minimise();
      return true;
    });
    return () => sub.remove();
  }, [focusedField, blur, minimise, inFront, progress]);

  // ✕ = minimise (I-001): commit the keyboard draft first so the in-progress
  // keystrokes survive into the mini-card chrono.
  const onMinimise = () => {
    blur();
    minimise();
  };

  if (!workout) {
    // Past-log request: the sheet above is presented on mount; without a
    // workout there is no content to show.
    if (pastRequest) return <LogPastWorkoutSheet ref={pastSheetRef} onDismiss={clearPastRequest} />;
    return null;
  }

  const customs = (custom as unknown as typeof exercises.$inferSelect[]) ?? [];
  const keyboardVisible = focusedField != null;
  // The list ends above the keyboard: its padding is the keyboard's real height.
  const panelHeight = NUMERIC_KEYBOARD_PANEL + insets.bottom;

  return (
    <View style={styles.container}>
      {/* The sheet needs the height of this header: a drag that starts on it always moves the sheet. */}
      <View onLayout={(e) => sheetHeaderHeight.set(e.nativeEvent.layout.height)}>
        <LoggerHeader
          title={workout.title}
          onTitleChange={setTitle}
          onClose={isEdit ? () => void onCancelEdit() : onMinimise}
          onFinish={onFinish}
          cancelTitle={isEdit ? t('workout.edit.cancel') : undefined}
          finishTitle={isEdit ? t('workout.edit.save') : undefined}
        />
        <LoggerScrollEdge />
      </View>
      {supersetPick ? (
        <View style={styles.pickBanner}>
          <Text variant="bodySm" style={styles.pickLabel}>
            {t('workout.superset.pick')}
          </Text>
          <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={cancelSupersetPick} />
        </View>
      ) : null}
      <LoggerExerciseList
        workout={workout}
        custom={customs}
        locale={locale}
        keyboardVisible={keyboardVisible}
        panelHeight={panelHeight}
        onAddExercise={handleAddExercise}
      />
      {supersetPick ? (
        <View style={styles.pickDock}>
          <Button
            title={t('workout.block.supersetLink', { count: supersetPick.selected.length + 1 })}
            variant="primary"
            size="lg"
            disabled={supersetPick.selected.length === 0}
            onPress={() => {
              const pick = useLoggerUi.getState().supersetPick;
              if (!pick) return;
              void (async () => {
                await createSuperset([pick.sourceId, ...pick.selected]);
                cancelSupersetPick();
              })();
            }}
          />
        </View>
      ) : null}
      <NumericKeyboard />
      <PlateCalculatorSheet />
      <StaleWorkoutSheet ref={staleRef} startedAt={workout.startedAt} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pickBanner: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: loggerMargin, paddingVertical: space.xs },
  pickLabel: { flex: 1 },
  pickDock: { padding: loggerMargin },
});
