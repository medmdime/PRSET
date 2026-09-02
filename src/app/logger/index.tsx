import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, View, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useKeepAwake } from 'expo-keep-awake';

import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { ExerciseBlock } from '@/components/logger/ExerciseBlock';
import { ExerciseMenu } from '@/components/logger/ExerciseMenu';
import { LoggerHeader } from '@/components/logger/LoggerHeader';
import { WorkoutMenu } from '@/components/logger/WorkoutMenu';
import { resolveExercise } from '@/catalog/index';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { useSettings } from '@/store/settings';
import { useBottomInset } from '@/components/navigation/BannerSlot';

export default function LoggerScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const workout = useActiveWorkout((s) => s.workout);
  const addSet = useActiveWorkout((s) => s.addSet);
  const toggleSet = useActiveWorkout((s) => s.toggleSet);
  const setTitle = useActiveWorkout((s) => s.setTitle);
  const addExercises = useActiveWorkout((s) => s.addExercises);
  void addExercises;
  const chrono = useChrono();
  const keepAwake = useSettings((s) => s.keepAwake);
  useKeepAwake(keepAwake ? 'logger' : undefined);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const bottomInset = useBottomInset();
  const menuRef = useRef<SheetHandle>(null);
  const exMenuRef = useRef<SheetHandle>(null);
  const [activeExId, setActiveExId] = useState<string | null>(null);

  React.useEffect(() => {
    if (!workout) router.back();
  }, [workout, router]);

  React.useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      router.back();
      return true;
    });
    return () => sub.remove();
  }, [router]);

  if (!workout) return null;

  const onFinish = () => router.push('/logger/summary' as never);

  return (
    <View style={styles.container}>
      <LoggerHeader title={workout.title} onTitleChange={setTitle} chrono={chrono} onClose={() => router.back()} onFinish={onFinish} onMenu={() => menuRef.current?.present()} />
      <View style={styles.timerSlot} />
      <FlatList
        data={workout.exercises}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 280 }]}
        keyboardShouldPersistTaps="always"
        renderItem={({ item, index }) => {
          const view = resolveExercise(item.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr');
          return (
            <ExerciseBlock
              view={view}
              sets={item.sets}
              note={item.note}
              supersetGroup={item.supersetGroup}
              onMenu={() => {
                setActiveExId(item.id);
                exMenuRef.current?.present();
              }}
              onAddSet={() => addSet(item.id)}
              onToggleSet={(id) => toggleSet(id)}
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
      <Sheet ref={menuRef} snapPoints={['50%']}>
        <WorkoutMenu onClose={() => menuRef.current?.dismiss()} />
      </Sheet>
      <Sheet ref={exMenuRef} snapPoints={['60%']}>
        {activeExId ? (
          <ExerciseMenu workoutExerciseId={activeExId} exerciseId={workout.exercises.find((e) => e.id === activeExId)?.exerciseId ?? ''} onClose={() => exMenuRef.current?.dismiss()} />
        ) : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  timerSlot: { height: 0 },
  list: { gap: 16, padding: 16 },
  footer: { gap: 8, padding: 16 },
});
