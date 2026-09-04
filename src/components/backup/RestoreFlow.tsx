// Shared Drive restore flow (spec 09 §R1, spec 01 §0.7 restore mode).
// Rendered twice: onboarding "J'ai déjà une sauvegarde" and Réglages ›
// Sauvegarde › Restaurer. States: idle → signingIn → searching →
// found | notFound → restoring → done | error (see `./restore-machine`).
// Restore always merges through the sync engine (`sync('restore')`).

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { GoogleMark } from '@/components/ui/GoogleMark';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { listWorkouts } from '@/db/repo/workouts';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { downloadBackup, findBackupFile } from '@/sync/drive';
import { sync } from '@/sync/engine';
import { parseBackup } from '@/sync/format';
import { getAccessToken, isGoogleConfigured, signIn, signOut } from '@/sync/google';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import {
  formatBackupDate,
  formatBackupSize,
  nextRestorePhase,
  type RestorePhase,
} from './restore-machine';

export type RestoreOutcome = 'restored' | 'enabled';

export interface RestoreFlowProps {
  onDone: (outcome: RestoreOutcome) => void;
  onKeepLocal: () => void;
  /** Step-1 header override (onboarding uses its own copy; default is the shared one). */
  title?: string;
  body?: string;
  connectLabel?: string;
}

interface FoundInfo {
  workouts: number;
  photos: number;
  date: string;
  size: string;
}

type FailedStep = 'signin' | 'search' | 'restore';

/** Online check through the STACK network API (expo-network, lazy so bun tests never parse it). */
async function checkOnline(): Promise<boolean> {
  try {
    const net = await import('expo-network');
    const state = await net.getNetworkStateAsync();
    return (state.isConnected ?? state.isInternetReachable) ?? true;
  } catch {
    return true;
  }
}

function liveCount(rows: Record<string, unknown>[]): number {
  return rows.filter((r) => (r as { deletedAt?: unknown }).deletedAt == null).length;
}

