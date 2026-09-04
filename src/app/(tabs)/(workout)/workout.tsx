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
import { IconRepeat } from '@/components/ui/icons';
import { FolderRow } from '@/components/routines/FolderRow';
import { FolderSheet, type FolderSheetHandle } from '@/components/routines/FolderSheet';
import { MoveRoutineSheet, type MoveRoutineSheetHandle } from '@/components/routines/MoveRoutineSheet';
import { RoutineCard } from '@/components/routines/RoutineCard';
import { RoutineShareSheet, type RoutineShareSheetHandle } from '@/components/routines/RoutineShareSheet';
import { InProgressCard } from '@/components/logger/InProgressCard';
import { db } from '@/db/client';
import { deleteFolder } from '@/db/repo/routines';
import { workouts } from '@/db/schema';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { useRoutines } from '@/store/routines-query';
import { useGuardedWorkoutStart } from '@/hooks/use-guarded-workout-start';
import { space } from '@/theme/tokens';

export default function WorkoutHubScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const workout = useActiveWorkout((s) => s.workout);
  const { routines, folders } = useRoutines();
  const { handleStartEmpty, handleStartRoutine, handleRepeat } = useGuardedWorkoutStart();
  const { data: lastRows } = useLiveQuery(db.select().from(workouts).where(eq(workouts.status, 'completed')));
  const hasHistory = ((lastRows as unknown as typeof workouts.$inferSelect[]) ?? []).filter((w) => w.deletedAt == null).length > 0;
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(kvGetJSON<string[]>('hub.folders.expanded', [])));
  const folderRef = useRef<FolderSheetHandle>(null);
  const shareRef = useRef<RoutineShareSheetHandle>(null);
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

  const byFolder = new Map<string | null, typeof routines>();
  for (const r of routines) {
    const key = (r.folderId as string | null) ?? null;
    const list = byFolder.get(key) ?? [];
    list.push(r);
    byFolder.set(key, list);
  }
  const rootRoutines = byFolder.get(null) ?? [];

  // H-018: chrome only for the first 3 routine cards above the glow
  // (≤ ~6 BlurViews on screen); the rest stay opaque.
  const chromeIds = (() => {
    const ids: string[] = [];
    for (const f of folders) for (const r of byFolder.get(f.id) ?? []) ids.push(r.id);
    for (const r of rootRoutines) ids.push(r.id);
    return new Set(ids.slice(0, 3));
  })();
  const routinesContent =
    routines.length === 0 ? (
      <EmptyState title={t('workout.hub.emptyRoutinesTitle')} body={t('workout.hub.emptyRoutinesBody')} cta={{ title: t('workout.hub.goToRoutines'), onPress: () => router.navigate('/(tabs)/(routines)/routines') }} />
    ) : (
      <View style={{ gap: space.md }}>
        {folders.map((f) => {
          const list = byFolder.get(f.id) ?? [];
          return (
            <FolderRow key={f.id} folder={f} count={list.length} expanded={expanded.has(f.id)} onToggle={() => toggleFolder(f.id)} onRename={() => folderRef.current?.presentRename(f)} onDelete={() => askDeleteFolder(f)}>
              {list.map((r) => (
                <RoutineCard key={r.id} routine={r} chrome={chromeIds.has(r.id)} onStart={() => handleStartRoutine(r.id)} onMove={(id) => moveRef.current?.present(id)} onShare={(id) => shareRef.current?.present(id)} />
              ))}
            </FolderRow>
          );
        })}
        {rootRoutines.map((r) => (
          <RoutineCard key={r.id} routine={r} chrome={chromeIds.has(r.id)} onStart={() => handleStartRoutine(r.id)} onMove={(id) => moveRef.current?.present(id)} onShare={(id) => shareRef.current?.present(id)} />
        ))}
      </View>
    );

  if (workout) {
    return (
      <Screen title={t('workout.hubTitle')} glow>
        <InProgressCard />
        {hasHistory ? (
          <Button title={t('workout.repeatLast')} variant="ghost" size="md" leading={<IconRepeat size={16} />} onPress={handleRepeat} disabled />
        ) : null}
        <Text variant="micro" tone="t3">
          {t('workout.myRoutines')}
        </Text>
        {routinesContent}
        <FolderSheet ref={folderRef} />
        <RoutineShareSheet ref={shareRef} />
        <MoveRoutineSheet ref={moveRef} onNewFolder={(after) => folderRef.current?.presentCreate(after)} />
      </Screen>
    );
  }

  return (
    <Screen title={t('workout.hubTitle')} glow>
      <Button title={t('workout.startEmpty')} size="lg" onPress={handleStartEmpty} />
      {hasHistory ? (
        <Button title={t('workout.repeatLast')} variant="ghost" size="md" leading={<IconRepeat size={16} />} onPress={handleRepeat} />
      ) : null}
      <Text variant="micro" tone="t3">
        {t('workout.myRoutines')}
      </Text>
      {routinesContent}
      <FolderSheet ref={folderRef} />
      <RoutineShareSheet ref={shareRef} />
      <MoveRoutineSheet ref={moveRef} onNewFolder={(after) => folderRef.current?.presentCreate(after)} />
    </Screen>
  );
}