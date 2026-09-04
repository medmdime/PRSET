// Export + storage rows for Réglages › Données (spec 08 S8, G-049 §1 §3 §4):
// an export section (workouts CSV, measurements CSV, full JSON backup) and a
// storage section (media cache size + clear). Exports toast `exporting`
// before running; clearing asks `clearCacheConfirm` then toasts `cacheCleared`.

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { db } from '@/db/client';
import { exportBackupJson, exportMeasurementsCsv, exportWorkoutsCsv } from '@/export';
import { formatCacheSize, getMediaCacheSize } from '@/lib/cache-size';
import { clearMediaCache } from '@/lib/media-cache';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';

export function DataRows() {
  const { t } = useTranslation();
  const [cacheSize, setCacheSize] = useState<string | undefined>(undefined);

  useEffect(() => {
    let live = true;
    void getMediaCacheSize()
      .then((bytes) => {
        if (live) setCacheSize(formatCacheSize(bytes));
      })
      .catch(() => {
        if (live) setCacheSize(undefined);
      });
    return () => {
      live = false;
    };
  }, []);

  const run = async (fn: () => Promise<void>): Promise<void> => {
    showToast({ message: t('settings.pages.data.exporting') });
    try {
      await fn();
    } catch {
      showToast({ message: t('common.error') });
    }
  };

  const onClearCache = async (): Promise<void> => {
    const ok = await confirm({
      title: t('settings.pages.data.clearCache'),
      body: t('settings.pages.data.clearCacheConfirm'),
      confirmLabel: t('common.confirm'),
    });
    if (!ok) return;
    try {
      const { Image } = await import('expo-image');
      await clearMediaCache(Image);
      setCacheSize(formatCacheSize(0));
      showToast({ message: t('settings.pages.data.cacheCleared') });
    } catch {
      showToast({ message: t('common.error') });
    }
  };

  return (
    <>
      <Section title={t('settings.pages.data.exportSection')}>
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
        <Row
          label={t('settings.pages.data.exportJson')}
          caption={t('settings.pages.data.exportHint')}
          chevron
          onPress={() => void run(() => exportBackupJson(db))}
        />
      </Section>
      <Section title={t('settings.pages.data.storageSection')}>
        <Row
          label={t('settings.pages.data.clearCache')}
          caption={t('settings.pages.data.clearCacheHint')}
          value={cacheSize}
          onPress={() => void onClearCache()}
        />
      </Section>
    </>
  );
}
