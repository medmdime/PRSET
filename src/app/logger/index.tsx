import React, { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { withSpring } from 'react-native-reanimated';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { ExerciseMenu } from '@/components/logger/ExerciseMenu';
import { LoggerHeader, LoggerScrollEdge } from '@/components/logger/LoggerHeader';
import { WorkoutMenu } from '@/components/logger/WorkoutMenu';
import { NumericKeyboard } from '@/components/logger/NumericKeyboard';
import { LoggerFooter } from '@/components/logger/LoggerFooter';
import { LoggerExerciseList } from '@/components/logger/LoggerExerciseList';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { useMinimiseGesture } from '@/hooks/use-minimise-gesture';
import { useFinishWorkout } from '@/hooks/use-finish-workout';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useLoggerUi } from '@/store/logger-ui';
import { useTimer } from '@/store/timer';
import { PlateCalculatorSheet } from '@/components/logger/PlateCalculatorSheet';
import { StaleWorkoutSheet } from '@/components/logger/StaleWorkoutSheet';
import { loggerMargin, space } from '@/theme/tokens';
import { spring } from '@/theme/motion';

export default function LoggerScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const locale = useLocale();
  const workout = useActiveWorkout((s) => s.workout);
  const mode = useActiveWorkout((s) => s.mode);
  const isEdit = mode === 'edit';
  const setTitle = useActiveWorkout((s) => s.setTitle);
  const chrono = useChrono();
  const keepAwake = useSettings((s) => s.keepAwake);
  const staleRef = useRef<SheetHandle>(null);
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
  const { progress, minimise } = useWorkoutPresentation();
  const menuRef = useRef<SheetHandle>(null);
  const exMenuRef = useRef<SheetHandle>(null);
  const [activeExId, setActiveExId] = useState<string | null>(null);
  const { animatedContainer, gesture: headerPan } = useMinimiseGesture(progress, minimise);
  const onFinish = useFinishWorkout(workout);

  useEffect(() => {
    timerHydrate();
  }, [timerHydrate]);

  useEffect(() => {
    progress.set(withSpring(1, spring('workoutBanner')));
  }, [progress]);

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
  // black screen on the simulator).
  useEffect(() => {
    if (!workout) router.replace('/(tabs)/workout');
  }, [workout, router]);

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

  // Hardware back mirrors ✕ (G-063): minimise with the same transition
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

  if (!workout) return null;

  const customs = (custom as unknown as typeof exercises.$inferSelect[]) ?? [];
  const keyboardVisible = focusedField != null;
  const panelHeight = 280 + insets.bottom;

  return (
    <Animated.View style={[styles.container, animatedContainer]}>
      <GestureDetector gesture={headerPan}>
        <View>
          <LoggerHeader
            title={workout.title}
            onTitleChange={setTitle}
            chrono={chrono}
            onClose={isEdit ? () => void onCancelEdit() : minimise}
            onFinish={onFinish}
            onMenu={() => menuRef.current?.present()}
            cancelTitle={isEdit ? t('workout.edit.cancel') : undefined}
            finishTitle={isEdit ? t('workout.edit.save') : undefined}
          />
          <LoggerScrollEdge />
        </View>
      </GestureDetector>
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
        onMenu={(workoutExerciseId) => {
          setActiveExId(workoutExerciseId);
          exMenuRef.current?.present();
        }}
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
        <LoggerFooter onAddExercise={() => router.push({ pathname: '/exercise/pick', params: { mode: 'add' } })} />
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pickBanner: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: loggerMargin, paddingVertical: space.xs },
  pickLabel: { flex: 1 },
  pickDock: { padding: loggerMargin },
});