import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { Section } from '@/components/settings/Section';
import { SegmentedRow } from '@/components/settings/SegmentedRow';
import { Screen } from '@/components/ui/Screen';
import type { Visibility } from '@/domain/enums';
import { useSettings } from '@/store/settings';

/** S6 · Partage (screen spec 08). No social feed: visibility drives share + Strava. */
export default function SharingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };
  const defaultVisibility = useSettings((s) => s.defaultVisibility);
  const set = useSettings((s) => s.set);

  return (
    <Screen title={t('settings.sharing')} back={goBack}>
      <Section>
        <SegmentedRow
          label={t('settings.pages.sharing.defaultVisibility')}
          caption={t('settings.pages.sharing.hint')}
          options={[
            { key: 'public', label: t('visibility.public') },
            { key: 'followers', label: t('visibility.followers') },
            { key: 'private', label: t('visibility.private') },
          ]}
          value={defaultVisibility}
          onChange={(k) => set({ defaultVisibility: k as Visibility })}
        />
      </Section>
    </Screen>
  );
}
