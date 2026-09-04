// Move-to-folder chooser sheet (spec 04.2): radio rows for root + every
// folder, the routine's current folder checked, moves immediately,
// "Nouveau dossier" delegates to FolderSheet.

import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { getRoutine, moveRoutine } from '@/db/repo/routines';
import { useRoutines } from '@/store/routines-query';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export interface MoveRoutineSheetHandle {
  present: (routineId: string, folderId?: string | null) => void;
  dismiss: () => void;
}

export const MoveRoutineSheet = forwardRef<MoveRoutineSheetHandle, { onNewFolder: (afterCreate: (id: string) => void) => void }>(function MoveRoutineSheet(
  { onNewFolder },
  ref,
) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const sheetRef = useRef<SheetHandle>(null);
  const [routineId, setRoutineId] = useState<string | null>(null);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const { folders } = useRoutines();

  useImperativeHandle(ref, () => ({
    present: (id, folderId) => {
      setRoutineId(id);
      setCurrentFolderId(folderId !== undefined ? folderId : (getRoutine(db, id)?.folderId ?? null));
      sheetRef.current?.present();
    },
    dismiss: () => sheetRef.current?.dismiss(),
  }));

  const move = (folderId: string | null) => {
    if (!routineId) return;
    moveRoutine(db, routineId, folderId);
    setCurrentFolderId(folderId);
    haptics.selection();
    sheetRef.current?.dismiss();
  };

  const renderRow = (key: string, label: string, checked: boolean, folderId: string | null, a11yLabel?: string) => (
    <Pressable
      key={key}
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      accessibilityLabel={a11yLabel ?? label}
      onPress={() => move(folderId)}
      style={[styles.row, { borderColor: c.line }]}
    >
      <View style={[styles.radio, { borderColor: checked ? c.t1 : c.t4 }]}>
        {checked ? <View style={[styles.dot, { backgroundColor: c.t1 }]} /> : null}
      </View>
      <Text variant="bodySm">{label}</Text>
    </Pressable>
  );

  return (
    <Sheet ref={sheetRef} snapPoints={['50%']} title={t('routines.menu.moveTitle')}>
      <View style={styles.content}>
        {renderRow('none', t('routines.folders.none'), currentFolderId == null, null)}
        {folders.map((f) => renderRow(f.id, f.name, currentFolderId === f.id, f.id))}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            const pending = routineId;
            sheetRef.current?.dismiss();
            onNewFolder((newId) => {
              if (pending) moveRoutine(db, pending, newId);
            });
          }}
          style={[styles.row, { borderColor: c.line }]}
        >
          <Text variant="bodySm">＋ {t('routines.newFolder')}</Text>
        </Pressable>
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  content: { gap: space.sm },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md },
  radio: { width: 20, height: 20, borderRadius: radius.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: radius.pill },
});
