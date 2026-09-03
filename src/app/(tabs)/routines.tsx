import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { DragList } from '@/components/ui/DragList';
import { FolderRow } from '@/components/routines/FolderRow';
import { RoutineCard } from '@/components/routines/RoutineCard';
import { db } from '@/db/client';
import { folders, routines } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRoutines } from '@/store/routines-query';
import { createFolder, deleteFolder, reorderFolders } from '@/db/repo/routines';
import { deleteRoutine, duplicateRoutine, moveRoutine, reorderRoutines } from '@/db/repo/routines';
import { useActiveWorkout } from '@/store/active-workout';
import { showToast } from '@/store/toast';
import { confirm } from '@/store/dialog';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';

export default function RoutinesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { routines: trees, folders: folderRows } = useRoutines();
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>(() => kvGetJSON<Record<string, boolean>>('routines.openFolders', {}));
  const folderSheetRef = useRef<SheetHandle>(null);
  const [folderName, setFolderName] = useState('');
  const menuRef = useRef<SheetHandle>(null);
  const [menuRoutineId, setMenuRoutineId] = useState<string | null>(null);

  const loose = trees.filter((r) => !r.folderId);
  const byFolder = new Map<string, typeof trees>();
  for (const r of trees) {
    if (r.folderId) {
      if (!byFolder.has(r.folderId)) byFolder.set(r.folderId, []);
      byFolder.get(r.folderId)!.push(r);
    }
  }

  const toggleFolder = (id: string) => {
    const next = { ...openFolders, [id]: !openFolders[id] };
    setOpenFolders(next);
    kvSetJSON('routines.openFolders', next);
  };

  const handleCreateFolder = () => {
    if (!folderName.trim()) return;
    createFolder(db as unknown as import('@/db/types').AppDb, folderName.trim());
    setFolderName('');
    folderSheetRef.current?.dismiss();
    showToast({ message: t('routines.toast.folderCreated') });
  };

  const handleStart = async (routineId: string) => {
    try {
      await useActiveWorkout.getState().startFromRoutine(routineId);
      router.push('/logger' as never);
    } catch {
      showToast({ message: t('workout.alreadyActiveTitle') });
    }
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
        <IconButton icon="plus" label={t('routines.newFolder')} onPress={() => folderSheetRef.current?.present()} size={36} />
        <Button title={t('routines.new')} variant="primary" size="sm" onPress={() => router.push('/routine/edit' as never)} />
      </View>
      <Pressable onPress={() => router.push('/routine/programs' as never)} style={styles.explorerRow}>
        <Text variant="headline">{t('routines.explore')}</Text>
      </Pressable>
      <ScrollView contentContainerStyle={styles.list}>
        <DragList
          data={folderRows as unknown as typeof folders.$inferSelect[]}
          keyExtractor={(f) => f.id}
          onReorder={(ids) => reorderFolders(db as unknown as import('@/db/types').AppDb, ids)}
          renderItem={({ item: folder }) => {
            const count = byFolder.get(folder.id)?.length ?? 0;
            const expanded = !!openFolders[folder.id];
            return (
              <FolderRow folder={folder} count={count} expanded={expanded} onToggle={() => toggleFolder(folder.id)}>
                {(byFolder.get(folder.id) ?? []).map((r) => (
                  <RoutineCard key={r.id} routine={r} onStart={() => handleStart(r.id)} />
                ))}
              </FolderRow>
            );
          }}
        />
        {loose.map((r) => (
          <View key={r.id} style={styles.cardWrap}>
            <RoutineCard routine={r} onStart={() => handleStart(r.id)} />
            <IconButton
              icon="more-horizontal"
              label={t('common.moreActions')}
              size={36}
              onPress={() => {
                setMenuRoutineId(r.id);
                menuRef.current?.present();
              }}
            />
          </View>
        ))}
      </ScrollView>
      <Sheet ref={folderSheetRef} snapPoints={['30%']}>
        <Field label={t('routines.folders.namePlaceholder')} value={folderName} onChangeText={setFolderName} placeholder={t('routines.folders.namePlaceholder')} />
        <Button title={t('routines.folders.create')} variant="primary" size="md" onPress={handleCreateFolder} />
      </Sheet>
      <Sheet ref={menuRef} snapPoints={['50%']}>
        {menuRoutineId ? (
          <View style={styles.menu}>
            <Button
              title={t('routines.menu.edit')}
              variant="ghost"
              onPress={() => {
                menuRef.current?.dismiss();
                router.push(`/routine/edit?id=${menuRoutineId}` as never);
              }}
            />
            <Button
              title={t('routines.menu.duplicate')}
              variant="ghost"
              onPress={() => {
                duplicateRoutine(db as unknown as import('@/db/types').AppDb, menuRoutineId);
                showToast({ message: t('routines.toast.duplicated') });
                menuRef.current?.dismiss();
              }}
            />
            <Button
              title={t('routines.menu.move')}
              variant="ghost"
              onPress={async () => {
                const foldersList = folderRows as unknown as typeof folders.$inferSelect[];
                if (foldersList.length === 0) {
                  showToast({ message: t('routines.folders.none') });
                  return;
                }
                const target = foldersList[0]!;
                moveRoutine(db as unknown as import('@/db/types').AppDb, menuRoutineId, target.id);
                menuRef.current?.dismiss();
              }}
            />
            <Button
              title={t('routines.menu.archive')}
              variant="ghost"
              onPress={() => {
                const { archiveRoutine } = require('@/db/repo/routines') as typeof import('@/db/repo/routines');
                archiveRoutine(db as unknown as import('@/db/types').AppDb, menuRoutineId);
                showToast({ message: t('routines.toast.archived') });
                menuRef.current?.dismiss();
              }}
            />
            <Button
              title={t('routines.confirmDelete.title')}
              variant="ghost"
              onPress={async () => {
                const ok = await confirm({ title: t('routines.confirmDelete.title', { title: '' }), confirmLabel: t('common.delete'), destructive: true });
                if (ok) {
                  deleteRoutine(db as unknown as import('@/db/types').AppDb, menuRoutineId);
                  menuRef.current?.dismiss();
                }
              }}
            />
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  explorerRow: { padding: 16, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, marginHorizontal: 16 },
  list: { gap: 12, padding: 16 },
  cardWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menu: { gap: 8, padding: 16 },
});
