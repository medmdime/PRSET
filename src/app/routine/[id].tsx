// Routine detail (spec 04.3): back + ⋯ app bar, muscles caption, summary,
// silhouette, exercise cards (superset bar, tap → exercise page), sticky
// "Démarrer la séance" with the active-workout guard dialog.

import React, { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { IconChevronRight } from '@/components/ui/icons';
import { Silhouette } from '@/components/silhouette/Silhouette';
import { FolderSheet, type FolderSheetHandle } from '@/components/routines/FolderSheet';
import { MoveRoutineSheet, type MoveRoutineSheetHandle } from '@/components/routines/MoveRoutineSheet';
import { RoutineMenuSheet, type RoutineMenuSheetHandle } from '@/components/routines/RoutineMenuSheet';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { getRoutine } from '@/db/repo/routines';
import { estimateRoutineDurationS, formatChrono } from '@/domain/calc';
import { formatTarget } from '@/domain/targets';
import type { Muscle } from '@/domain/enums';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useActiveWorkout } from '@/store/active-workout';
import { showToast } from '@/store/toast';
import { confirm } from '@/store/dialog';
import { SUPERSET } from '@/theme/tokens';
import { exercises } from '@/db/schema';

export default function RoutineDetailScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id as string;
  const weightUnit = useSettings((s) => s.weightUnit);
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const menuRef = useRef<RoutineMenuSheetHandle>(null);
  const moveRef = useRef<MoveRoutineSheetHandle>(null);
  const folderRef = useRef<FolderSheetHandle>(null);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const routine = (() => {
    try {
      return getRoutine(db, id);
    } catch {
      return null;
    }
  })();

  if (!routine) {
    return (
      <Screen title={t('routines.detail.notFound')}>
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
    const view = resolveExercise(re.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
    if (view) {
      if (!primaries.includes(view.primaryMuscle as Muscle)) primaries.push(view.primaryMuscle as Muscle);
      for (const m of (view.secondaryMuscles as Muscle[]) ?? []) if (!secondaries.includes(m) && !primaries.includes(m)) secondaries.push(m);
    }
  }
  const muscleCaption = primaries.map((m) => t(`muscles.${m}`)).join(' · ');

  const onStart = async () => {
    const active = useActiveWorkout.getState().workout;
    if (active) {
      const ok = await confirm({ title: t('workout.alreadyActiveTitle'), body: t('workout.inProgressHint'), confirmLabel: t('workout.alreadyActiveReplace'), cancelLabel: t('workout.alreadyActiveResume') });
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
    <Screen fixed contentContainerStyle={styles.screen}>
      <View style={styles.appbar}>
        <IconButton icon={<View style={styles.backIcon}><IconChevronRight size={20} /></View>} label={t('common.back')} onPress={() => router.back()} />
        <Text variant="h" numberOfLines={1} style={styles.appbarTitle}>
          {routine.title}
        </Text>
        <IconButton icon="more-horizontal" label={t('common.options')} onPress={() => menuRef.current?.present(routine.id)} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {muscleCaption ? (
          <Text variant="caption" tone="t3">
            {muscleCaption}
          </Text>
        ) : null}
        <Text variant="caption" tone="t3">
          {t('routines.detail.summary', { minutes: Math.round(est / 60), sets: setCount, exercises: routine.exercises.length })}
        </Text>
        <Card style={styles.silhouetteCard}>
          <Silhouette primary={primaries} secondary={secondaries} width={160} />
          <Text variant="caption" tone="t2">
            {formatChrono(est)}
          </Text>
        </Card>
        {routine.note ? (
          <Text variant="bodySm" tone="t2">
            {routine.note}
          </Text>
        ) : null}
        {routine.exercises.length === 0 ? (
          <Card style={styles.exerciseCard}>
            <Text variant="bodySm">{t('routines.card.noExercises')}</Text>
            <Button title={t('common.edit')} variant="ghost" size="sm" onPress={() => router.push(`/routine/edit?id=${routine.id}` as never)} />
          </Card>
        ) : null}
        {routine.exercises.map((re) => {
          const view = resolveExercise(re.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
          const bar = re.supersetGroup != null ? SUPERSET[re.supersetGroup % SUPERSET.length] : null;
          return (
            <View key={re.id} style={styles.exerciseWrap}>
              {bar ? <View style={[styles.supersetBar, { backgroundColor: bar }]} /> : null}
              <Card style={styles.exerciseCard}>
                <Pressable accessibilityRole="button" onPress={() => router.push(`/exercise/${re.exerciseId}` as never)}>
                  <Text variant="headline">{view?.name ?? re.exerciseId}</Text>
                </Pressable>
                {re.restSeconds != null ? (
                  <Text variant="caption" tone="t3">
                    {t('routines.detail.rest', { time: formatChrono(re.restSeconds) })}
                  </Text>
                ) : null}
                {re.sets.map((s, idx) => (
                  <Text key={s.id} variant="caption">
                    {t('routines.detail.setLine', { n: idx + 1, target: formatTarget(s as never, (view?.measureType as never) ?? 'weight_reps', weightUnit) })}
                  </Text>
                ))}
              </Card>
            </View>
          );
        })}
      </ScrollView>
      <View style={styles.footer}>
        <Button title={t('routines.detail.start')} variant="primary" size="lg" onPress={onStart} />
      </View>
      <RoutineMenuSheet ref={menuRef} onMove={(rid) => moveRef.current?.present(rid)} />
      <MoveRoutineSheet ref={moveRef} onNewFolder={(after) => folderRef.current?.presentCreate(after)} />
      <FolderSheet ref={folderRef} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  appbar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 },
  appbarTitle: { flex: 1, textAlign: 'center' },
  backIcon: { transform: [{ rotate: '180deg' }] },
  content: { gap: 12, padding: 16, paddingBottom: 24 },
  silhouetteCard: { gap: 8, alignItems: 'center', padding: 12 },
  exerciseWrap: { flexDirection: 'row', gap: 8 },
  supersetBar: { width: 4, borderRadius: 2, alignSelf: 'stretch' },
  exerciseCard: { flex: 1, gap: 6, padding: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
});