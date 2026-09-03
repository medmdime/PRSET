import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/store/toast';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Import question 0.10 entry (spec 01 §0.10). The CSV flow itself is T-071. */
export default function ImportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const set = useSettings((s) => s.set);

  useEffect(() => {
    set({ onboardingStep: 'import' });
  }, [set]);

  const goBackup = () => {
    set({ onboardingStep: 'backup' });
    router.push('/onboarding/backup');
  };

  const onSource = () => {
    // TODO(T-071): route to /import/csv?source=hevy|strong once the CSV import exists.
    showToast({ message: t('common.soon') });
    goBackup();
  };

  const options: { key: string; label: string }[] = [
    { key: 'hevy', label: t('onboarding.import.hevy') },
    { key: 'strong', label: t('onboarding.import.strong') },
  ];

  return (
    <OnboardingShell
      primaryTitle={t('onboarding.import.none')}
      onPrimary={goBackup}
      showBack
    >
      <Text variant="h" accessibilityRole="header">
        {t('onboarding.import.title')}
      </Text>
      <Text variant="caption" tone="t3">
        {t('onboarding.import.subtitle')}
      </Text>
      <View style={styles.options}>
        {options.map((opt) => (
          <Pressable
            key={opt.key}
            accessibilityRole="button"
            accessibilityLabel={opt.label}
            onPress={onSource}
            style={[styles.card, { backgroundColor: c.s1, borderColor: c.line }]}
          >
            <Text variant="headline">{opt.label}</Text>
            <Text variant="headline" tone="t3">
              ›
            </Text>
          </Pressable>
        ))}
      </View>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  options: { gap: space.md },
  card: {
    minHeight: 64,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
