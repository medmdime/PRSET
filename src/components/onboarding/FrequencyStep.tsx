import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { FrequencyPreview } from '@/components/onboarding/FrequencyPreview';
import { Stepper } from '@/components/ui/Stepper';
import { Text } from '@/components/ui/Text';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

/** Questionnaire step 4 · weekly goal 1–7 (required, default 3) + chart preview. */
export function FrequencyStep() {
  const { t } = useTranslation();
  const weeklyGoal = useSettings((s) => s.weeklyGoal);
  const set = useSettings((s) => s.set);

  return (
    <View style={styles.wrap}>
      <Text variant="h" accessibilityRole="header">
        {t('onboarding.q.frequency.title')}
      </Text>
      <View style={styles.stepperRow}>
        <Stepper
          value={weeklyGoal}
          onChange={(n) => set({ weeklyGoal: n })}
          step={1}
          min={1}
          max={7}
          format={(n) => t('onboarding.q.frequency.a11y', { count: n })}
        />
      </View>
      <Text variant="numXl" tabular align="center">
        {weeklyGoal}
      </Text>
      <Text variant="caption" tone="t3" align="center">
        {t('onboarding.q.frequency.unit_other')}
      </Text>
      <FrequencyPreview goal={weeklyGoal} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  stepperRow: { alignItems: 'center' },
});