export function RestoreFlow({ onDone, onKeepLocal, title, body, connectLabel }: RestoreFlowProps) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const locale = useLocale();
  const set = useSettings((s) => s.set);
  const configured = isGoogleConfigured();
  const [phase, setPhase] = useState<RestorePhase>('idle');
  const [offline, setOffline] = useState(false);
  const [failedStep, setFailedStep] = useState<FailedStep>('signin');
  const [found, setFound] = useState<FoundInfo | null>(null);
  const [localCount, setLocalCount] = useState(0);
  const [doneCount, setDoneCount] = useState(0);
  const busy = useRef(false);
  const mounted = useRef(true);
  const sheetRef = useRef<SheetHandle>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (phase === 'restoring') sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [phase]);

  const safe = (fn: () => void): void => {
    if (mounted.current) fn();
  };

  const fail = (step: FailedStep, event: 'signInFailed' | 'searchFailed' | 'restoreFailed'): void => {
    safe(() => {
      setFailedStep(step);
      setPhase((p) => nextRestorePhase(p, event));
    });
  };

  const run = async (): Promise<void> => {
    if (busy.current) return;
    busy.current = true;
    try {
      safe(() => {
        setOffline(false);
        setPhase((p) => nextRestorePhase(p, 'start'));
      });
      if (!(await checkOnline())) {
        safe(() => setOffline(true));
        return;
      }
      let account: { email: string } | null;
      try {
        account = await signIn();
      } catch {
        fail('signin', 'signInFailed');
        return;
      }
      if (account === null) {
        safe(() => setPhase((p) => nextRestorePhase(p, 'cancelled')));
        return;
      }
      safe(() => setPhase((p) => nextRestorePhase(p, 'signedIn')));
      let token: string;
      try {
        token = await getAccessToken();
      } catch {
        fail('signin', 'signInFailed');
        return;
      }
      let ref: Awaited<ReturnType<typeof findBackupFile>>;
      try {
        ref = await findBackupFile(token);
      } catch {
        fail('search', 'searchFailed');
        return;
      }
      if (!ref) {
        safe(() => setPhase((p) => nextRestorePhase(p, 'backupMissing')));
        return;
      }
      try {
        const { json } = await downloadBackup(token, ref.id);
        const backup = parseBackup(json);
        const bytes = new TextEncoder().encode(json).length;
        const info: FoundInfo = {
          workouts: liveCount(backup.tables.workouts),
          photos: liveCount(backup.tables.workout_photos) + liveCount(backup.tables.progress_photos),
          date: formatBackupDate(Date.parse(ref.modifiedTime), locale),
          size: formatBackupSize(bytes, locale),
        };
        safe(() => {
          setFound(info);
          setLocalCount(listWorkouts(db).length);
          setPhase((p) => nextRestorePhase(p, 'backupFound'));
        });
      } catch {
        fail('search', 'searchFailed');
      }
    } finally {
      busy.current = false;
    }
  };

  const doRestore = async (): Promise<void> => {
    if (busy.current) return;
    busy.current = true;
    try {
      safe(() => setPhase((p) => nextRestorePhase(p, 'restore')));
      const outcome = await sync('restore');
      if (outcome === 'ok') {
        const count = listWorkouts(db).length;
        safe(() => {
          setDoneCount(count);
          setPhase((p) => nextRestorePhase(p, 'restored'));
        });
      } else {
        fail('restore', 'restoreFailed');
      }
    } catch {
      fail('restore', 'restoreFailed');
    } finally {
      busy.current = false;
    }
  };

  const enableBackup = (): void => {
    set({ syncEnabled: true });
    void sync('manual');
    onDone('enabled');
  };

  const switchAccount = async (): Promise<void> => {
    if (busy.current) return;
    await signOut();
    void run();
  };

  const retry = (): void => {
    if (failedStep === 'restore') void doRestore();
    else void run();
  };

  if (offline) {
    return (
      <EmptyState
        title={t('common.offline')}
        body={t('errors.offline')}
        cta={{ title: t('common.retry'), onPress: () => void run() }}
      />
    );
  }

  if (phase === 'notFound') {
    return (
      <EmptyState
        title={t('backup.notFoundTitle')}
        body={t('backup.notFoundBody')}
        cta={{ title: t('backup.enable'), onPress: enableBackup }}
        secondaryCta={{ title: t('backup.otherAccount'), onPress: () => void switchAccount() }}
      />
    );
  }

  if (phase === 'done') {
    return (
      <View style={styles.step}>
        <Text variant="h" align="center">
          {t('backup.doneTitle')}
        </Text>
        <Text variant="caption" tone="t3" align="center">
          {t('backup.doneDetail', { count: doneCount })}
        </Text>
        <Button title={t('common.continue')} size="lg" onPress={() => onDone('restored')} />
      </View>
    );
  }

  if (phase === 'error') {
    return (
      <View style={styles.step}>
        <Text variant="hSm" align="center">
          {failedStep === 'signin' ? t('errors.googleSignIn') : t('onboarding.restore.error')}
        </Text>
        <Button title={t('common.retry')} size="md" onPress={retry} />
      </View>
    );
  }

  if (phase === 'signingIn' || phase === 'searching') {
    return (
      <View style={styles.step}>
        <ActivityIndicator color={c.t1} />
        <Text variant="bodySm" tone="t2" align="center">
          {t('backup.searching')}
        </Text>
      </View>
    );
  }

  if ((phase === 'found' || phase === 'restoring') && found) {
    const restoring = phase === 'restoring';
    return (
      <View style={styles.step}>
        <Card>
          <View style={styles.cardBody}>
            <Text variant="hSm">{t('backup.found')}</Text>
            <Text variant="bodySm" tone="t2">
              {t('backup.foundDetail', { workouts: found.workouts, photos: found.photos, date: found.date })}
            </Text>
            <Text variant="caption" tone="t4">
              {found.size}
            </Text>
            {localCount > 0 ? (
              <Text variant="caption" tone="t3">
                {t('backup.mergeNote', { count: localCount })}
              </Text>
            ) : null}
          </View>
        </Card>
        <Button
          title={t('backup.restoreCta')}
          size="lg"
          loading={restoring}
          disabled={restoring}
          onPress={() => void doRestore()}
        />
        <Button title={t('backup.keepLocal')} variant="ghost" size="md" disabled={restoring} onPress={onKeepLocal} />
        <Sheet ref={sheetRef} snapPoints={['25%']}>
          <View style={styles.sheetRow}>
            <ActivityIndicator color={c.t1} />
            <Text variant="bodySm" tone="t2">
              {t('backup.restoring', {
                done: 0,
                total: found.workouts,
                pDone: 0,
                pTotal: found.photos,
              })}
            </Text>
          </View>
        </Sheet>
      </View>
    );
  }

  const label = connectLabel ?? t('settings.pages.backup.connect');
  return (
    <View style={styles.step}>
      <Text variant="h" accessibilityRole="header">
        {title ?? t('backup.restoreTitle')}
      </Text>
      <Text variant="bodySm" tone="t2">
        {body ?? t('backup.restoreBody')}
      </Text>
      <Button
        title={label}
        variant="primary"
        size="lg"
        leading={<GoogleMark />}
        textColor={c.ink}
        accessibilityLabel={label}
        disabled={!configured}
        onPress={() => void run()}
        style={{ backgroundColor: c.primary }}
      />
      {!configured ? (
        <Text variant="caption" tone="t3" align="center">
          {t('google.notConfigured')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: space.md },
  cardBody: { gap: space.sm },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
});
