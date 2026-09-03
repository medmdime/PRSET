// Export rows for Réglages › Données (spec 09 › Données, ticket T-072 §4):
// workouts CSV, measurements CSV, full JSON backup, and media cache clear.
// T-110 owns the settings screen and will mount these there; until then they
// are mounted temporarily at the bottom of the Profil tab.

import React from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { db } from '@/db/client';
import { exportBackupJson, exportMeasurementsCsv, exportWorkoutsCsv } from '@/export';
import { clearMediaCache } from '@/lib/media-cache';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';

export function DataRows() {
  const { t } = useTranslation();

  const run = async (fn: () => Promise<void>): Promise<void> => {
    try {
      await fn();
    } catch {
      showToast({ message: t('common.error') });
    }
  };

  const onClearCache = async (): Promise<void> => {
    const ok = await confirm({
      title: t('settings.clearCache'),
      body: t('settings.pages.data.clearCacheConfirm'),
      confirmLabel: t('common.confirm'),
    });
    if (!ok) return;
    await run(async () => {
      const { Image } = await import('expo-image');
      await clearMediaCache(Image);
      showToast({ message: t('settings.cacheCleared') });
    });
  };

  return (
    <Section title={t('settings.data')}>
      <Row
        label={t('settings.exportWorkouts')}
        caption={t('settings.exportCaption')}
        chevron
        onPress={() => void run(() => exportWorkoutsCsv(db))}
      />
      <Row
        label={t('settings.exportMeasurements')}
        caption={t('settings.exportCaption')}
        chevron
        onPress={() => void run(() => exportMeasurementsCsv(db))}
      />
      <Row label={t('settings.exportBackup')} chevron onPress={() => void run(() => exportBackupJson(db))} />
      <Row
        label={t('settings.clearCache')}
        caption={t('settings.pages.data.clearCacheHint')}
        onPress={() => void onClearCache()}
      />
    </Section>
  );
}
