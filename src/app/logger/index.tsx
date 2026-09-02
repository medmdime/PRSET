import React, { useEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, View, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { ExerciseBlock } from '@/components/logger/ExerciseBlock';
import { ExerciseMenu } from '@/components/logger/ExerciseMenu';
import { LoggerHeader } from '@/components/logger/LoggerHeader';
import { WorkoutMenu } from '@/components/logger/WorkoutMenu';
import { NumericKeyboard } from '@/components/logger/NumericKeyboard';
import { resolveExercise } from '@/catalog/index';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, withSpring, runOnJS } from 'react-native-reanimated';
import { spring, projectToAnchor, DRAG_HYSTERESIS_PT } from '@/theme/motion';
import { Dimensions } from 'react-native';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { useSettings } from '@/store/settings';
import { useLoggerUi } from '@/store/logger-ui';
import { useTimer } from '@/store/timer';
import { RestTimerBanner } from '@/components/logger/RestTimerBanner';
import { PlateCalculatorSheet } from '@/components/logger/PlateCalculatorSheet';
import { StaleWorkoutSheet } from '@/components/logger/StaleWorkoutSheet';
import { useBottomInset } from '@/components/navigation/BannerSlot';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { showToast } from '@/store/toast';

export default function LoggerScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const workout = useActiveWorkout((s) => s.workout);
  const addSet = useActiveWorkout((s) => s.addSet);
  const setTitle = useActiveWorkout((s) => s.setTitle);
  const chrono = useChrono();
  const keepAwake = useSettings((s) => s.keepAwake);
  const staleRef = useRef<SheetHandle>(null);
  const [staleDismissed, setStaleDismissed] = useState(false);
  useFocusEffect(
    React.useCallback(() => {
      if (keepAwake && workout) {
        const { activateKeepAwakeAsync, deactivateKeepAwake } = require('expo-keep-awake') as typeof import('expo-keep-awake');
        activateKeepAwakeAsync('logger');
        return () => deactivateKeepAwake('logger');
      }
      return undefined;
    }, [keepAwake, workout]),
  );
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const bottomInset = useBottomInset();
  const insets = useSafeAreaInsets();
  const focusedField = useLoggerUi((s) => s.focusedField);
  const blur = useLoggerUi((s) => s.blur);
  const timerActive = useTimer((s) => s.active);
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
    if (!workout || staleDismissed) return;
    if (Date.now() - workout.startedAt > 8 * 3600000) staleRef.current?.present();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - workout.startedAt > 8 * 3600000 && !staleDismissed) staleRef.current?.present();
    });
    return () => sub.remove();
  }, [workout, staleDismissed]);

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
  const headerPan = Gesture.Pan()
    .activeOffsetY([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
    .onUpdate((e) => {
      const p = Math.max(0, Math.min(1, 1 - e.translationY / 300));
      progress.set(p);
    })
    .onEnd((e) => {
      const target = projectToAnchor(progress.get() * 300, -e.velocityY, [0, 300]) === 0 ? 0 : 1;
      progress.set(withSpring(target, spring('workoutBanner')));
      if (target === 0) runOnJS(minimise)();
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

  const headerSubtitle = (() => {
    if (!timerActive) return null;
    try {
      const view = resolveExercise(timerActive.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr');
      const name = view?.name ?? timerActive.exerciseId;
      return `${name} · série ${timerActive.setNumber}`;
    } catch {
      return `série ${timerActive.setNumber}`;
    }
  })();

  return (
    <Animated.View style={[styles.container, animatedContainer]}>
      <GestureDetector gesture={headerPan}>
        <View>
          <LoggerHeader title={workout.title} onTitleChange={setTitle} chrono={chrono} subtitle={headerSubtitle} onClose={minimise} onFinish={onFinish} onMenu={() => menuRef.current?.present()} />
        </View>
      </GestureDetector>
      <RestTimerBanner />
      <FlatList
        ref={listRef}
        data={workout.exercises}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: keyboardVisible ? bottomInset + panelHeight + 16 : bottomInset + 16 }]}
        keyboardShouldPersistTaps="always"
        onScrollBeginDrag={() => {
          // do not blur automatically; only after large scroll could blur but keep parallel panel behavior
        }}
        renderItem={({ item }) => {
          const view = resolveExercise(item.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr');
          return (
            <ExerciseBlock
              view={view}
              sets={item.sets}
              note={item.note}
              supersetGroup={item.supersetGroup}
              workoutExerciseId={item.id}
              onMenu={() => {
                setActiveExId(item.id);
                exMenuRef.current?.present();
              }}
              onAddSet={async () => {
                const total = workout.exercises.flatMap((e) => e.sets).length;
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
              onReplace={() => router.push(`/logger/pick-exercise?mode=replace&workoutExerciseId=${item.id}` as never)}
            />
          );
        }}
      />
      <View style={styles.footer}>
        <Button title={t('workout.addExercise')} variant="secondary" onPress={() => router.push('/logger/pick-exercise?mode=add' as never)} />
        <Button
          title={t('workout.cancelWorkout')}
          variant="ghost"
          onPress={async () => {
            const { confirm } = await import('@/store/dialog');
            const ok = await confirm({ title: t('workout.abandonDialog.title'), body: t('workout.abandonDialog.body'), confirmLabel: t('common.delete'), destructive: true });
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
  list: { gap: 16, padding: 16 },
  footer: { gap: 8, padding: 16 },
});
