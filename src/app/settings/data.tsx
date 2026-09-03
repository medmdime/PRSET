import React from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';

/** S8 · Données: import/export rows (T-071/T-072 own the flows) + working cache clear. */
export default function DataScreen() {
  const { t } = useTranslation();
  const soon = () => showToast({ message: t('common.soon') });

  const onClearCache = async () => {
    const ok = await confirm({ title: t('settings.pages.data.clearCache'), body: t('settings.pages.data.clearCacheConfirm'), confirmLabel: t('common.confirm') });
    if (!ok) return;
    try {
      const mod = (await import('expo-image')) as unknown as { Image?: { clearDiskCache?: () => Promise<boolean> } };
      await mod.Image?.clearDiskCache?.();
    } catch {
      // Native module unavailable — nothing to clear.
    }
    showToast({ message: t('settings.pages.data.cacheCleared') });
  };

  return (
    <Screen title={t('settings.data')} accessory={<SettingsBack />}>
      <Section title={t('settings.pages.data.importSection')}>
        <Row label={t('settings.pages.data.importHevy')} chevron onPress={soon} />
        <Row label={t('settings.pages.data.importStrong')} chevron onPress={soon} />
      </Section>
      <Section title={t('settings.pages.data.exportSection')}>
        <Row label={t('settings.pages.data.exportCsv')} chevron onPress={soon} />
        <Row label={t('settings.pages.data.exportJson')} chevron onPress={soon} />
      </Section>
      <Text variant="caption" tone="t3">
        {t('settings.pages.data.exportHint')}
      </Text>
      <Section title={t('settings.pages.data.storageSection')}>
        <Row label={t('settings.pages.data.clearCache')} caption={t('settings.pages.data.clearCacheHint')} onPress={() => void onClearCache()} />
      </Section>
    </Screen>
  );
}
