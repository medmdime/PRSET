import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { useSettings, type Goal } from '@/store/settings';
import { space } from '@/theme/tokens';

const OPTIONS: { key: Goal; label: string }[] = [
  { key: 'muscle', label: 'onboarding.q.goals.muscle' },
  { key: 'strength', label: 'onboarding.q.goals.strength' },
  { key: 'fat_loss', label: 'onboarding.q.goals.fatLoss' },
  { key: 'fitness', label: 'onboarding.q.goals.fitness' },
];

/** Questionnaire step 3 · goals, multi-select chips (skippable). */
export function GoalsStep() {
  const { t } = useTranslation();
  const goals = useSettings((s) => s.goals);
  const set = useSettings((s) => s.set);

  return (
    <View style={styles.wrap}>
      <Text variant="h" accessibilityRole="header">
        {t('onboarding.q.goals.title')}
      </Text>
      <View style={styles.chips}>
        {OPTIONS.map((opt) => {
          const selected = goals.includes(opt.key);
          return (
            <Chip
              key={opt.key}
              label={t(opt.label)}
              selected={selected}
              onPress={() =>
                set({ goals: selected ? goals.filter((g) => g !== opt.key) : [...goals, opt.key] })
              }
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
