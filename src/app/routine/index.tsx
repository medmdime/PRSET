// Routines list (spec 04.2), pushed from the Séance tab: always-visible explorer card,
// folders with counts and menus, cards with ⋯ everywhere, move chooser,
// DragList resync, skeleton loading, single scroll surface.

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { headerActions } from '@/components/navigation/header-actions';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { DragList } from '@/components/ui/DragList';
import { IconChevronRight } from '@/components/ui/icons';
import { FolderRow } from '@/components/routines/FolderRow';
import { FolderSheet, type FolderSheetHandle } from '@/components/routines/FolderSheet';
import { MoveRoutineSheet, type MoveRoutineSheetHandle } from '@/components/routines/MoveRoutineSheet';
import { RoutineCard } from '@/components/routines/RoutineCard';
import { RoutineShareSheet, type RoutineShareSheetHandle } from '@/components/routines/RoutineShareSheet';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { useBottomInset } from '@/components/navigation/BannerSlot';
import { db } from '@/db/client';
import { deleteFolder, reorderRoutines, type RoutineTree } from '@/db/repo/routines';
import type { folders } from '@/db/schema';
import { useRoutines } from '@/store/routines-query';
import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { ids } from '@/testing/ids';
import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';

type Folder = typeof folders.$inferSelect;

type RoutinesRow = { key: string; kind: 'folder'; folder: Folder } | { key: string; kind: 'routine'; routine: RoutineTree };

