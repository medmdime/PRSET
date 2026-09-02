import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';
import { useActiveWorkout } from '@/store/active-workout';

export function WorkoutMenu({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const abandon = useActiveWorkout((s) => s.abandon);
  return (
    <View style={styles.container}>
      <Button title={t('workout.menu.adjustStart')} variant="ghost" onPress={() => showToast({ message: t('common.soon') })} />
      <Button title={t('workout.menu.reorder')} variant="ghost" onPress={() => showToast({ message: t('common.soon') })} />
      <Button title={t('workout.menu.settings')} variant="ghost" onPress={() => showToast({ message: t('common.soon') })} />
      <Button
        title={t('workout.menu.abandon')}
        variant="ghost"
        onPress={async () => {
          const ok = await confirm({ title: t('workout.abandonDialog.title'), body: t('workout.abandonDialog.body'), confirmLabel: t('common.delete'), destructive: true });
          if (ok) {
            await abandon();
            onClose();
            router.back();
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, padding: 16 },
});
