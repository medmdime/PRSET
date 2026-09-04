import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

/** FAQ: 8 static Q/A (screen spec 08 S9). */
export default function FaqScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };
  const items = [
    { q: t('settings.pages.faq.q1'), a: t('settings.pages.faq.a1') },
    { q: t('settings.pages.faq.q2'), a: t('settings.pages.faq.a2') },
    { q: t('settings.pages.faq.q3'), a: t('settings.pages.faq.a3') },
    { q: t('settings.pages.faq.q4'), a: t('settings.pages.faq.a4') },
    { q: t('settings.pages.faq.q5'), a: t('settings.pages.faq.a5') },
    { q: t('settings.pages.faq.q6'), a: t('settings.pages.faq.a6') },
    { q: t('settings.pages.faq.q7'), a: t('settings.pages.faq.a7') },
    { q: t('settings.pages.faq.q8'), a: t('settings.pages.faq.a8') },
  ];

  return (
    <Screen title={t('settings.pages.faq.title')} back={goBack}>
      {items.map((item) => (
        <View key={item.q} style={styles.item}>
          <Text variant="headline">{item.q}</Text>
          <Text variant="bodySm" tone="t2">
            {item.a}
          </Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { gap: space.xs, marginBottom: space.md },
});