export default function RoutinesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { present } = useWorkoutPresentation();
  const { c } = useTheme();
  const bottomInset = useBottomInset();
  const { routines: trees, folders: folderRows, loading } = useRoutines();
  const [open, setOpen] = useState<Record<string, boolean>>(() => kvGetJSON<Record<string, boolean>>('routines.expandedFolders', {}));
  const folderRef = useRef<FolderSheetHandle>(null);
  const shareRef = useRef<RoutineShareSheetHandle>(null);
  const moveRef = useRef<MoveRoutineSheetHandle>(null);

  const byFolder = useMemo(() => {
    const m = new Map<string, typeof trees>();
    for (const r of trees) {
      if (r.folderId) {
        const list = m.get(r.folderId) ?? [];
        list.push(r);
        m.set(r.folderId, list);
      }
    }
    return m;
  }, [trees]);
  const loose = useMemo(() => trees.filter((r) => !r.folderId), [trees]);
  // Virtualized outer list: folders then loose routines. Drag reorder lives
  // only inside an expanded folder (G-059); folder order follows the query.
  const rows = useMemo<RoutinesRow[]>(
    () => [...folderRows.map((f) => ({ key: `folder-${f.id}`, kind: 'folder' as const, folder: f })), ...loose.map((r) => ({ key: `routine-${r.id}`, kind: 'routine' as const, routine: r }))],
    [folderRows, loose],
  );
  const toggle = useCallback((id: string) => {
    setOpen((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      kvSetJSON('routines.expandedFolders', next);
      return next;
    });
  }, []);
  const start = useCallback(
    async (routineId: string) => {
      if (useActiveWorkout.getState().workout) {
        const ok = await confirm({
          title: t('workout.activeExists.title'),
          body: t('workout.activeExists.body'),
          confirmLabel: t('workout.resume'),
          cancelLabel: t('common.cancel'),
        });
        if (ok !== true) return;
        present();
        return;
      }
      await useActiveWorkout.getState().startFromRoutine(routineId);
      present();
    },
    [present, t],
  );
  const askDeleteFolder = useCallback((folder: { id: string; name: string }) => {
    confirm({ title: t('routines.folders.deleteTitle', { name: folder.name }), body: t('routines.folders.deleteBody'), confirmLabel: t('common.delete'), cancelLabel: t('common.cancel'), destructive: true }).then((ok) => {
      if (ok) deleteFolder(db, folder.id);
    });
  }, [t]);

  const renderRow = useCallback(
    ({ item, index }: { item: RoutinesRow; index: number }) => {
      if (item.kind === 'routine') {
        const r = item.routine;
        // H-018: chrome only for the first 3 rows (≤ ~6 BlurViews on screen).
        return <RoutineCard routine={r} chrome={index < 3} onStart={() => start(r.id)} onMove={(id) => moveRef.current?.present(id)} onShare={(id) => shareRef.current?.present(id)} />;
      }
      const folder = item.folder;
      return (
        <FolderRow folder={folder} count={byFolder.get(folder.id)?.length ?? 0} expanded={!!open[folder.id]} onToggle={() => toggle(folder.id)}
          onRename={() => folderRef.current?.presentRename(folder)} onDelete={() => askDeleteFolder(folder)}>
          <DragList data={byFolder.get(folder.id) ?? []} keyExtractor={(r) => r.id} onReorder={(ids) => reorderRoutines(db, folder.id, ids)}
            renderItem={({ item: r }) => <RoutineCard routine={r} onStart={() => start(r.id)} onMove={(id) => moveRef.current?.present(id)} onShare={(id) => shareRef.current?.present(id)} />}
          />
        </FolderRow>
      );
    },
    [byFolder, open, askDeleteFolder, start, toggle],
  );

  // H-013: the "new routine" plus lives in the native header (see
  // `(routines)/_layout.tsx`); the folder button stays in the content — it
  // opens a sheet owned by this screen.
  const folderButton = (
    <View style={styles.toolRow}>
      <View style={styles.spacer} />
      <IconButton icon="folder" label={t('routines.newFolder')} size={44} onPress={() => folderRef.current?.presentCreate()} />
    </View>
  );
  const explorer = (
    <Card material="chrome" style={styles.explorerRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('routines.explore')}
        onPress={() => router.push('/routine/programs')}
        style={styles.explorerPress}
      >
        <Text variant="headline">{t('routines.explore')}</Text>
        <IconChevronRight size={16} color={c.t3} />
      </Pressable>
    </Card>
  );

  const hasRows = rows.length > 0;
  const isEmpty = !loading && trees.length === 0 && folderRows.length === 0;

  // K-010: the FlatList is the screen's first child at the top edge with
  // `contentInsetAdjustmentBehavior="automatic"` so the native large title
  // collapses and blurs like Profil. The folder button, explorer card and
  // section label live in `ListHeaderComponent`; skeleton / empty states
  // render through `ListEmptyComponent` so the list stays mounted. Margins
  // and bottom inset come from the content container via `useBottomInset`.
  const listHeader = (
    <View style={styles.header}>
      {!loading ? folderButton : null}
      {explorer}
      {hasRows ? <Text variant="micro" tone="t3">{t('workout.myRoutines')}</Text> : null}
    </View>
  );
  const listEmpty = loading ? (
    <View style={styles.empty}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} height={96} radius={12} />
      ))}
    </View>
  ) : isEmpty ? (
    <EmptyState
      title={t('routines.empty.title')}
      body={t('routines.empty.body')}
      cta={{ title: t('routines.new'), onPress: () => router.push('/routine/edit') }}
      secondaryCta={{ title: t('routines.explore'), onPress: () => router.push('/routine/programs') }}
    />
  ) : null;

  return (
    <>
      {/* The "new routine" button of the header; the folder button stays in the content (it opens a sheet owned by this screen). */}
      <Stack.Screen
        options={{
          ...headerActions({ right: [{ kind: 'icon', icon: 'plus', label: t('routines.new'), onPress: () => router.push('/routine/edit'), testID: ids.routines.create }] }),
        }}
      />
      <FlatList
        data={loading ? [] : rows}
        keyExtractor={(item) => item.key}
        renderItem={renderRow}
        style={styles.listFlex}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 16 }]}
      />
      <FolderSheet ref={folderRef} />
      <RoutineShareSheet ref={shareRef} />
      <MoveRoutineSheet ref={moveRef} onNewFolder={(after) => folderRef.current?.presentCreate(after)} />
    </>
  );
}

const styles = StyleSheet.create({
  toolRow: { flexDirection: 'row', alignItems: 'center' },
  spacer: { flex: 1 },
  explorerRow: { height: 56, justifyContent: 'center' },
  explorerPress: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  header: { gap: space.md },
  empty: { gap: space.md },
  list: { gap: space.md, paddingHorizontal: screenMargin },
  listFlex: { flex: 1 },
});
