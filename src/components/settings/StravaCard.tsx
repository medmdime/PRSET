// S7 · Intégrations — Strava card (spec 08 §S7, ticket T-100).
//
// Disconnected: explanation + the official orange "Connect with Strava"
// button (unmodified asset) + "Powered by Strava" logo. Connected: athlete
// name, auto-publish toggle, logo, ghost "Déconnecter" with ConfirmDialog.
// Revoked (or previously connected): `strava.reconnect` + connect button.
// T-101 mounts the failed-publications list in `queueSlot` below the card.

import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { Image } from 'expo-image';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import ConnectButton from '@/assets/strava/btn_strava_connectwith_orange.png';
import PoweredBlack from '@/assets/strava/api_logo_pwrdBy_strava_horiz_black.png';
import PoweredLight from '@/assets/strava/api_logo_pwrdBy_strava_horiz_light.png';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { db } from '@/db/client';
import { isStravaConfigured, loadStravaClientSecret, stravaClientId } from '@/integrations/strava/config';
import { importStravaActivities } from '@/integrations/strava/import';
import { connectStrava, disconnectStrava, StravaAuthError } from '@/integrations/strava/oauth';
import { hasReadScope, loadTokens } from '@/integrations/strava/tokens';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export interface StravaCardProps {
  /** T-101 mounts the failed-publications list here (spec 08 §S7). */
  queueSlot?: React.ReactNode;
}

