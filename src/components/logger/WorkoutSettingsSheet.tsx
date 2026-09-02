import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { Stepper } from '@/components/ui/Stepper';
import { formatChrono } from '@/domain/calc';
import { useSettings } from '@/store/settings';
import { useRouter } from 'expo-router';

export const WorkoutSettingsSheet = React.forwardRef<SheetHandle, object>((_props, ref) => {
  const { t } = useTranslation();
  const router = useRouter();
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const showRpe = useSettings((s) => s.showRpe);
  const keepAwake = useSettings((s) => s.keepAwake);
  const set = useSettings((s) => s.set);

  return (
    <Sheet ref={ref as React.Ref<SheetHandle>} snapPoints={['50%']}>
      <View style={styles.content}>
        <Text variant="headline">{t('workout.menu.settings')}</Text>
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.settingsSheet.restDefault')}
          </Text>
          <Stepper value={restDefaultS} onChange={(v) => set({ restDefaultS: v })} step={15} min={30} max={300} format={(n) => formatChrono(n)} />
        </View>
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.settingsSheet.showRpe')}
          </Text>
          <Toggle value={showRpe} onValueChange={(v) => set({ showRpe: v })} />
        </View>
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.settingsSheet.keepAwake')}
          </Text>
          <Toggle value={keepAwake} onValueChange={(v) => set({ keepAwake: v })} />
        </View>
        <Button title={t('workout.settingsSheet.allSettings')} variant="ghost" size="sm" onPress={() => router.push('/settings/workout' as never)} />
      </View>
    </Sheet>
  );
});

WorkoutSettingsSheet.displayName = 'WorkoutSettingsSheet';

const styles = StyleSheet.create({
  content: { gap: 16, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
