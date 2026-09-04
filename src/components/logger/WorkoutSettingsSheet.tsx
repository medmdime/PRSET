import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { IconButton } from '@/components/ui/IconButton';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { nextValue } from '@/components/ui/stepper-math';
import { formatChrono } from '@/domain/calc';
import { haptics } from '@/lib/haptics';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

export const WorkoutSettingsSheet = React.forwardRef<SheetHandle, object>((_props, ref) => {
  const { t } = useTranslation();
  const router = useRouter();
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const restAutoStart = useSettings((s) => s.restAutoStart);
  const showRpe = useSettings((s) => s.showRpe);
  const supersetRestAfterLastOnly = useSettings((s) => s.supersetRestAfterLastOnly);
  const keepAwake = useSettings((s) => s.keepAwake);
  const set = useSettings((s) => s.set);

  // Spec §3.2d keeps an adjustable rest-default row here; it is built from
  // the shared clamp helper so this sheet stays free of the bar control.
  const stepRestDefault = (delta: number) => {
    const next = nextValue(restDefaultS, delta, 30, 300);
    if (next !== restDefaultS) {
      set({ restDefaultS: next });
      haptics.selection();
    }
  };

  const openAllSettings = () => {
    const handle = ref as unknown as { current?: SheetHandle | null };
    handle?.current?.dismiss();
    setTimeout(() => router.push('/settings/workout' as never), 250);
  };

  return (
    <Sheet ref={ref as React.Ref<SheetHandle>} snapPoints={['50%']}>
      <View style={styles.content}>
        <Text variant="headline">{t('workout.menu.settings')}</Text>
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.settingsSheet.restDefault')}
          </Text>
          <View style={styles.restRow} accessibilityRole="adjustable" accessibilityLabel={formatChrono(restDefaultS)}>
            <IconButton icon="minus" label={t('common.decrease')} size={44} variant="veil" onPress={() => stepRestDefault(-15)} />
            <Text variant="num" style={styles.restValue}>
              {formatChrono(restDefaultS)}
            </Text>
            <IconButton icon="plus" label={t('common.increase')} size={44} variant="veil" onPress={() => stepRestDefault(15)} />
          </View>
        </View>
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.settingsSheet.restAutoStart')}
          </Text>
          <Toggle value={restAutoStart} onValueChange={(v) => set({ restAutoStart: v })} />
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
        <View style={styles.row}>
          <Text variant="bodySm" style={{ flex: 1 }}>
            {t('workout.settingsSheet.supersetRest')}
          </Text>
          <Toggle value={supersetRestAfterLastOnly} onValueChange={(v) => set({ supersetRestAfterLastOnly: v })} />
        </View>
        <Pressable accessibilityRole="link" onPress={openAllSettings}>
          <Text variant="caption" tone="t3">
            {t('workout.settingsSheet.allSettings')}
          </Text>
        </Pressable>
      </View>
    </Sheet>
  );
});

WorkoutSettingsSheet.displayName = 'WorkoutSettingsSheet';

const styles = StyleSheet.create({
  content: { gap: space.lg, padding: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  restRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  restValue: { minWidth: 48, textAlign: 'center' },
});