export function StravaCard({ queueSlot }: StravaCardProps) {
  const { t } = useTranslation();
  const { c, scheme } = useTheme();
  const locale = useLocale();
  const stravaConnected = useSettings((s) => s.stravaConnected);
  const athleteName = useSettings((s) => s.stravaAthleteName);
  const connectedAt = useSettings((s) => s.stravaConnectedAt);
  const autoPublish = useSettings((s) => s.stravaAutoPublish);
  const importEnabled = useSettings((s) => s.stravaImportEnabled);
  const lastImportAt = useSettings((s) => s.stravaLastImportAt);
  const set = useSettings((s) => s.set);

  const [secret, setSecret] = useState<string | null>(null);
  const [secretLoaded, setSecretLoaded] = useState(false);
  const [hasTokens, setHasTokens] = useState(false);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    let live = true;
    loadStravaClientSecret()
      .then((s) => {
        if (live) {
          setSecret(s);
          setSecretLoaded(true);
        }
      })
      .catch(() => {
        if (live) setSecretLoaded(true);
      });
    return () => {
      live = false;
    };
  }, []);

  const refreshTokens = useCallback(() => {
    loadTokens()
      .then((tokens) => setHasTokens(tokens != null))
      .catch(() => setHasTokens(false));
  }, []);

  useEffect(() => {
    refreshTokens();
  }, [refreshTokens, stravaConnected]);

  const configured = secretLoaded && isStravaConfigured(stravaClientId(), secret ?? '');
  const connected = stravaConnected && hasTokens;
  // Revoked at Strava (or store wiped): the flag is off but this device was
  // connected before — or the flag is on with no tokens left.
  const showReconnect = secretLoaded && configured && !connected && (connectedAt != null || stravaConnected);

  const onConnect = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await connectStrava();
      refreshTokens();
    } catch (e) {
      if (e instanceof StravaAuthError && e.code === 'network') showToast({ message: t('strava.error.network') });
      else if (e instanceof StravaAuthError && e.code === 'not_configured') showToast({ message: t('strava.notConfigured') });
      else if (e instanceof StravaAuthError && e.code === 'revoked') showToast({ message: t('strava.error.revoked') });
      else showToast({ message: t('strava.error.strava') });
    } finally {
      setBusy(false);
    }
  };

  const onImportToggle = async (v: boolean) => {
    if (busy || importing) return;
    if (!v) {
      set({ stravaImportEnabled: false });
      return;
    }
    // Turning on: the grant must include `activity:read`. Re-authorize with
    // both scopes when it is missing; a cancel leaves the toggle off.
    try {
      const tokens = await loadTokens();
      if (!hasReadScope(tokens)) {
        setBusy(true);
        try {
          const out = await connectStrava({ scopes: ['activity:write', 'activity:read'] });
          refreshTokens();
          if (out === 'cancelled') {
            showToast({ message: t('strava.needsReadScope') });
            return;
          }
        } finally {
          setBusy(false);
        }
      }
      set({ stravaImportEnabled: true });
    } catch (e) {
      if (e instanceof StravaAuthError && e.code === 'network') showToast({ message: t('strava.error.network') });
      else showToast({ message: t('strava.error.strava') });
    }
  };

  const onImportNow = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const out = await importStravaActivities(db, { force: true });
      showToast({ message: t('strava.imported', { count: out.imported }) });
    } catch {
      showToast({ message: t('strava.error.strava') });
    } finally {
      setImporting(false);
    }
  };

  const onDisconnect = async () => {
    if (busy) return;
    const ok = await confirm({
      title: t('strava.disconnect'),
      body: t('strava.disconnectConfirm'),
      confirmLabel: t('common.disconnect'),
    });
    if (!ok) return;
    setBusy(true);
    try {
      await disconnectStrava();
      refreshTokens();
    } catch {
      showToast({ message: t('strava.error.strava') });
    } finally {
      setBusy(false);
    }
  };

  const connectButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('strava.connect')}
      accessibilityState={{ disabled: busy || !secretLoaded }}
      disabled={busy || !secretLoaded}
      onPressIn={() => haptics.light()}
      onPress={onConnect}
      style={[styles.connectPress, { opacity: busy || !secretLoaded ? 0.5 : 1 }]}
    >
      {/* Official asset, rendered unmodified: no tint, no radius change. */}
      <Image source={ConnectButton} style={styles.connectImage} contentFit="contain" />
    </Pressable>
  );

  const poweredBy = (
    <Image
      source={scheme === 'dark' ? PoweredLight : PoweredBlack}
      style={styles.poweredImage}
      contentFit="contain"
      accessibilityLabel={t('strava.poweredBy')}
    />
  );

  return (
    <View style={styles.wrap}>
      <Card>
        <View style={styles.body}>
          <Text variant="hSm">Strava</Text>
          {!configured ? (
            <Text variant="caption" tone="t3">
              {t('strava.notConfigured')}
            </Text>
          ) : connected ? (
            <View style={styles.connected}>
              <Text variant="bodySm" tone="t3">
                {t('strava.connectedAs', { name: athleteName ?? '' })} ✓
              </Text>
              <Toggle
                label={t('strava.autoPublish')}
                description={t('strava.privateNever')}
                value={autoPublish}
                onValueChange={(v) => set({ stravaAutoPublish: v })}
              />
              <Toggle
                label={t('strava.importToggle')}
                value={importEnabled}
                onValueChange={(v) => void onImportToggle(v)}
                disabled={busy}
              />
              {lastImportAt != null ? (
                <Text variant="caption" tone="t3">
                  {t('strava.lastImport', {
                    date: format(new Date(lastImportAt), 'd MMM yyyy', { locale: locale === 'en' ? enUS : fr }),
                  })}
                </Text>
              ) : null}
              <Button
                title={t('strava.importNow')}
                variant="secondary"
                size="sm"
                disabled={importing || !importEnabled}
                onPress={() => void onImportNow()}
              />
              {poweredBy}
              <View style={[styles.separator, { borderTopColor: c.line }]} />
              <View style={styles.disconnectRow}>
                <Button title={t('strava.disconnect')} variant="ghost" size="sm" onPress={onDisconnect} disabled={busy} />
              </View>
            </View>
          ) : (
            <View style={styles.disconnected}>
              {showReconnect ? (
                <Text variant="bodySm" tone="fail">
                  ⚠ {t('strava.reconnect')}
                </Text>
              ) : (
                <Text variant="bodySm" tone="t2">
                  {t('strava.explain')}
                </Text>
              )}
              {connectButton}
              {poweredBy}
            </View>
          )}
        </View>
      </Card>
      {queueSlot}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  body: { gap: space.md },
  disconnected: { gap: space.md, alignItems: 'flex-start' },
  connected: { gap: space.md },
  connectPress: { minHeight: 48, justifyContent: 'center' },
  // Official 1x size (237×48, @2x picked automatically): never restyled.
  connectImage: { width: 237, height: 48 },
  // Official horizontal logo ratio (365×37).
  poweredImage: { height: 20, aspectRatio: 365 / 37 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth },
  disconnectRow: { alignItems: 'flex-end' },
});
