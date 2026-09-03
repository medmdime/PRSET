import { useRouter } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import * as WebBrowser from 'expo-web-browser';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Wordmark } from '@/components/brand/Wordmark';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { VersionFooter } from '@/components/settings/VersionFooter';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/store/toast';

const ISSUES_URL = 'https://github.com/medmdime/PRSET/issues';
const REPO_URL = 'https://github.com/medmdime/PRSET';
const TERMS_URL = 'https://prset.app/terms';
const PRIVACY_URL = 'https://prset.app/privacy';

/** S9 · À propos & aide (screen spec 08). Support screen itself is T-091. */
export default function AboutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const soon = () => showToast({ message: t('common.soon') });
  const open = (url: string) => {
    void WebBrowser.openBrowserAsync(url).catch(() => undefined);
  };
  const onRate = () => {
    void (async () => {
      try {
        if (await StoreReview.isAvailableAsync()) {
          await StoreReview.requestReview();
          return;
        }
      } catch {
        // Fall through to the store page.
      }
      try {
        const url = StoreReview.storeUrl();
        if (url) open(url);
        else soon();
      } catch {
        soon();
      }
    })();
  };

  return (
    <Screen title={t('settings.about')} accessory={<SettingsBack />}>
      <View style={styles.brand}>
        <Wordmark size={28} />
      </View>
      <Text variant="caption" tone="t3" align="center">
        {t('app.tagline')}
      </Text>
      <VersionFooter />
      <Section>
        <Row label={t('settings.support')} chevron onPress={() => router.push('/settings/support')} />
        <Row label={t('settings.pages.about.suggest')} chevron onPress={() => open(ISSUES_URL)} />
        <Row label={t('settings.pages.about.reportBug')} chevron onPress={() => open(ISSUES_URL)} />
        <Row label={t('settings.pages.about.rate')} chevron onPress={onRate} />
      </Section>
      <Section>
        <Row label={t('settings.pages.faq.title')} chevron onPress={() => router.push('/settings/faq')} />
        <Row label={t('settings.pages.about.source')} chevron onPress={() => open(REPO_URL)} />
        <Row label={t('settings.pages.about.licenses')} chevron onPress={() => router.push('/settings/licenses')} />
        <Row label={t('settings.pages.about.terms')} chevron onPress={() => open(TERMS_URL)} />
        <Row label={t('settings.pages.about.privacy')} chevron onPress={() => open(PRIVACY_URL)} />
      </Section>
      <Text variant="caption" tone="t3" align="center">
        {t('settings.pages.about.footer')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center' },
});
