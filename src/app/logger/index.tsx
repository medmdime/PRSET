import React, { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { resolveExercise } from '@/catalog/index';
import { prefetchMediaKey } from '@/lib/media';import { ExerciseMenu } from '@/components/logger/ExerciseMenu';
import { LoggerHeader, LoggerScrollEdge } from '@/components/logger/LoggerHeader';
import { WorkoutMenu } from '@/components/logger/WorkoutMenu';
import { NumericKeyboard } from '@/components/logger/NumericKeyboard';
import { LoggerFooter } from '@/components/logger/LoggerFooter';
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

export default function LoggerScreen() {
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
  // Past-log entry (G-065, spec 02.7): the Accueil ghost link pushes
  // `/logger?pastDate=1`; the T-055 date sheet opens on mount instead.
  const { pastDate } = useLocalSearchParams<{ pastDate?: string }>();
  const isPastRequest = pastDate === '1';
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
  // H-007: the logger is a native modal card — minimise natively dismisses
  // it (pull down / ✕ / hardware back); the workout stays active in the
  // store and the banner takes over. No JS container transform.
  const { minimise } = useWorkoutPresentation();
  const menuRef = useRef<SheetHandle>(null);
  const exMenuRef = useRef<SheetHandle>(null);
  const [activeExId, setActiveExId] = useState<string | null>(null);
  const onFinish = useFinishWorkout(workout);
  // I-006: stable id-keyed callbacks so the memoised ExerciseBlock rows keep
  // their props across store updates that touch other blocks.
  const handleBlockMenu = React.useCallback(
    (workoutExerciseId: string) => {
      setActiveExId(workoutExerciseId);
      exMenuRef.current?.present();
    },
    [],
  );
  const handleAddExercise = React.useCallback(() => {
    router.push({ pathname: '/exercise/pick', params: { mode: 'add' } });
  }, [router]);

  useEffect(() => {
    timerHydrate();
  }, [timerHydrate]);

  useEffect(() => {
    if (!workout) return;
    // Edit mode: frozen chrono, no 8 h prompt, no rest timer. Past mode
    // (T-055): same — the start date is old by design.
    if (isEdit || mode === 'past') return;
    // Persisted dismissal: once "still training" is tapped for this workout,
    // the sheet does not re-present on every foreground.
    if (staleDismissedAt != null && staleDismissedAt > workout.startedAt) return;
    if (Date.now() - workout.startedAt > 8 * 3600000) staleRef.current?.present();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - workout.startedAt > 8 * 3600000) staleRef.current?.present();
    });
    return () => sub.remove();
  }, [workout, staleDismissedAt, isEdit, mode]);

  // Cold start on /logger (deep link, stale state): there is nothing to go
  // back to, so replace the hub — never router.back() (unhandled GO_BACK +
  // black screen on the simulator). Skipped for a past-log request: the
  // date sheet owns that empty state instead.
  useEffect(() => {
    if (!workout && !isPastRequest) router.replace('/(tabs)/(workout)/workout');
  }, [workout, router, isPastRequest]);

  // Past-log entry (G-065): no active workout + `?pastDate=1` presents the
  // T-055 date sheet on mount. Confirming calls `startPast` exactly as from
  // Accueil (mode 'past': frozen chrono, no rest timer); dismissing without
  // a workout returns to Accueil (see onPastSheetDismiss).
  useEffect(() => {
    if (isPastRequest && !workout) pastSheetRef.current?.open();
  }, [isPastRequest, workout]);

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

  const onPastSheetDismiss = () => {
    if (!useActiveWorkout.getState().workout) router.replace('/(tabs)/(home)');
  };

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

  // Hardware back mirrors ✕ (G-063, H-007): natively dismiss the modal
  // instead of popping the stack — except with the keyboard open (blur).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (focusedField) {
        blur();
        return true;
      }
      minimise();
      return true;
    });
    return () => sub.remove();
  }, [focusedField, blur, minimise]);

  // ✕ = native dismiss (H-007): commit the keyboard draft first so the
  // in-progress keystrokes survive the modal dismiss into the banner chrono.
  const onMinimise = () => {
    blur();
    minimise();
  };

  if (!workout) {
    // Past-log request: the sheet above is presented on mount; cancelling
    // (dismiss) returns to Accueil via onPastSheetDismiss.
    if (isPastRequest) return <LogPastWorkoutSheet ref={pastSheetRef} onDismiss={onPastSheetDismiss} />;
    return null;
  }

  const customs = (custom as unknown as typeof exercises.$inferSelect[]) ?? [];
  const keyboardVisible = focusedField != null;
  const panelHeight = 280 + insets.bottom;

  return (
    <View style={styles.container}>
      <View>
        <LoggerHeader
          title={workout.title}
          onTitleChange={setTitle}
          onClose={isEdit ? () => void onCancelEdit() : onMinimise}
          onFinish={onFinish}
          onMenu={() => menuRef.current?.present()}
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
        onMenu={handleBlockMenu}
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
      ) : (
        <LoggerFooter />
      )}
      <NumericKeyboard />
      <PlateCalculatorSheet />
      <StaleWorkoutSheet ref={staleRef} startedAt={workout.startedAt} />
      <Sheet ref={menuRef} snapPoints={['50%']}>
        <WorkoutMenu onClose={() => menuRef.current?.dismiss()} />
      </Sheet>
      <Sheet ref={exMenuRef} snapPoints={['60%']}>
        {activeExId ? (
          <ExerciseMenu key={activeExId} workoutExerciseId={activeExId} exerciseId={workout.exercises.find((e) => e.id === activeExId)?.exerciseId ?? ''} onClose={() => exMenuRef.current?.dismiss()} />
        ) : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pickBanner: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: loggerMargin, paddingVertical: space.xs },
  pickLabel: { flex: 1 },
  pickDock: { padding: loggerMargin },
});