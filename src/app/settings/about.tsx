import { useRouter } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import * as WebBrowser from 'expo-web-browser';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import { Wordmark } from '@/components/brand/Wordmark';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { REPO_URL, STORE_URL_ANDROID, STORE_URL_IOS } from '@/lib/links';
import { showToast } from '@/store/toast';

import { VersionFooter } from '@/components/settings/VersionFooter';

const ISSUES_URL = `${REPO_URL}/issues`;
const TERMS_URL = `${REPO_URL}/blob/main/docs/legal/terms.md`;
const PRIVACY_URL = `${REPO_URL}/blob/main/docs/legal/privacy.md`;

/** S9 · À propos & aide (screen spec 08). Support screen itself is T-091. */
export default function AboutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const open = (url: string) => {
    void WebBrowser.openBrowserAsync(url).catch(() => showToast({ message: t('common.error') }));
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
      const url = Platform.OS === 'ios' ? STORE_URL_IOS : STORE_URL_ANDROID;
      try {
        await WebBrowser.openBrowserAsync(url);
      } catch {
        showToast({ message: t('common.error') });
      }
    })();
  };
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };

  return (
    <Screen title={t('settings.about')} back={goBack}>
      <View style={styles.brand}>
        <Wordmark size={32} />
      </View>
      <Text variant="caption" tone="t3" align="center">
        {t('app.tagline')}
      </Text>
      <VersionFooter />
      <Section>
        <Row
          label={t('settings.support')}
          leading={<Text variant="body">💛</Text>}
          chevron
          onPress={() => router.push('/settings/support')}
        />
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
      {__DEV__ ? (
        <Section title={t('settings.pages.about.devTools')}>
          <Row label={t('settings.pages.about.devKit')} chevron onPress={() => router.push('/dev/kit')} />
          <Row label={t('settings.pages.about.devMedia')} chevron onPress={() => router.push('/dev/media')} />
          <Row label={t('settings.pages.about.devSeed')} chevron onPress={() => router.push('/dev/seed')} />
          <Row label={t('settings.pages.about.devSilhouette')} chevron onPress={() => router.push('/dev/silhouette')} />
        </Section>
      ) : null}
      <Text variant="caption" tone="t3" align="center">
        {t('settings.pages.about.footer')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center' },
});
