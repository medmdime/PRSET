// Google Drive account card (spec 08 §S1 disconnected/connected states,
// tickets T-080, T-082). T-110 mounts it at the top of Réglages; until then
// it lives temporarily at the bottom of the Profil tab.

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { db } from '@/db/client';
import { listWorkouts } from '@/db/repo/workouts';
import { progressPhotos, workoutPhotos } from '@/db/schema';
import { useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { deleteDriveBackup, sync, type SyncErrorCode } from '@/sync/engine';
import { isGoogleConfigured } from '@/sync/google';
import { syncPhotos } from '@/sync/photos';
import { useGoogleAccount } from '@/sync/use-google-account';
import { space } from '@/theme/tokens';

function errorLabel(t: (k: string) => string, code: string): string {
  const known: SyncErrorCode[] = ['auth', 'network', 'conflict', 'format', 'unknown'];
  const safe: SyncErrorCode = (known as string[]).includes(code) ? (code as SyncErrorCode) : 'unknown';
  switch (safe) {
    case 'auth':
      return t('sync.error.auth');
    case 'network':
      return t('sync.error.network');
    case 'conflict':
      return t('sync.error.conflict');
    case 'format':
      return t('sync.error.format');
    case 'unknown':
      return t('sync.error.unknown');
  }
}

export function GoogleAccountCard() {
  const { t } = useTranslation();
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
  const pendingPhotos = useMemo(
    () => [...(workoutPhotoRows ?? []), ...(progressPhotoRows ?? [])].filter((r) => r.driveFileId == null).length,
    [workoutPhotoRows, progressPhotoRows],
  );

  if (!connected || !email) {
    return (
      <Card>
        <View style={styles.body}>
          <Text variant="hSm">{t('settings.backup')}</Text>
          <View style={styles.state}>
            <Text variant="bodySm" tone="t2">
              {t('google.explain')}
            </Text>
            <Button
              title={t('google.connect')}
              variant="primary"
              size="lg"
              onPress={connect}
              disabled={!configured || connecting}
            />
            {!configured ? (
              <Text variant="caption" tone="t3">
                {t('google.notConfigured')}
              </Text>
            ) : null}
          </View>
        </View>
      </Card>
    );
  }

  const ago =
    lastSyncAt != null
      ? formatDistanceToNow(new Date(lastSyncAt), { addSuffix: true, locale: locale === 'en' ? enUS : fr })
      : t('sync.never');

  const onNow = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      await sync('manual');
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
      const outcome = await sync('restore');
      if (outcome === 'ok') showToast({ message: t('sync.restored', { count: listWorkouts(db).length }) });
    } finally {
      setBusy(false);
    }
  };

  const onSendPhotos = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      // Explicit user action: upload pending JPEGs even on cellular (T-083).
      await syncPhotos('manual', { force: true });
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (): Promise<void> => {
    if (busy) return;
    const ok = await confirm({
      title: t('sync.deleteBackup'),
      body: t('sync.deleteConfirm'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (ok !== true) return;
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

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.accountRow}>
          <Text variant="body">{email}</Text>
          <Text variant="caption" tone="success">
            {t('settings.pages.backup.stateOn')}
          </Text>
        </View>
        <Text variant="caption" tone="t3">
          {t('sync.lastAt', { when: ago })}
        </Text>
        {lastSyncError ? (
          <View style={styles.errorRow}>
            <Text variant="caption" tone="fail">
              {t('settings.pages.backup.lastError', { reason: errorLabel(t, lastSyncError) })}
            </Text>
            <Button title={t('common.retry')} variant="ghost" size="sm" onPress={() => void onNow()} disabled={busy} />
          </View>
        ) : null}
        <Toggle label={t('sync.auto')} value={syncEnabled} onValueChange={(v) => set({ syncEnabled: v })} />
        <Toggle label={t('sync.photosCellular')} value={photoSyncCellular} onValueChange={(v) => set({ photoSyncCellular: v })} />
        <View style={styles.errorRow}>
          <Text variant="bodySm" tone="t2">
            {t('sync.photosPending', { count: pendingPhotos })}
          </Text>
          <Button title={t('sync.photosSendNow')} variant="ghost" size="sm" onPress={() => void onSendPhotos()} disabled={busy || pendingPhotos === 0} />
        </View>
        <Button title={t('sync.now')} variant="secondary" size="md" onPress={() => void onNow()} disabled={busy || connecting} />
        <Button title={t('sync.restore')} variant="ghost" size="md" onPress={() => void onRestore()} disabled={busy} />
        <View style={styles.disconnectRow}>
          <Button title={t('google.disconnect')} variant="ghost" onPress={() => void onDisconnect()} disabled={connecting || busy} />
        </View>
        <Button title={t('sync.deleteBackup')} variant="destructive" size="md" onPress={() => void onDelete()} disabled={busy} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  state: { gap: space.md },
  accountRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.sm },
  errorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  disconnectRow: { alignItems: 'flex-end' },
});
