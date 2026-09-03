import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { Stepper } from '@/components/ui/Stepper';
import { formatChrono, formatWeight } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

export const WorkoutSettingsSheet = React.forwardRef<SheetHandle, object>((_props, ref) => {
  const { t } = useTranslation();
  const locale = useLocale();
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const restAutoStart = useSettings((s) => s.restAutoStart);
  const supersetRestAfterLastOnly = useSettings((s) => s.supersetRestAfterLastOnly);
  const keepAwake = useSettings((s) => s.keepAwake);
  const barKg = useSettings((s) => s.barKg);
  const weightUnit = useSettings((s) => s.weightUnit);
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
            {t('workout.settingsSheet.restAutoStart')}
          </Text>
          <Toggle value={restAutoStart} onValueChange={(v) => set({ restAutoStart: v })} />
        </View>
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.settingsSheet.supersetRest')}
          </Text>
          <Toggle value={supersetRestAfterLastOnly} onValueChange={(v) => set({ supersetRestAfterLastOnly: v })} />
        </View>
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.settingsSheet.keepAwake')}
          </Text>
          <Toggle value={keepAwake} onValueChange={(v) => set({ keepAwake: v })} />
        </View>
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.block.barWeight')}
          </Text>
          <Stepper value={barKg} onChange={(v) => set({ barKg: v })} step={2.5} min={5} max={30} format={(n) => formatWeight(n, weightUnit, { locale })} />
        </View>
      </View>
    </Sheet>
  );
});

WorkoutSettingsSheet.displayName = 'WorkoutSettingsSheet';

const styles = StyleSheet.create({
  content: { gap: space.lg, padding: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
