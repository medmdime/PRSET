// Card ⋯ menu sheet (spec 04.2): edit, duplicate, share, move, archive, delete.

import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { db } from '@/db/client';
import { archiveRoutine, deleteRoutine, duplicateRoutine, getRoutine, unarchiveRoutine } from '@/db/repo/routines';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

import { RoutineShareSheet, type RoutineShareSheetHandle } from './RoutineShareSheet';

export interface RoutineMenuSheetHandle {
  present: (routineId: string) => void;
  dismiss: () => void;
}

export const RoutineMenuSheet = forwardRef<RoutineMenuSheetHandle, { onMove: (routineId: string) => void }>(function RoutineMenuSheet({ onMove }, ref) {
  const { t } = useTranslation();
  const router = useRouter();
  const sheetRef = useRef<SheetHandle>(null);
  const shareRef = useRef<RoutineShareSheetHandle>(null);
  const [routineId, setRoutineId] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({
    present: (id) => {
      setRoutineId(id);
      sheetRef.current?.present();
    },
    dismiss: () => sheetRef.current?.dismiss(),
  }));

  const close = () => sheetRef.current?.dismiss();

  return (
    <>
      <Sheet ref={sheetRef} snapPoints={['55%']}>
        <View style={styles.content}>
          <Button
            title={t('common.edit')}
            variant="ghost"
            onPress={() => {
              close();
              if (routineId) router.push(`/routine/edit?id=${routineId}` as never);
            }}
          />
          <Button
            title={t('routines.menu.duplicate')}
            variant="ghost"
            onPress={() => {
              if (routineId) duplicateRoutine(db, routineId);
              showToast({ message: t('routines.toast.duplicated') });
              close();
            }}
          />
          <Button
            title={t('routines.menu.share')}
            variant="ghost"
            onPress={() => {
              close();
              if (routineId) shareRef.current?.present(routineId);
            }}
          />
          <Button
            title={t('routines.menu.move')}
            variant="ghost"
            onPress={() => {
              close();
              if (routineId) onMove(routineId);
            }}
          />
          <Button
            title={t('routines.menu.archive')}
            variant="ghost"
            onPress={() => {
              if (!routineId) return;
              const id = routineId;
              archiveRoutine(db, id);
              showToast({ message: t('routines.toast.archived'), action: { label: t('common.undo'), onPress: () => unarchiveRoutine(db, id) } });
              close();
            }}
          />
          <Button
            title={t('common.delete')}
            variant="destructive"
            onPress={() => {
              if (!routineId) return;
              const tree = getRoutine(db, routineId);
              const title = tree ? t('routines.confirmDelete.title', { title: tree.title }) : t('routines.confirmDelete.title', { title: '' });
              close();
              confirm({
                title,
                body: t('routines.confirmDelete.body'),
                confirmLabel: t('common.delete'),
                cancelLabel: t('common.cancel'),
                destructive: true,
              }).then((ok) => {
                if (ok && routineId) deleteRoutine(db, routineId);
              });
            }}
          />
        </View>
      </Sheet>
      <RoutineShareSheet ref={shareRef} />
    </>
  );
});

const styles = StyleSheet.create({
  content: { gap: space.sm },
});
