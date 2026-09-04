import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Sheet, SheetScrollView, type SheetHandle } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { Text } from '@/components/ui/Text';
import { formatNumber, kgToLb } from '@/domain/calc';
import { DEFAULT_INVENTORY, smallestIncrementKg } from '@/domain/plates';
import { useSettings } from '@/store/settings';
import { PLATES, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

/** S3b · Inventaire de plaques (screen spec 08). Full-height sheet opened from the workout row. Plate discs use the quarantined `PLATES` colours. */
export const PlateInventorySheet = React.forwardRef<SheetHandle, object>((_props, ref) => {
  const { t } = useTranslation();
  const { c } = useTheme();
  const inventory = useSettings((s) => s.plateInventory);
  const weightUnit = useSettings((s) => s.weightUnit);
  const set = useSettings((s) => s.set);

  const plateLabel = (kg: number) =>
    weightUnit === 'lb' ? t('units.lbValue', { value: formatNumber(kgToLb(kg), 'fr', 2) }) : t('units.kgValue', { value: formatNumber(kg, 'fr', 2) });
  const smallest = smallestIncrementKg(inventory);
  const smallestLabel =
    weightUnit === 'lb' ? t('units.lbValue', { value: formatNumber(kgToLb(smallest), 'fr', 2) }) : t('units.kgValue', { value: formatNumber(smallest, 'fr', 2) });

  return (
    <Sheet ref={ref as React.Ref<SheetHandle>} title={t('settings.pages.workout.inventory')} snapPoints={['90%']}>
      <SheetScrollView contentContainerStyle={styles.scroll}>
        <Text variant="caption" tone="t3">
          {t('settings.pages.workout.inventoryHint')}
        </Text>
        {inventory.map((item) => {
          const hex = PLATES.find((p) => p.kg === item.kg)?.hex ?? c.t3;
          return (
            <View key={item.kg} style={[styles.row, { borderBottomColor: c.line }]}>
              <View style={[styles.dot, { backgroundColor: hex, borderColor: c.line }]} />
              <Text variant="bodySm" style={styles.label}>
                {plateLabel(item.kg)}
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
                format={(n) => t('settings.pages.workout.inventoryPairs', { count: n })}
              />
            </View>
          );
        })}
        <Text variant="caption" tone="t3">
          {t('settings.pages.workout.smallestIncrement', { value: smallestLabel })}
        </Text>
        <Button title={t('settings.pages.workout.inventoryReset')} variant="ghost" size="sm" onPress={() => set({ plateInventory: DEFAULT_INVENTORY })} />
      </SheetScrollView>
    </Sheet>
  );
});

PlateInventorySheet.displayName = 'PlateInventorySheet';

const styles = StyleSheet.create({
  scroll: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  dot: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
  label: { flex: 1 },
});
