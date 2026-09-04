import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Linking } from 'react-native';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SegmentedRow } from '@/components/settings/SegmentedRow';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { effectiveA11y } from '@/domain/a11y';
import { useSettings, type ThemeSetting } from '@/store/settings';

function useA11yFlag(get: () => Promise<boolean>): boolean {
  const [value, setValue] = useState(false);
  useEffect(() => {
    let live = true;
    get()
      .then((v) => {
        if (live) setValue(v);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [get]);
  return value;
}

const getReduceMotion = () => AccessibilityInfo.isReduceMotionEnabled();
const getReduceTransparency = () => AccessibilityInfo.isReduceTransparencyEnabled();
const getHighContrast = () => AccessibilityInfo.isHighTextContrastEnabled?.() ?? Promise.resolve(false);

/** S4 · Apparence (screen spec 08). A11y rows mirror the OS settings (read-only). */
export default function AppearanceScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  const reduceTransparency = useSettings((s) => s.a11yReduceTransparency);
  const highContrast = useSettings((s) => s.a11yHighContrast);
  const reduceMotion = useA11yFlag(getReduceMotion);
  const systemTransparency = useA11yFlag(getReduceTransparency);
  const systemContrast = useA11yFlag(getHighContrast);
  const on = t('common.on');
  const off = t('common.off');
  // Effective state = system OR manual opt-in: an active manual switch must
  // never leave its system row reading « Système : Désactivé » alone.
  const effTransparency = effectiveA11y(systemTransparency, reduceTransparency);
  const effContrast = effectiveA11y(systemContrast, highContrast);

  return (
    <Screen title={t('settings.appearance')} back={goBack}>
      <Section>
        <SegmentedRow
          label={t('settings.pages.appearance.theme')}
          caption={t('settings.pages.appearance.themeHint')}
          options={[
            { key: 'dark', label: t('theme.dark') },
            { key: 'light', label: t('theme.light') },
            { key: 'system', label: t('theme.system') },
          ]}
          value={theme}
          onChange={(k) => set({ theme: k as ThemeSetting })}
        />
      </Section>
      <Section title={t('settings.pages.appearance.accessibility')}>
        <Row label={t('settings.pages.appearance.reduceMotion')} value={t('settings.pages.appearance.system', { state: reduceMotion ? on : off })} />
        <Row
          label={t('settings.pages.appearance.reduceTransparency')}
          value={t('settings.pages.appearance.system', { state: systemTransparency ? on : off })}
          caption={t('settings.pages.appearance.effective', { state: effTransparency ? on : off })}
        />
        <Row
          label={t('settings.pages.appearance.increaseContrast')}
          value={t('settings.pages.appearance.system', { state: systemContrast ? on : off })}
          caption={t('settings.pages.appearance.effective', { state: effContrast ? on : off })}
        />
        {/* T-111 manual opt-ins for users whose OS has no such switch (effective = system || setting). */}
        <Toggle
          label={t('settings.reduceTransparency')}
          description={t('settings.a11yCaption')}
          value={reduceTransparency}
          onValueChange={(v) => set({ a11yReduceTransparency: v })}
        />
        <Toggle label={t('settings.highContrast')} description={t('settings.a11yCaption')} value={highContrast} onValueChange={(v) => set({ a11yHighContrast: v })} />
      </Section>
      <Text variant="caption" tone="t3">
        {t('settings.pages.appearance.followsPhone')}
      </Text>
      <Button title={t('settings.pages.appearance.openSystem')} variant="ghost" size="sm" onPress={() => void Linking.openSettings()} />
    </Screen>
  );
}
