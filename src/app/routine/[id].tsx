// Routine detail (spec 04.3): native header (routine name, ⋯ menu),
// muscles caption, summary, silhouette, exercise cards (superset bar,
// tap → exercise page), sticky "Démarrer la séance" with the
// active-workout guard dialog.

import { HeaderActions, sheetCloseAction } from '@/components/navigation/header-actions';
import { SheetBackground } from '@/components/navigation/sheet';
import React, { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { RoutineExerciseCard } from '@/components/routines/RoutineExerciseCard';
import { Silhouette } from '@/components/silhouette/Silhouette';
import { FolderSheet, type FolderSheetHandle } from '@/components/routines/FolderSheet';
import { MoveRoutineSheet, type MoveRoutineSheetHandle } from '@/components/routines/MoveRoutineSheet';
import { RoutineMenu, routineMenuActions, runRoutineMenuAction } from '@/components/routines/RoutineMenu';
import { RoutineShareSheet, type RoutineShareSheetHandle } from '@/components/routines/RoutineShareSheet';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { resolveExercise } from '@/catalog/index';
import { estimateRoutineDurationS } from '@/domain/calc';
import type { Muscle } from '@/domain/enums';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useRoutines } from '@/store/routines-query';
import { useActiveWorkout } from '@/store/active-workout';
import { showToast } from '@/store/toast';
import { confirm } from '@/store/dialog';
import { exercises } from '@/db/schema';
import { screenMargin, space } from '@/theme/tokens';

export default function RoutineDetailScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const { present } = useWorkoutPresentation();
  const params = useLocalSearchParams<{ id: string }>();
  // Param validation (G-063): expo-router may hand an array or undefined;
  // anything but a non-empty string renders the not-found EmptyState below.
  const idParam = params.id;
  const id = typeof idParam === 'string' && idParam.length > 0 ? idParam : null;
  const weightUnit = useSettings((s) => s.weightUnit);
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const shareRef = useRef<RoutineShareSheetHandle>(null);
  const moveRef = useRef<MoveRoutineSheetHandle>(null);
  const folderRef = useRef<FolderSheetHandle>(null);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const { routines, loading } = useRoutines();
  const routine = routines.find((r) => r.id === id) ?? null;

  if (loading && !routine) {
    return (
      <>
        <Stack.Screen options={{ title: t('routines.title') }} />
        <Screen>
          <Text variant="caption" tone="t3">
            {t('common.loading')}
          </Text>
        </Screen>
      </>
    );
  }

  if (!routine) {
    return (
      <>
        <Stack.Screen options={{ title: t('routines.detail.notFound') }} />
        <Screen>
          <EmptyState title={t('routines.detail.notFound')} cta={{ title: t('common.back'), onPress: () => router.back() }} />
        </Screen>
      </>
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
    if (!id) return;
    const active = useActiveWorkout.getState().workout;
    if (active) {
      const ok = await confirm({ title: t('workout.alreadyActiveTitle'), body: t('workout.inProgressHint'), confirmLabel: t('workout.alreadyActiveReplace'), cancelLabel: t('workout.alreadyActiveResume') });
      if (!ok) return;
      await useActiveWorkout.getState().abandon();
    }
    try {
      await useActiveWorkout.getState().startFromRoutine(id);
      present();
    } catch (e) {
      showToast({ message: (e as Error).message });
    }
  };

  const menuTarget = { routineId: routine.id, onMove: (rid: string) => moveRef.current?.present(rid, routine.folderId), onShare: (rid: string) => shareRef.current?.present(rid) };

  return (
    <>
      {/* The routine opens as a sheet: name, ✕, menu; the start button stays docked at the bottom. */}
      <Stack.Screen
        options={{
          title: routine.title,
        }}
      />
      <HeaderActions
        left={[sheetCloseAction()]}
        right={[{ kind: 'menu', label: t('common.options'), actions: routineMenuActions(t), onAction: (action) => runRoutineMenuAction(action, t, router, menuTarget), android: <RoutineMenu inHeader {...menuTarget} /> }]}
      />
      <Screen fixed contentContainerStyle={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
        {muscleCaption ? (
          <Text variant="caption" tone="t3">
            {muscleCaption}
          </Text>
        ) : null}
        <Text variant="caption" tone="t3">
          {t('routines.detail.summary', { minutes: Math.round(est / 60), sets: setCount, exercises: routine.exercises.length })}
        </Text>
        <Silhouette primary={primaries} secondary={secondaries} width={120} />
        {routine.note ? (
          <Text variant="bodySm" tone="t2">
            {routine.note}
          </Text>
        ) : null}
        {routine.exercises.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Text variant="bodySm">{t('routines.card.noExercises')}</Text>
            <Button title={t('common.edit')} variant="ghost" size="sm" onPress={() => router.push({ pathname: '/routine/edit', params: { id: routine.id } })} />
          </Card>
        ) : null}
        {routine.exercises.map((re) => {
          const view = resolveExercise(re.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
          return <RoutineExerciseCard key={re.id} re={re} view={view} weightUnit={weightUnit} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: re.exerciseId } })} />;
        })}
      </ScrollView>
      <View style={styles.footer}>
        <Button title={t('routines.detail.start')} variant="primary" size="lg" onPress={onStart} />
      </View>
      <RoutineShareSheet ref={shareRef} />
      <MoveRoutineSheet ref={moveRef} onNewFolder={(after) => folderRef.current?.presentCreate(after)} />
      <FolderSheet ref={folderRef} />
      </Screen>
      <SheetBackground />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.md, paddingHorizontal: screenMargin, paddingVertical: space.md },
  emptyCard: { gap: space.sm },
  footer: { paddingHorizontal: screenMargin, paddingTop: space.sm },
});