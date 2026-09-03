import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import type { DistanceUnit, LengthUnit, WeightUnit } from '@/domain/calc';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

/** Questionnaire step 1 · units (required — no skip). Writes to settings immediately. */
export function UnitsStep() {
  const { t } = useTranslation();
  const weightUnit = useSettings((s) => s.weightUnit);
  const distanceUnit = useSettings((s) => s.distanceUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);
  const set = useSettings((s) => s.set);

  return (
    <View style={styles.wrap}>
      <Text variant="h" accessibilityRole="header">
        {t('onboarding.q.units.title')}
      </Text>
      <Text variant="caption" tone="t3">
        {t('onboarding.q.units.subtitle')}
      </Text>
      <Text variant="micro" tone="t3">
        {t('onboarding.q.units.weight')}
      </Text>
      <SegmentedControl
        options={[
          { key: 'kg', label: t('units.kg') },
          { key: 'lb', label: t('units.lb') },
        ]}
        value={weightUnit}
        onChange={(key) => set({ weightUnit: key as WeightUnit })}
      />
      <Text variant="micro" tone="t3">
        {t('onboarding.q.units.distance')}
      </Text>
      <SegmentedControl
        options={[
          { key: 'km', label: t('units.km') },
          { key: 'mi', label: t('units.mi') },
        ]}
        value={distanceUnit}
        onChange={(key) => set({ distanceUnit: key as DistanceUnit })}
      />
      <Text variant="micro" tone="t3">
        {t('onboarding.q.units.length')}
      </Text>
      <SegmentedControl
        options={[
          { key: 'cm', label: t('units.cm') },
          { key: 'in', label: t('units.in') },
        ]}
        value={lengthUnit}
        onChange={(key) => set({ lengthUnit: key as LengthUnit })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
});
