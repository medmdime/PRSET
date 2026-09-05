import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { IconChevronRight } from '@/components/ui/icons';
import { Text } from '@/components/ui/Text';
import type { ImportSource } from '@/domain/enums';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';

/** Import question 0.10 entry (spec 01 §0.10). No dock: every option is a
 * card, "Non" goes straight to backup. The CSV flow itself is T-071. */
export default function ImportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const set = useSettings((s) => s.set);

  useEffect(() => {
    set({ onboardingStep: 'import' });
  }, [set]);

  const goBackup = () => {
    set({ onboardingStep: 'backup' });
    router.push('/onboarding/backup');
  };

  const onSource = (source: ImportSource | 'file') => {
    router.push({ pathname: '/import', params: { source, from: 'onboarding' } });
  };

  const sources: { key: ImportSource | 'file'; label: string }[] = [
    { key: 'hevy', label: t('onboarding.import.hevy') },
    { key: 'strong', label: t('onboarding.import.strong') },
    { key: 'file', label: t('import.sources.file') },
  ];

  return (
    <View style={[styles.fill, { backgroundColor: 'transparent', paddingTop: insets.top }]}>
      <View style={styles.appbar}>
        <IconButton icon={<Text variant="h">‹</Text>} label={t('common.back')} onPress={() => router.back()} />
        <View />
        <View style={styles.backSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text variant="h" accessibilityRole="header">
          {t('onboarding.import.title')}
        </Text>
        <Text variant="caption" tone="t3">
          {t('onboarding.import.subtitle')}
        </Text>
        <View style={styles.options}>
          {sources.map((opt) => (
            <Pressable
              key={opt.key}
              accessibilityRole="button"
              accessibilityLabel={opt.label}
              onPress={() => onSource(opt.key)}
            >
              <Card padded={false} style={styles.sourceRow}>
                <Text variant="headline">{opt.label}</Text>
                <IconChevronRight size={20} color={c.t3} />
              </Card>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel={t('onboarding.import.none')} onPress={goBackup}>
            <Card padded={false} style={styles.noneRow}>
              <Text variant="caption">{t('onboarding.import.none')}</Text>
              <IconChevronRight size={20} color={c.t3} />
            </Card>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  appbar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenMargin,
  },
  backSpacer: { width: 44 },
  content: { paddingHorizontal: screenMargin, gap: space.md, paddingTop: space.sm },
  options: { gap: space.md },
  sourceRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  noneRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
});
