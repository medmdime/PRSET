// Logger header ⋯ menu (spec 03.2): native MenuView around the ⋯ trigger.
// Actions: adjust start time / reorder / workout settings / abandon or delete
// (destructive, through confirm() as before). The start-time and settings
// sheets are input sheets presented from the menu callbacks.
//
// The session is a sheet inside the tabs, not a route (M-020): abandoning or
// deleting only changes the store — the sheet leaves the screen (`discard`)
// and goes away with the workout.
// There is nothing to dismiss, and `router.dismissAll()` from here was an
// action no navigator handled (or one that popped the tab underneath).

import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';
import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { IconMoreHorizontal } from '@/components/ui/icons';
import { confirm } from '@/store/dialog';
import { useActiveWorkout } from '@/store/active-workout';
import { showToast } from '@/store/toast';
import { db } from '@/db/client';
import { deleteWorkout } from '@/db/repo/workouts';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { StartTimeSheet } from '@/components/logger/StartTimeSheet';
import { WorkoutSettingsSheet } from '@/components/logger/WorkoutSettingsSheet';
import type { SheetHandle } from '@/components/ui/Sheet';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

export function WorkoutMenu() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const abandon = useActiveWorkout((s) => s.abandon);
  const { discard } = useWorkoutPresentation();
  const mode = useActiveWorkout((s) => s.mode);
  const editWorkoutId = useActiveWorkout((s) => s.editWorkoutId);
  const draft = useActiveWorkout((s) => s.workout);
  const isEdit = mode === 'edit';
  const startRef = useRef<SheetHandle>(null);
  const settingsRef = useRef<SheetHandle>(null);

  const actions: MenuAction[] = [
    { id: 'adjustStart', title: t('workout.menu.adjustStart'), image: 'clock' },
    { id: 'reorder', title: t('workout.menu.reorder'), image: 'arrow.up.arrow.down' },
    { id: 'settings', title: t('workout.menu.settings'), image: 'gearshape' },
    isEdit
      ? { id: 'delete', title: t('workout.actions.delete'), image: 'trash', attributes: { destructive: true } }
      : { id: 'abandon', title: t('workout.menu.abandon'), image: 'trash', attributes: { destructive: true } },
  ];

  const onPressAction = ({ nativeEvent }: NativeActionEvent) => {
    switch (nativeEvent.event) {
      case 'adjustStart':
        startRef.current?.present();
        break;
      case 'reorder':
        router.push('/logger/reorder');
        break;
      case 'settings':
        settingsRef.current?.present();
        break;
      case 'delete': {
        if (!editWorkoutId) return;
        const body = draft?.stravaState === 'sent' ? `${t('workout.delete.body')}\n${t('strava.deleteWarning')}` : t('workout.delete.body');
        void (async () => {
          const ok = await confirm({ title: t('workout.delete.title'), body, confirmLabel: t('workout.delete.confirm'), cancelLabel: t('common.cancel'), destructive: true });
          if (ok === true) {
            deleteWorkout(db, editWorkoutId);
            useActiveWorkout.getState().cancelEdit();
            router.navigate('/(tabs)/(history)/history');
            showToast({ message: t('workout.delete.done') });
          }
        })();
        break;
      }
      case 'abandon':
        void (async () => {
          const ok = await confirm({ title: t('workout.abandonDialog.title'), body: t('workout.abandonDialog.body'), confirmLabel: t('workout.abandonDialog.confirm'), cancelLabel: t('workout.abandonDialog.cancel'), destructive: true });
          // The sheet slides away with the workout still in it; then the store is emptied.
          if (ok === true) await discard(abandon);
        })();
        break;
    }
  };

  return (
    <>
      <MenuView actions={actions} onPressAction={onPressAction} shouldOpenOnLongPress={false}>
        <View style={[styles.trigger, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('common.moreActions')}>
          <IconMoreHorizontal size={20} color={c.t3} />
        </View>
      </MenuView>
      <StartTimeSheet ref={startRef} />
      <WorkoutSettingsSheet ref={settingsRef} />
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { width: 44, height: 44, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
