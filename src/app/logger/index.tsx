import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View, BackHandler , Dimensions , AppState } from 'react-native';
import { useRouter , useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { ExerciseBlock } from '@/components/logger/ExerciseBlock';
import { ExerciseMenu } from '@/components/logger/ExerciseMenu';
import { LoggerHeader, LoggerScrollEdge } from '@/components/logger/LoggerHeader';
import { WorkoutMenu } from '@/components/logger/WorkoutMenu';
import { NumericKeyboard } from '@/components/logger/NumericKeyboard';
import { resolveExercise } from '@/catalog/index';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, withSpring, runOnJS } from 'react-native-reanimated';
import { spring, projectToAnchor, DRAG_HYSTERESIS_PT } from '@/theme/motion';
import { loggerMargin } from '@/theme/tokens';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useLoggerUi } from '@/store/logger-ui';
import { useTimer } from '@/store/timer';
import { RestTimerBanner } from '@/components/logger/RestTimerBanner';
import { PlateCalculatorSheet } from '@/components/logger/PlateCalculatorSheet';
import { StaleWorkoutSheet } from '@/components/logger/StaleWorkoutSheet';
import { showToast } from '@/store/toast';

export default function LoggerScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const workout = useActiveWorkout((s) => s.workout);
  const addSet = useActiveWorkout((s) => s.addSet);
  const setTitle = useActiveWorkout((s) => s.setTitle);
  const chrono = useChrono();
  const keepAwake = useSettings((s) => s.keepAwake);
  const staleRef = useRef<SheetHandle>(null);
  const staleDismissedAt = useLoggerUi((s) => s.staleDismissedAt);
  useFocusEffect(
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
  const listRef = useRef<FlatList>(null);
  const [activeExId, setActiveExId] = useState<string | null>(null);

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

  const SCREEN_H = Dimensions.get('window').height;
  const animatedContainer = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * SCREEN_H }],
    borderTopLeftRadius: (1 - progress.get()) * 24,
    borderTopRightRadius: (1 - progress.get()) * 24,
    overflow: 'hidden' as const,
  }));
  // The header follows the finger 1:1 (translateY = dy in pt); on release the
  // velocity decides the anchor via projectToAnchor.
  const headerPan = Gesture.Pan()
    .activeOffsetY([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
    .onUpdate((e) => {
      const dy = Math.max(0, e.translationY);
      progress.set(1 - dy / SCREEN_H);
    })
    .onEnd((e) => {
      const dy = Math.max(0, (1 - progress.get()) * SCREEN_H);
      const target = projectToAnchor(dy, e.velocityY, [0, SCREEN_H]);
      if (target === SCREEN_H) runOnJS(minimise)();
      else progress.set(withSpring(1, spring('workoutBanner')));
    });

  useEffect(() => {
    if (!focusedField || !workout) return;
    const idx = workout.exercises.findIndex((we) => we.sets.some((s) => s.id === focusedField.setId));
    if (idx === -1) return;
    const timer = setTimeout(() => {
      try {
        listRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0.2 });
      } catch {}
    }, 100);
    return () => clearTimeout(timer);
  }, [focusedField, workout]);

  const views = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveExercise>>();
    const customRows = (custom as unknown as typeof exercises.$inferSelect[]) ?? [];
    for (const we of workout?.exercises ?? []) map.set(we.id, resolveExercise(we.exerciseId, customRows, locale));
    return map;
  }, [workout?.exercises, custom, locale]);
  const renderItem = useCallback(
    ({ item }: { item: NonNullable<typeof workout>['exercises'][number] }) => (
      <ExerciseBlock
        view={views.get(item.id) ?? null}
        sets={item.sets}
        note={item.note}
        supersetGroup={item.supersetGroup}
        workoutExerciseId={item.id}
        onMenu={() => {
          setActiveExId(item.id);
          exMenuRef.current?.present();
        }}
        onAddSet={async () => {
          const total = (workout?.exercises ?? []).flatMap((e) => e.sets).length;
          if (total >= 150) {
            showToast({ message: t('workout.setLimit') });
            return;
          }
          try {
            await addSet(item.id);
          } catch {
            showToast({ message: t('workout.setLimit') });
          }
        }}
      />
    ),
    [views, workout?.exercises, addSet, t],
  );

  if (!workout) return null;

  const onFinish = async () => {
    const uncompleted = workout.exercises.flatMap((we) => we.sets).filter((s) => !s.completed).length;
    if (uncompleted > 0) {
      const { confirmUnvalidated } = await import('@/components/logger/UnvalidatedSetsDialog');
      const choice = await confirmUnvalidated(uncompleted);
      if (choice === 'continue') return;
      if (choice === 'validateAll') useActiveWorkout.getState().setFinishOptions({ completeAll: true });
      if (choice === 'removeThem') useActiveWorkout.getState().setFinishOptions({ dropUncompleted: true });
    } else {
      useActiveWorkout.getState().setFinishOptions(null);
    }
    useActiveWorkout.getState().prepareSummary();
    router.push('/logger/summary' as never);
  };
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
      <FlatList
        ref={listRef}
        data={workout.exercises}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<RestTimerBanner />}
        contentContainerStyle={[styles.list, { paddingBottom: keyboardVisible ? panelHeight : insets.bottom + 16 }]}
        keyboardShouldPersistTaps="always"
        onScrollBeginDrag={() => {
          // do not blur automatically; only after large scroll could blur but keep parallel panel behavior
        }}
        renderItem={renderItem}
      />
      <View style={styles.footer}>
        <Button title={t('workout.addExercise')} variant="secondary" onPress={() => router.push('/logger/pick-exercise?mode=add' as never)} />
        <Button
          title={t('workout.cancelWorkout')}
          variant="destructive"
          onPress={async () => {
            const { confirm } = await import('@/store/dialog');
            const ok = await confirm({ title: t('workout.abandonDialog.title'), body: t('workout.abandonDialog.body'), confirmLabel: t('workout.abandonDialog.confirm'), cancelLabel: t('workout.abandonDialog.cancel'), destructive: true });
            if (ok) {
              await useActiveWorkout.getState().abandon();
              router.back();
            }
          }}
        />
      </View>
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
  timerSlot: { height: 0 },
  list: { gap: 16, padding: loggerMargin },
  footer: { gap: 8, padding: loggerMargin },
});
