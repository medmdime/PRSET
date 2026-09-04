// Card ⋯ menu (spec 04.2): edit, duplicate, share, move, archive, delete.
// Anchored `@rn-primitives/dropdown-menu` opened from the ⋯ trigger.

import * as DropdownMenu from '@rn-primitives/dropdown-menu';
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { IconTrash } from '@/components/ui/icons';
import { db } from '@/db/client';
import { archiveRoutine, deleteRoutine, duplicateRoutine, getRoutine, unarchiveRoutine } from '@/db/repo/routines';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { RoutineShareSheet, type RoutineShareSheetHandle } from './RoutineShareSheet';

export interface RoutineMenuSheetHandle {
  present: (routineId: string) => void;
  dismiss: () => void;
}

export const RoutineMenuSheet = forwardRef<RoutineMenuSheetHandle, { onMove: (routineId: string) => void }>(function RoutineMenuSheet({ onMove }, ref) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const triggerRef = useRef<DropdownMenu.TriggerRef>(null);
  const shareRef = useRef<RoutineShareSheetHandle>(null);
  const [routineId, setRoutineId] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({
    present: (id) => {
      setRoutineId(id);
      triggerRef.current?.open();
    },
    dismiss: () => triggerRef.current?.close(),
  }));

  const menuColors: ViewStyle = { backgroundColor: c.s2, borderColor: c.line };

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger ref={triggerRef} accessible={false} style={styles.anchor} />
        <DropdownMenu.Portal>
          <DropdownMenu.Overlay style={styles.overlay} />
          <DropdownMenu.Content align="end" sideOffset={4} style={StyleSheet.flatten([styles.menu, menuColors])}>
            <DropdownMenu.Item textValue={t('common.edit')} style={styles.item} onPress={() => {
              if (routineId) router.push({ pathname: '/routine/edit', params: { id: routineId } });
            }}>
              <Text variant="bodySm">{t('common.edit')}</Text>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              textValue={t('routines.menu.duplicate')}
              style={styles.item}
              onPress={() => {
                if (routineId) {
                  duplicateRoutine(db, routineId);
                  showToast({ message: t('routines.toast.duplicated') });
                }
              }}
            >
              <Text variant="bodySm">{t('routines.menu.duplicate')}</Text>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              textValue={t('routines.menu.share')}
              style={styles.item}
              onPress={() => {
                if (routineId) shareRef.current?.present(routineId);
              }}
            >
              <Text variant="bodySm">{t('routines.menu.share')}</Text>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              textValue={t('routines.menu.move')}
              style={styles.item}
              onPress={() => {
                if (routineId) onMove(routineId);
              }}
            >
              <Text variant="bodySm">{t('routines.menu.move')}</Text>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              textValue={t('routines.menu.archive')}
              style={styles.item}
              onPress={() => {
                if (!routineId) return;
                const id = routineId;
                archiveRoutine(db, id);
                showToast({ message: t('routines.toast.archived'), action: { label: t('common.undo'), onPress: () => unarchiveRoutine(db, id) } });
              }}
            >
              <Text variant="bodySm">{t('routines.menu.archive')}</Text>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              textValue={t('common.delete')}
              style={styles.item}
              onPress={() => {
                if (!routineId) return;
                const tree = getRoutine(db, routineId);
                const title = tree ? t('routines.confirmDelete.title', { title: tree.title }) : t('routines.confirmDelete.title', { title: '' });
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
            >
              <IconTrash size={18} color={c.fail} />
              <Text variant="bodySm" tone="fail">
                {t('common.delete')}
              </Text>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <RoutineShareSheet ref={shareRef} />
    </>
  );
});

const styles = StyleSheet.create({
  anchor: { width: 0, height: 0, opacity: 0 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  menu: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, padding: space.sm, gap: space.xs, minWidth: 220 },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingHorizontal: space.sm, borderRadius: radius.sm },
});
