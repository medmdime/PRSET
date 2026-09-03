import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { confirm } from '@/store/dialog';
import { useActiveWorkout } from '@/store/active-workout';
import { showToast } from '@/store/toast';
import { db } from '@/db/client';
import { deleteWorkout } from '@/db/repo/workouts';
import { StartTimeSheet } from '@/components/logger/StartTimeSheet';
import { WorkoutSettingsSheet } from '@/components/logger/WorkoutSettingsSheet';
import type { SheetHandle } from '@/components/ui/Sheet';
import { space } from '@/theme/tokens';

export function WorkoutMenu({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const abandon = useActiveWorkout((s) => s.abandon);
  const mode = useActiveWorkout((s) => s.mode);
  const editWorkoutId = useActiveWorkout((s) => s.editWorkoutId);
  const draft = useActiveWorkout((s) => s.workout);
  const isEdit = mode === 'edit';
  const startRef = useRef<SheetHandle>(null);
  const settingsRef = useRef<SheetHandle>(null);
  return (
    <View style={styles.container}>
      <Button title={t('workout.menu.adjustStart')} variant="ghost" onPress={() => startRef.current?.present()} />
      <Button title={t('workout.menu.reorder')} variant="ghost" onPress={() => { onClose(); router.push('/logger/reorder' as never); }} />
      <Button title={t('workout.menu.settings')} variant="ghost" onPress={() => settingsRef.current?.present()} />
      {isEdit ? (
        <Button
          title={t('workout.actions.delete')}
          variant="destructive"
          onPress={async () => {
            if (!editWorkoutId) return;
            const body = draft?.stravaState === 'sent' ? `${t('workout.delete.body')}\n${t('strava.deleteWarning')}` : t('workout.delete.body');
            const ok = await confirm({ title: t('workout.delete.title'), body, confirmLabel: t('workout.delete.confirm'), cancelLabel: t('common.cancel'), destructive: true });
            if (ok === true) {
              deleteWorkout(db, editWorkoutId);
              useActiveWorkout.getState().cancelEdit();
              onClose();
              router.dismissAll();
              router.replace('/(tabs)' as never);
              showToast({ message: t('workout.delete.done') });
            }
          }}
        />
      ) : (
      <Button
        title={t('workout.menu.abandon')}
        variant="destructive"
        onPress={async () => {
          const ok = await confirm({ title: t('workout.abandonDialog.title'), body: t('workout.abandonDialog.body'), confirmLabel: t('workout.abandonDialog.confirm'), cancelLabel: t('workout.abandonDialog.cancel'), destructive: true });
          if (ok) {
            await abandon();
            onClose();
            router.dismissAll();
          }
        }}
      />
      )}
      <StartTimeSheet ref={startRef} />
      <WorkoutSettingsSheet ref={settingsRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.sm, padding: space.lg },
});
