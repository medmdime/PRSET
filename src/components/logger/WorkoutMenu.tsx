import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { confirm } from '@/store/dialog';
import { useActiveWorkout } from '@/store/active-workout';
import { StartTimeSheet } from '@/components/logger/StartTimeSheet';
import { WorkoutSettingsSheet } from '@/components/logger/WorkoutSettingsSheet';
import type { SheetHandle } from '@/components/ui/Sheet';
import { space } from '@/theme/tokens';

export function WorkoutMenu({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const abandon = useActiveWorkout((s) => s.abandon);
  const startRef = useRef<SheetHandle>(null);
  const settingsRef = useRef<SheetHandle>(null);
  return (
    <View style={styles.container}>
      <Button title={t('workout.menu.adjustStart')} variant="ghost" onPress={() => startRef.current?.present()} />
      <Button title={t('workout.menu.reorder')} variant="ghost" onPress={() => { onClose(); router.push('/logger/reorder' as never); }} />
      <Button title={t('workout.menu.settings')} variant="ghost" onPress={() => settingsRef.current?.present()} />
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
      <StartTimeSheet ref={startRef} />
      <WorkoutSettingsSheet ref={settingsRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.sm, padding: space.lg },
});
