// Google Drive account card (spec 08 §S1 disconnected/connected states,
// ticket G-048). Mounted in Réglages › Sauvegarde (`src/app/settings/backup.tsx`).

import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { formatBackupSize } from '@/components/backup/restore-machine';
import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GoogleMark } from '@/components/ui/GoogleMark';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { listWorkouts } from '@/db/repo/workouts';
import { progressPhotos, workoutPhotos, workouts } from '@/db/schema';
import { deviceId } from '@/lib/device';
import { useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { settingsSnapshot, useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { deleteDriveBackup, sync, syncErrorKey, type SyncErrorCode } from '@/sync/engine';
import { serializeBackup } from '@/sync/format';
import { isGoogleConfigured } from '@/sync/google';
import { useGoogleAccount } from '@/sync/use-google-account';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const KNOWN_CODES: SyncErrorCode[] = ['auth', 'network', 'conflict', 'format', 'quota', 'unknown'];

function errorKeyOf(code: string | null): SyncErrorCode {
  return code != null && (KNOWN_CODES as string[]).includes(code) ? (code as SyncErrorCode) : 'unknown';
}

export function GoogleAccountCard() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const locale = useLocale();
  const { email, connected, connecting, connect, disconnect } = useGoogleAccount();
  const lastSyncAt = useSettings((s) => s.lastSyncAt);
  const lastSyncError = useSettings((s) => s.lastSyncError);
  const syncEnabled = useSettings((s) => s.syncEnabled);
  const photoSyncCellular = useSettings((s) => s.photoSyncCellular);
  const set = useSettings((s) => s.set);
  const [busy, setBusy] = useState(false);
  const configured = isGoogleConfigured();
  const { data: workoutPhotoRows } = useLiveQuery(db.select().from(workoutPhotos).where(isNull(workoutPhotos.deletedAt)));
  const { data: progressPhotoRows } = useLiveQuery(db.select().from(progressPhotos).where(isNull(progressPhotos.deletedAt)));
  const { data: workoutRows } = useLiveQuery(db.select().from(workouts).where(isNull(workouts.deletedAt)));

  if (!connected || !email) {
    const onConnect = async (): Promise<void> => {
      // Spec 08 §S1: on success run `sync()` → connected state.
      const ok = await connect();
      if (ok) void sync('manual');
    };
    return (
      <View style={styles.stack}>
        <Card>
          <View style={styles.body}>
            <Text variant="hSm">{t('settings.pages.backup.introTitle')}</Text>
            <Text variant="bodySm" tone="t2">
              {t('settings.pages.backup.introBody')}
            </Text>
            <Button
              title={t('settings.pages.backup.connect')}
              variant="primary"
              size="lg"
              leading={<GoogleMark />}
              loading={connecting}
              onPress={() => void onConnect()}
              disabled={!configured || connecting}
            />
            {!configured ? (
              <Text variant="caption" tone="t3">
                {t('google.notConfigured')}
              </Text>
            ) : null}
            <Text variant="caption" tone="t3">
              {t('settings.pages.backup.nothingElse')}
            </Text>
          </View>
        </Card>
        <Button
          title={t('onboarding.haveAccount')}
          variant="ghost"
          size="md"
          onPress={() => router.push('/settings/backup/restore')}
        />
      </View>
    );
  }

  const ago =
    lastSyncAt != null
      ? formatDistanceToNow(new Date(lastSyncAt), { addSuffix: true, locale: locale === 'en' ? enUS : fr })
      : t('settings.pages.backup.never');

  const workoutCount = workoutRows?.length ?? listWorkouts(db).length;
  const photoCount = (workoutPhotoRows?.length ?? 0) + (progressPhotoRows?.length ?? 0);
  const backupBytes = new TextEncoder().encode(
    JSON.stringify(serializeBackup(db, { appVersion: '0.1.0', deviceId: deviceId(), settings: settingsSnapshot() })),
  ).length;
  const sizeLabel = formatBackupSize(backupBytes, locale);

  const onNow = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      const outcome = await sync('manual');
      if (outcome === 'ok') {
        showToast({ message: t('settings.pages.backup.done') });
      } else if (outcome === 'skipped-offline' || useSettings.getState().lastSyncError === 'network') {
        showToast({ message: t('common.offlineBanner') });
      }
    } finally {
      setBusy(false);
    }
  };

  const onRestore = async (): Promise<void> => {
    if (busy) return;
    const ok = await confirm({ title: t('sync.restore'), body: t('sync.restoreConfirm'), confirmLabel: t('common.confirm') });
    if (ok !== true) return;
    setBusy(true);
    try {
      // The engine merges remote into local: nothing is overwritten (spec 08 §S1).
      const outcome = await sync('restore');
      if (outcome === 'ok') showToast({ message: t('sync.restored', { count: listWorkouts(db).length }) });
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (): Promise<void> => {
    if (busy) return;
    const first = await confirm({
      title: t('settings.pages.backup.deleteDrive'),
      body: t('settings.pages.backup.deleteDriveBody'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (first !== true) return;
    const second = await confirm({
      title: t('settings.pages.backup.deleteDrive'),
      body: t('settings.pages.backup.deleteDriveConfirm2'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (second !== true) return;
    await deleteDriveBackup();
    showToast({ message: t('settings.pages.backup.deleted') });
  };

  const onDisconnect = async (): Promise<void> => {
    const ok = await confirm({
      title: t('settings.pages.backup.disconnectTitle'),
      body: t('settings.pages.backup.disconnectBody'),
      confirmLabel: t('common.disconnect'),
    });
    if (ok !== true) return;
    await disconnect();
  };

  const switchColors = { true: c.success, false: c.t4 };

  return (
    <View style={styles.stack}>
      <Card>
        <View style={styles.body}>
          <View style={styles.accountRow}>
            <Text variant="body">{email}</Text>
            <Text variant="caption" tone="success">
              {t('settings.pages.backup.stateOn')}
            </Text>
          </View>
          <Text variant="caption" tone="t3">
            {t('settings.pages.backup.last', { ago })}
          </Text>
          <Text variant="caption" tone="t3" tabular>
            {t('settings.pages.backup.totals', { workouts: workoutCount, size: sizeLabel, photos: photoCount })}
          </Text>
          {lastSyncError ? (
            <View style={styles.errorRow}>
              <Text variant="caption" tone="fail">
                {t('settings.pages.backup.lastError', { reason: t(syncErrorKey(errorKeyOf(lastSyncError))) })}
              </Text>
              <Button title={t('common.retry')} variant="ghost" size="sm" onPress={() => void onNow()} disabled={busy} />
            </View>
          ) : null}
        </View>
      </Card>
      <Section>
        <Row
          label={t('settings.pages.backup.auto')}
          accessibilityLabel={t('settings.pages.backup.auto')}
          right={
            <Switch
              accessibilityLabel={t('settings.pages.backup.auto')}
              value={syncEnabled}
              onValueChange={(v) => set({ syncEnabled: v })}
              trackColor={switchColors}
              thumbColor="white"
              ios_backgroundColor={c.t4}
            />
          }
        />
        <Row
          label={t('settings.pages.backup.photosWifi')}
          accessibilityLabel={t('settings.pages.backup.photosWifi')}
          right={
            <Switch
              accessibilityLabel={t('settings.pages.backup.photosWifi')}
              value={!photoSyncCellular}
              onValueChange={(v) => set({ photoSyncCellular: !v })}
              trackColor={switchColors}
              thumbColor="white"
              ios_backgroundColor={c.t4}
            />
          }
        />
        <Row
          label={t('settings.pages.backup.now')}
          onPress={() => void onNow()}
          right={busy ? <ActivityIndicator color={c.t3} /> : undefined}
          chevron={!busy}
        />
        <Row label={t('settings.pages.backup.restore')} onPress={() => void onRestore()} chevron />
      </Section>
      <Section>
        <Row label={t('settings.pages.backup.disconnect')} onPress={() => void onDisconnect()} />
        <Row label={t('settings.pages.backup.deleteDrive')} tone="fail" onPress={() => void onDelete()} />
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.md },
  body: { gap: space.md },
  accountRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.sm },
  errorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
});
