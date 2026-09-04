import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useSettings, type Experience } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const OPTIONS: { key: Experience; label: string; hint: string }[] = [
  { key: 'beginner', label: 'onboarding.q.experience.beginner', hint: 'onboarding.q.experience.beginnerHint' },
  { key: 'intermediate', label: 'onboarding.q.experience.intermediate', hint: 'onboarding.q.experience.intermediateHint' },
  { key: 'advanced', label: 'onboarding.q.experience.advanced', hint: 'onboarding.q.experience.advancedHint' },
];

/** Questionnaire step 2 · experience, single-select option cards (skippable). */
export function ExperienceStep() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const experience = useSettings((s) => s.experience);
  const set = useSettings((s) => s.set);

  return (
    <View style={styles.wrap}>
      <Text variant="h" accessibilityRole="header">
        {t('onboarding.q.experience.title')}
      </Text>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {OPTIONS.map((opt) => {
          const selected = experience === opt.key;
          return (
            <Pressable
              key={opt.key}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={t(opt.label)}
              onPress={() => {
                haptics.selection();
                set({ experience: opt.key });
              }}
              style={[
                styles.card,
                {
                  backgroundColor: c.s1,
                  borderColor: selected ? c.edge : c.line,
                  borderWidth: selected ? 1 : StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Text variant="headline">{t(opt.label)}</Text>
              <Text variant="caption" tone="t3">
                {t(opt.hint)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  options: { gap: space.md },
  card: { minHeight: 64, borderRadius: radius.card, padding: space.lg, gap: space.xxs, justifyContent: 'center' },
});
