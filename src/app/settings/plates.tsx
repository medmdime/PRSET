import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Stepper } from '@/components/ui/Stepper';
import { Text } from '@/components/ui/Text';
import { formatNumber, kgToLb } from '@/domain/calc';
import { DEFAULT_INVENTORY, smallestIncrementKg } from '@/domain/plates';
import { useSettings } from '@/store/settings';
import { PLATES, radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

/** S3b · Inventaire de plaques (screen spec 08). Plate discs use the quarantined `PLATES` colours. */
export default function PlatesScreen() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const inventory = useSettings((s) => s.plateInventory);
  const weightUnit = useSettings((s) => s.weightUnit);
  const set = useSettings((s) => s.set);

  const plateLabel = (kg: number) =>
    weightUnit === 'lb' ? t('units.lbValue', { value: formatNumber(kgToLb(kg), 'fr', 2) }) : t('units.kgValue', { value: formatNumber(kg, 'fr', 2) });
  const smallest = smallestIncrementKg(inventory);
  const smallestLabel = weightUnit === 'lb' ? t('units.lbValue', { value: formatNumber(kgToLb(smallest), 'fr', 2) }) : t('units.kgValue', { value: formatNumber(smallest, 'fr', 2) });

  return (
    <Screen title={t('settings.pages.workout.inventory')} accessory={<SettingsBack />}>
      <Text variant="caption" tone="t3">
        {t('settings.pages.workout.inventoryHint')}
      </Text>
      <Section>
        {inventory.map((item) => {
          const hex = PLATES.find((p) => p.kg === item.kg)?.hex ?? c.t3;
          return (
            <Row
              key={item.kg}
              label={plateLabel(item.kg)}
              leading={<View style={[styles.dot, { backgroundColor: hex, borderColor: c.line }]} />}
              right={
                <Stepper
                  value={item.pairs}
                  onChange={(n) => set({ plateInventory: inventory.map((p) => (p.kg === item.kg ? { ...p, pairs: n } : p)) })}
                  step={1}
                  min={0}
                  max={10}
                  format={(n) => t('settings.pages.workout.inventoryPairs', { count: n })}
                />
              }
            />
          );
        })}
      </Section>
      <Text variant="caption" tone="t3">
        {t('settings.pages.workout.smallestIncrement', { value: smallestLabel })}
      </Text>
      <Button title={t('settings.pages.workout.inventoryReset')} variant="ghost" size="sm" onPress={() => set({ plateInventory: DEFAULT_INVENTORY })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  dot: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
});
