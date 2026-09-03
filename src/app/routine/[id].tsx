import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { Silhouette } from '@/components/silhouette/Silhouette';
import { db } from '@/db/client';
import { getRoutine } from '@/db/repo/routines';
import { resolveExercise } from '@/catalog/index';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { estimateRoutineDurationS, formatChrono } from '@/domain/calc';
import { formatTarget } from '@/domain/targets';
import { useSettings } from '@/store/settings';
import { useActiveWorkout } from '@/store/active-workout';
import { showToast } from '@/store/toast';
import { confirm } from '@/store/dialog';
import type { Muscle } from '@/domain/enums';

export default function RoutineDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id as string;
  const weightUnit = useSettings((s) => s.weightUnit);
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const routine = (() => {
    try {
      return getRoutine(db as unknown as import('@/db/types').AppDb, id);
    } catch {
      return null;
    }
  })();

  if (!routine) {
    return (
      <Screen title={t('routines.detail.notFound', { defaultValue: 'Introuvable' })}>
        <Button title={t('common.back')} variant="ghost" onPress={() => router.back()} />
      </Screen>
    );
  }

  const setCount = routine.exercises.reduce((a, e) => a + e.sets.length, 0);
  const avgRest = routine.exercises.length ? routine.exercises.reduce((a, e) => a + (e.restSeconds ?? restDefaultS), 0) / routine.exercises.length : restDefaultS;
  const est = estimateRoutineDurationS(setCount, avgRest);
  const primaries: Muscle[] = [];
  const secondaries: Muscle[] = [];
  for (const re of routine.exercises) {
    const view = resolveExercise(re.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr');
    if (view) {
      if (!primaries.includes(view.primaryMuscle as Muscle)) primaries.push(view.primaryMuscle as Muscle);
      for (const m of (view.secondaryMuscles as Muscle[]) ?? []) if (!secondaries.includes(m) && !primaries.includes(m)) secondaries.push(m);
    }
  }

  const onStart = async () => {
    const active = useActiveWorkout.getState().workout;
    if (active) {
      const ok = await confirm({ title: t('workout.alreadyActiveTitle'), body: t('workout.alreadyActiveTitle'), confirmLabel: t('workout.alreadyActiveReplace'), cancelLabel: t('workout.alreadyActiveResume') });
      if (!ok) return;
      await useActiveWorkout.getState().abandon();
    }
    try {
      await useActiveWorkout.getState().startFromRoutine(id);
      router.push('/logger' as never);
    } catch (e) {
      showToast({ message: (e as Error).message });
    }
  };

  return (
    <Screen title={routine.title}>
      <ScrollView contentContainerStyle={styles.content}>
        {routine.note ? <Text variant="bodySm" tone="t2">{routine.note}</Text> : null}
        <View style={styles.row}>
          <Card style={styles.silhouetteCard}>
            <Silhouette primary={primaries} secondary={secondaries} width={160} />
          </Card>
          <Card style={styles.statsCard}>
            <Text variant="caption" tone="t3">{t('routines.detail.summary', { minutes: Math.round(est / 60), sets: setCount, exercises: routine.exercises.length, defaultValue: `≈ ${Math.round(est / 60)} min · ${setCount} sets` })}</Text>
            <Text variant="headline">{formatChrono(est)}</Text>
            <Text variant="caption">{t('routines.detail.counts', { sets: setCount, exercises: routine.exercises.length, defaultValue: `${setCount} sets · ${routine.exercises.length} ex` })}</Text>
          </Card>
        </View>
        {routine.exercises.map((re) => {
          const view = resolveExercise(re.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr');
          return (
            <Card key={re.id} style={styles.exerciseCard}>
              <Text variant="headline">{view?.name ?? re.exerciseId}</Text>
              {re.restSeconds != null ? <Text variant="caption" tone="t3">{t('routines.detail.rest', { time: formatChrono(re.restSeconds) })}</Text> : null}
              {re.sets.map((s, idx) => (
                <Text key={s.id} variant="caption">
                  {idx + 1} · {formatTarget(s as never, (view?.measureType as never) ?? 'weight_reps', weightUnit)}
                </Text>
              ))}
            </Card>
          );
        })}
        <Button title={t('routines.detail.start')} variant="primary" size="lg" onPress={onStart} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, padding: 16 },
  row: { flexDirection: 'row', gap: 12 },
  silhouetteCard: { flex: 1, alignItems: 'center', padding: 12 },
  statsCard: { flex: 1, gap: 8, padding: 12, alignItems: 'center', justifyContent: 'center' },
  exerciseCard: { gap: 6, padding: 12 },
});
