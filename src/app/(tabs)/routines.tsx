// Routines tab (spec 04.2): explorer row, folders with counts and menus,
// cards with ⋯ everywhere, move chooser, DragList resync.

import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { DragList } from '@/components/ui/DragList';
import { FolderRow } from '@/components/routines/FolderRow';
import { FolderSheet, type FolderSheetHandle } from '@/components/routines/FolderSheet';
import { MoveRoutineSheet, type MoveRoutineSheetHandle } from '@/components/routines/MoveRoutineSheet';
import { RoutineCard } from '@/components/routines/RoutineCard';
import { RoutineMenuSheet, type RoutineMenuSheetHandle } from '@/components/routines/RoutineMenuSheet';
import { db } from '@/db/client';
import { deleteFolder, reorderFolders, reorderRoutines } from '@/db/repo/routines';
import { useRoutines } from '@/store/routines-query';
import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { radius, space } from '@/theme/tokens';

export default function RoutinesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { routines: trees, folders: folderRows } = useRoutines();
  const [open, setOpen] = useState<Record<string, boolean>>(() => kvGetJSON<Record<string, boolean>>('routines.expandedFolders', {}));
  const folderRef = useRef<FolderSheetHandle>(null);
  const menuRef = useRef<RoutineMenuSheetHandle>(null);
  const moveRef = useRef<MoveRoutineSheetHandle>(null);

  const byFolder = new Map<string, typeof trees>();
  for (const r of trees) {
    if (r.folderId) {
      const list = byFolder.get(r.folderId) ?? [];
      list.push(r);
      byFolder.set(r.folderId, list);
    }
  }
  const loose = trees.filter((r) => !r.folderId);
  const toggle = (id: string) => {
    const next = { ...open, [id]: !open[id] };
    setOpen(next);
    kvSetJSON('routines.expandedFolders', next);
  };
  const start = async (routineId: string) => {
    if (useActiveWorkout.getState().workout) {
      const ok = await confirm({ title: t('workout.alreadyActiveTitle'), body: t('workout.inProgressHint'), confirmLabel: t('workout.alreadyActiveReplace'), cancelLabel: t('workout.alreadyActiveResume') });
      if (!ok) return;
      await useActiveWorkout.getState().abandon();
    }
    await useActiveWorkout.getState().startFromRoutine(routineId);
    router.push('/logger' as never);
  };
  const askDeleteFolder = (folder: { id: string; name: string }) => {
    confirm({ title: t('routines.folders.deleteTitle', { name: folder.name }), body: t('routines.folders.deleteBody'), confirmLabel: t('common.delete'), cancelLabel: t('common.cancel'), destructive: true }).then((ok) => {
      if (ok) deleteFolder(db, folder.id);
    });
  };

  if (trees.length === 0 && folderRows.length === 0) {
    return (
      <Screen title={t('routines.title')}>
        <EmptyState title={t('routines.empty.title')} body={t('routines.empty.body')} cta={{ title: t('routines.new'), onPress: () => router.push('/routine/edit' as never) }} />
        <Button title={t('routines.explore')} variant="ghost" onPress={() => router.push('/routine/programs' as never)} />
      </Screen>
    );
  }
  return (
    <Screen title={t('routines.title')}>
      <View style={styles.header}>
        <IconButton icon="folder" label={t('routines.newFolder')} size={44} onPress={() => folderRef.current?.presentCreate()} />
        <Button title={t('routines.new')} variant="primary" size="sm" onPress={() => router.push('/routine/edit' as never)} />
      </View>
      <Pressable onPress={() => router.push('/routine/programs' as never)} style={styles.explorerRow}>
        <Text variant="headline">{t('routines.explore')}</Text>
      </Pressable>
      <ScrollView contentContainerStyle={styles.list}>
        <Text variant="micro" tone="t3">{t('workout.myRoutines')}</Text>
        <DragList data={folderRows} keyExtractor={(f) => f.id} onReorder={(ids) => reorderFolders(db, ids)}
          renderItem={({ item: folder }) => (
            <FolderRow folder={folder} count={byFolder.get(folder.id)?.length ?? 0} expanded={!!open[folder.id]} onToggle={() => toggle(folder.id)}
              onRename={() => folderRef.current?.presentRename(folder)} onDelete={() => askDeleteFolder(folder)}>
              {(byFolder.get(folder.id) ?? []).map((r) => (
                <RoutineCard key={r.id} routine={r} onStart={() => start(r.id)} onMenu={() => menuRef.current?.present(r.id)} />
              ))}
            </FolderRow>
          )}
        />
        <DragList data={loose} keyExtractor={(r) => r.id} onReorder={(ids) => reorderRoutines(db, null, ids)}
          renderItem={({ item: r }) => <RoutineCard routine={r} onStart={() => start(r.id)} onMenu={() => menuRef.current?.present(r.id)} />}
        />
      </ScrollView>
      <FolderSheet ref={folderRef} />
      <RoutineMenuSheet ref={menuRef} onMove={(id) => moveRef.current?.present(id)} />
      <MoveRoutineSheet ref={moveRef} onNewFolder={(after) => folderRef.current?.presentCreate(after)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: space.lg },
  explorerRow: { padding: space.lg, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, marginHorizontal: space.lg },
  list: { gap: space.md, padding: space.lg, paddingBottom: 120 },
});
