import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { eq } from 'drizzle-orm';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { FolderRow } from '@/components/routines/FolderRow';
import { FolderSheet, type FolderSheetHandle } from '@/components/routines/FolderSheet';
import { MoveRoutineSheet, type MoveRoutineSheetHandle } from '@/components/routines/MoveRoutineSheet';
import { RoutineCard } from '@/components/routines/RoutineCard';
import { RoutineMenuSheet, type RoutineMenuSheetHandle } from '@/components/routines/RoutineMenuSheet';
import { InProgressCard } from '@/components/logger/InProgressCard';
import { db } from '@/db/client';
import { deleteFolder } from '@/db/repo/routines';
import { workouts } from '@/db/schema';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';
import { useRoutines } from '@/store/routines-query';

export default function WorkoutHubScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { workout, startEmpty, startFromRoutine, repeatLast } = useActiveWorkout();
  const { routines, folders } = useRoutines();
  const { data: lastRows } = useLiveQuery(db.select().from(workouts).where(eq(workouts.status, 'completed')));
  const hasHistory = ((lastRows as unknown as typeof workouts.$inferSelect[]) ?? []).filter((w) => w.deletedAt == null).length > 0;
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(kvGetJSON<string[]>('hub.folders.expanded', [])));
  const folderRef = useRef<FolderSheetHandle>(null);
  const menuRef = useRef<RoutineMenuSheetHandle>(null);
  const moveRef = useRef<MoveRoutineSheetHandle>(null);

  const askDeleteFolder = (folder: { id: string; name: string }) => {
    confirm({ title: t('routines.folders.deleteTitle', { name: folder.name }), body: t('routines.folders.deleteBody'), confirmLabel: t('common.delete'), cancelLabel: t('common.cancel'), destructive: true }).then((ok) => {
      if (ok) deleteFolder(db, folder.id);
    });
  };

  const toggleFolder = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
    kvSetJSON('hub.folders.expanded', [...next]);
  };

  const handleStartEmpty = async () => {
    if (workout) {
      const ok = await confirm({
        title: t('workout.alreadyActiveTitle'),
        body: t('workout.inProgressHint'),
        confirmLabel: t('workout.alreadyActiveReplace'),
        cancelLabel: t('workout.alreadyActiveResume'),
      });
      if (!ok) {
        router.push('/logger' as never);
        return;
      }
      await useActiveWorkout.getState().abandon();
    }
    try {
      await startEmpty();
      router.push('/logger' as never);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      showToast({ message: msg });
    }
  };

  const handleRepeat = async () => {
    if (workout) {
      const ok = await confirm({
        title: t('workout.alreadyActiveTitle'),
        body: t('workout.inProgressHint'),
        confirmLabel: t('workout.alreadyActiveReplace'),
        cancelLabel: t('workout.alreadyActiveResume'),
      });
      if (!ok) {
        router.push('/logger' as never);
        return;
      }
      await useActiveWorkout.getState().abandon();
    }
    try {
      const res = await repeatLast();
      if (!res) return;
      router.push('/logger' as never);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      showToast({ message: msg });
    }
  };

  const handleStartRoutine = async (routineId: string) => {
    if (workout) {
      const ok = await confirm({
        title: t('workout.alreadyActiveTitle'),
        body: t('workout.inProgressHint'),
        confirmLabel: t('workout.alreadyActiveReplace'),
        cancelLabel: t('workout.alreadyActiveResume'),
      });
      if (!ok) {
        router.push('/logger' as never);
        return;
      }
      await useActiveWorkout.getState().abandon();
    }
    try {
      await startFromRoutine(routineId);
      router.push('/logger' as never);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      showToast({ message: msg });
    }
  };

  const byFolder = new Map<string | null, typeof routines>();
  for (const r of routines) {
    const key = (r.folderId as string | null) ?? null;
    const list = byFolder.get(key) ?? [];
    list.push(r);
    byFolder.set(key, list);
  }
  const rootRoutines = byFolder.get(null) ?? [];

  const routinesContent =
    routines.length === 0 ? (
      <EmptyState title={t('workout.hub.emptyRoutinesTitle')} body={t('workout.hub.emptyRoutinesBody')} cta={{ title: t('workout.hub.goToRoutines'), onPress: () => router.navigate('/(tabs)/routines' as never) }} />
    ) : (
      <View style={{ gap: 12 }}>
        {folders.map((f) => {
          const list = byFolder.get(f.id) ?? [];
          return (
            <FolderRow key={f.id} folder={f} count={list.length} expanded={expanded.has(f.id)} onToggle={() => toggleFolder(f.id)} onRename={() => folderRef.current?.presentRename(f)} onDelete={() => askDeleteFolder(f)}>
              {list.map((r) => (
                <RoutineCard key={r.id} routine={r} onStart={() => handleStartRoutine(r.id)} onMenu={() => menuRef.current?.present(r.id)} />
              ))}
            </FolderRow>
          );
        })}
        {rootRoutines.map((r) => (
          <RoutineCard key={r.id} routine={r} onStart={() => handleStartRoutine(r.id)} onMenu={() => menuRef.current?.present(r.id)} />
        ))}
      </View>
    );

  if (workout) {
    return (
      <Screen title={t('workout.hubTitle')}>
        <InProgressCard />
        <Button title={t('workout.repeatLast')} variant="secondary" size="md" onPress={handleRepeat} disabled />
        <Text variant="micro" tone="t3">
          {t('workout.myRoutines')}
        </Text>
        {routinesContent}
        <FolderSheet ref={folderRef} />
        <RoutineMenuSheet ref={menuRef} onMove={(id) => moveRef.current?.present(id)} />
        <MoveRoutineSheet ref={moveRef} onNewFolder={(after) => folderRef.current?.presentCreate(after)} />
      </Screen>
    );
  }

  return (
    <Screen title={t('workout.hubTitle')}>
      <Button title={t('workout.startEmpty')} size="lg" onPress={handleStartEmpty} />
      <Button title={t('workout.repeatLast')} variant="secondary" size="md" onPress={handleRepeat} disabled={!hasHistory} />
      <Text variant="micro" tone="t3">
        {t('workout.myRoutines')}
      </Text>
      {routinesContent}
      <FolderSheet ref={folderRef} />
      <RoutineMenuSheet ref={menuRef} onMove={(id) => moveRef.current?.present(id)} />
      <MoveRoutineSheet ref={moveRef} onNewFolder={(after) => folderRef.current?.presentCreate(after)} />
    </Screen>
  );
}
