import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { VersionFooter } from '@/components/settings/VersionFooter';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useSettings } from '@/store/settings';

/** S0 · Réglages (screen spec 08). Every row opens its sub-screen or holds the control. */
export default function SettingsIndex() {
  const { t } = useTranslation();
  const router = useRouter();
  const weightUnit = useSettings((s) => s.weightUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);
  const theme = useSettings((s) => s.theme);
  const defaultVisibility = useSettings((s) => s.defaultVisibility);
  const notifWorkoutReminders = useSettings((s) => s.notifWorkoutReminders);
  const notifWeighIn = useSettings((s) => s.notifWeighIn);
  const stravaConnected = useSettings((s) => s.stravaConnected);
  const googleAccountEmail = useSettings((s) => s.googleAccountEmail);
  const lastSyncError = useSettings((s) => s.lastSyncError);
  const backupValue = !googleAccountEmail
    ? t('settings.pages.backup.stateOff')
    : lastSyncError
      ? t('settings.pages.backup.stateError')
      : t('settings.pages.backup.stateOn');
  const weightLabel = weightUnit === 'kg' ? t('units.kg') : t('units.lb');
  const lengthLabel = lengthUnit === 'cm' ? t('units.cm') : t('units.in');
  const themeLabel = theme === 'dark' ? t('theme.dark') : theme === 'light' ? t('theme.light') : t('theme.system');
  const visibilityLabel =
    defaultVisibility === 'public' ? t('visibility.public') : defaultVisibility === 'followers' ? t('visibility.followers') : t('visibility.private');
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/(profile)/profile');
  };

  return (
    <Screen title={t('settings.title')} back={goBack}>
      <Section>
        <Row label={t('settings.backup')} value={backupValue} chevron onPress={() => router.push('/settings/backup')} />
      </Section>
      <Section title={t('settings.sections.preferences')}>
        <Row label={t('settings.units')} value={`${weightLabel} · ${lengthLabel}`} chevron onPress={() => router.push('/settings/units')} />
        <Row label={t('settings.workout')} chevron onPress={() => router.push('/settings/workout')} />
        <Row label={t('settings.appearance')} value={themeLabel} chevron onPress={() => router.push('/settings/appearance')} />
        <Row
          label={t('settings.notifications')}
          value={t(notifWorkoutReminders || notifWeighIn ? 'common.on' : 'common.off')}
          chevron
          onPress={() => router.push('/settings/notifications')}
        />
        <Row label={t('settings.sharing')} value={visibilityLabel} chevron onPress={() => router.push('/settings/sharing')} />
      </Section>
      <Section title={t('settings.sections.connections')}>
        <Row
          label={t('settings.integrations')}
          value={stravaConnected ? t('settings.pages.integrations.stravaShort') : '—'}
          chevron
          onPress={() => router.push('/settings/integrations')}
        />
        <Row label={t('settings.data')} chevron onPress={() => router.push('/settings/data')} />
      </Section>
      <Section title={t('settings.sections.prset')}>
        <Row label={t('settings.support')} leading={<Text variant="body">💛</Text>} chevron onPress={() => router.push('/settings/support')} />
        <Row label={t('settings.about')} chevron onPress={() => router.push('/settings/about')} />
      </Section>
      <Section>
        <Row label={t('settings.danger')} tone="fail" chevron onPress={() => router.push('/settings/danger')} />
      </Section>
      <VersionFooter />
    </Screen>
  );
}
