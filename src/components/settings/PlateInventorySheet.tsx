import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { Text } from '@/components/ui/Text';
import { PLATES, radius, space } from '@/theme/tokens';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';

export const PlateInventorySheet = React.forwardRef<SheetHandle, object>((_props, ref) => {
  const { t } = useTranslation();
  const { c } = useTheme();
  const inventory = useSettings((s) => s.plateInventory);
  const set = useSettings((s) => s.set);

  return (
    <Sheet ref={ref as React.Ref<SheetHandle>} snapPoints={['60%']}>
      <View style={styles.container}>
        <Text variant="headline">{t('plates.inventoryTitle')}</Text>
        {inventory.map((item) => {
          const hex = PLATES.find((p) => p.kg === item.kg)?.hex ?? c.t3;
          return (
            <View key={item.kg} style={[styles.row, { borderBottomColor: c.line }]}>
              <View style={[styles.dot, { backgroundColor: hex, borderColor: c.line }]} />
              <Text variant="bodySm" style={{ flex: 1 }}>
                {item.kg} kg
              </Text>
              <Stepper
                value={item.pairs}
                onChange={(n) => {
                  const next = inventory.map((p) => (p.kg === item.kg ? { ...p, pairs: n } : p));
                  set({ plateInventory: next });
                }}
                step={1}
                min={0}
                max={10}
                format={(n) => t('plates.pairs', { count: n })}
              />
            </View>
          );
        })}
        <Text variant="caption" tone="t3">
          {t('plates.kgOnly')}
        </Text>
      </View>
    </Sheet>
  );
});

PlateInventorySheet.displayName = 'PlateInventorySheet';

const styles = StyleSheet.create({
  container: { gap: space.md, padding: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  dot: { width: 16, height: 16, borderRadius: radius.pill, borderWidth: 1 },
});
