import React, { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { withSpring } from 'react-native-reanimated';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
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
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useLoggerUi } from '@/store/logger-ui';
import { useTimer } from '@/store/timer';
import { PlateCalculatorSheet } from '@/components/logger/PlateCalculatorSheet';
import { StaleWorkoutSheet } from '@/components/logger/StaleWorkoutSheet';
import { spring } from '@/theme/motion';

export default function LoggerScreen() {
  const router = useRouter();
  const locale = useLocale();
  const workout = useActiveWorkout((s) => s.workout);
  const setTitle = useActiveWorkout((s) => s.setTitle);
  const chrono = useChrono();
  const keepAwake = useSettings((s) => s.keepAwake);
  const staleRef = useRef<SheetHandle>(null);
  const staleDismissedAt = useLoggerUi((s) => s.staleDismissedAt);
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
    // Persisted dismissal: once "still training" is tapped for this workout,
    // the sheet does not re-present on every foreground.
    if (staleDismissedAt != null && staleDismissedAt > workout.startedAt) return;
    if (Date.now() - workout.startedAt > 8 * 3600000) staleRef.current?.present();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - workout.startedAt > 8 * 3600000) staleRef.current?.present();
    });
    return () => sub.remove();
  }, [workout, staleDismissedAt]);

  useEffect(() => {
    if (!workout) router.back();
  }, [workout, router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (focusedField) {
        blur();
        return true;
      }
      router.back();
      return true;
    });
    return () => sub.remove();
  }, [router, focusedField, blur]);

  if (!workout) return null;

  const customs = (custom as unknown as typeof exercises.$inferSelect[]) ?? [];
  const keyboardVisible = focusedField != null;
  const panelHeight = 280 + insets.bottom;

  return (
    <Animated.View style={[styles.container, animatedContainer]}>
      <GestureDetector gesture={headerPan}>
        <View>
          <LoggerHeader title={workout.title} onTitleChange={setTitle} chrono={chrono} onClose={minimise} onFinish={onFinish} onMenu={() => menuRef.current?.present()} />
          <LoggerScrollEdge />
        </View>
      </GestureDetector>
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
      <LoggerFooter onAddExercise={() => router.push('/logger/pick-exercise?mode=add' as never)} />
      <NumericKeyboard />
      <PlateCalculatorSheet />
      <StaleWorkoutSheet ref={staleRef} startedAt={workout.startedAt} />
      <Sheet ref={menuRef} snapPoints={['50%']}>
        <WorkoutMenu onClose={() => menuRef.current?.dismiss()} />
      </Sheet>
      <Sheet ref={exMenuRef} snapPoints={['60%']}>
        {activeExId ? (
          <ExerciseMenu workoutExerciseId={activeExId} exerciseId={workout.exercises.find((e) => e.id === activeExId)?.exerciseId ?? ''} onClose={() => exMenuRef.current?.dismiss()} />
        ) : null}
      </Sheet>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});