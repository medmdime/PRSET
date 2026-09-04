// Card ⋯ menu (spec 04.2): edit, duplicate, share, move, archive, delete.
// Native MenuView (H-012) wrapping the ⋯ trigger; same i18n labels as
// before, destructive delete. The share/move sheets stay mounted by the
// screen and are opened through the `onShare` / `onMove` callbacks.

import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { IconMoreHorizontal } from '@/components/ui/icons';
import { db } from '@/db/client';
import { archiveRoutine, deleteRoutine, duplicateRoutine, getRoutine, unarchiveRoutine } from '@/db/repo/routines';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

export function RoutineMenu({ routineId, onMove, onShare }: { routineId: string; onMove: (routineId: string) => void; onShare: (routineId: string) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();

  const actions: MenuAction[] = [
    { id: 'edit', title: t('common.edit'), image: 'pencil' },
    { id: 'duplicate', title: t('routines.menu.duplicate'), image: 'doc.on.doc' },
    { id: 'share', title: t('routines.menu.share'), image: 'square.and.arrow.up' },
    { id: 'move', title: t('routines.menu.move'), image: 'folder' },
    { id: 'archive', title: t('routines.menu.archive'), image: 'archivebox' },
    { id: 'delete', title: t('common.delete'), image: 'trash', attributes: { destructive: true } },
  ];

  const onPressAction = ({ nativeEvent }: NativeActionEvent) => {
    const id = routineId;
    switch (nativeEvent.event) {
      case 'edit':
        router.push({ pathname: '/routine/edit', params: { id } });
        break;
      case 'duplicate':
        duplicateRoutine(db, id);
        showToast({ message: t('routines.toast.duplicated') });
        break;
      case 'share':
        onShare(id);
        break;
      case 'move':
        onMove(id);
        break;
      case 'archive':
        archiveRoutine(db, id);
        showToast({ message: t('routines.toast.archived'), action: { label: t('common.undo'), onPress: () => unarchiveRoutine(db, id) } });
        break;
      case 'delete': {
        const tree = getRoutine(db, id);
        const title = t('routines.confirmDelete.title', { title: tree?.title ?? '' });
        void confirm({
          title,
          body: t('routines.confirmDelete.body'),
          confirmLabel: t('common.delete'),
          cancelLabel: t('common.cancel'),
          destructive: true,
        }).then((ok) => {
          if (ok) deleteRoutine(db, id);
        });
        break;
      }
    }
  };

  return (
    <MenuView actions={actions} onPressAction={onPressAction}>
      <View style={[styles.trigger, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('common.options')}>
        <IconMoreHorizontal size={20} color={c.t1} />
      </View>
    </MenuView>
  );
}

const styles = StyleSheet.create({
  trigger: { width: 44, height: 44, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
