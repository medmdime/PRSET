// Move-to-folder chooser sheet (spec 04.2): radio rows for root + every
// folder, moves immediately, "Nouveau dossier" delegates to FolderSheet.

import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { moveRoutine } from '@/db/repo/routines';
import { useRoutines } from '@/store/routines-query';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export interface MoveRoutineSheetHandle {
  present: (routineId: string) => void;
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
  const { folders } = useRoutines();

  useImperativeHandle(ref, () => ({
    present: (id) => {
      setRoutineId(id);
      sheetRef.current?.present();
    },
    dismiss: () => sheetRef.current?.dismiss(),
  }));

  const move = (folderId: string | null) => {
    if (!routineId) return;
    moveRoutine(db, routineId, folderId);
    haptics.selection();
    sheetRef.current?.dismiss();
  };

  return (
    <Sheet ref={sheetRef} snapPoints={['50%']} title={t('routines.menu.moveTitle')}>
      <View style={styles.content}>
        <Pressable accessibilityRole="radio" onPress={() => move(null)} style={[styles.row, { borderColor: c.line }]}>
          <Text variant="bodySm">{t('routines.folders.none')}</Text>
        </Pressable>
        {folders.map((f) => (
          <Pressable key={f.id} accessibilityRole="radio" onPress={() => move(f.id)} style={[styles.row, { borderColor: c.line }]}>
            <Text variant="bodySm">{f.name}</Text>
          </Pressable>
        ))}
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
  row: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.md, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md },
});
