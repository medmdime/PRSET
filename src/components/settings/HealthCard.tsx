// S7 · Intégrations — Health card (spec 09 › Intégrations, ticket T-113).
//
// Disconnected: explanation + kcal formula caption + "Connecter" opening an
// explanation Sheet BEFORE the system permission prompt. Connected: "Écrire
// mes séances" toggle, "Source de vérité du poids" segmented control, last
// weight sync, ghost "Déconnecter" (settings-only; revoking happens in the
// system Health app — the hint says so). Denied: denied state with a link to
// the system settings. Denying leaves the app fully functional.

import * as Linking from 'expo-linking';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { db } from '@/db/client';
import { getHealth } from '@/integrations/health';
import { pullWeightIfNeeded } from '@/integrations/health/sync';
import { useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

export function HealthCard() {
  const { t } = useTranslation();
  const locale = useLocale();
  const connected = useSettings((s) => s.healthConnected);
  const writeWorkouts = useSettings((s) => s.healthWriteWorkouts);
  const denied = useSettings((s) => s.healthPermissionDenied);
  const weightSource = useSettings((s) => s.healthWeightSource);
  const lastSync = useSettings((s) => s.healthLastWeightSyncAt);
  const set = useSettings((s) => s.set);
  const sheetRef = useRef<SheetHandle>(null);
  const [busy, setBusy] = useState(false);

  const title = Platform.OS === 'ios' ? t('health.titleIos') : t('health.titleAndroid');
  const dateLocale = locale === 'en' ? enUS : fr;

  const onConfirmConnect = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const adapter = getHealth();
      if (!(await adapter.isAvailable())) {
        set({ healthPermissionDenied: true });
        return;
      }
      const result = await adapter.requestPermissions();
      if (result === 'granted') {
        set({ healthConnected: true, healthPermissionDenied: false, healthWriteWorkouts: true });
        if (weightSource == null) set({ healthWeightSource: 'prset' });
      } else {
        set({ healthPermissionDenied: true });
      }
    } finally {
      setBusy(false);
      sheetRef.current?.dismiss();
    }
  };

  const onDisconnect = async () => {
    const ok = await confirm({
      title: t('health.disconnect'),
      body: t('health.revokeHint'),
      confirmLabel: t('health.disconnect'),
    });
    if (!ok) return;
    set({ healthConnected: false });
  };

  const onSourceChange = (key: string) => {
    const source = key === 'health' ? 'health' : 'prset';
    set({ healthWeightSource: source });
    // Switching to Santé pulls immediately; switching to PRSET pushes on the
    // next weigh-in. Fire-and-forget: Health never blocks settings.
    if (source === 'health') void pullWeightIfNeeded(db).catch(() => {});
  };

  return (
    <View style={styles.wrap}>
      <Card>
        <View style={styles.body}>
          <Text variant="hSm">{title}</Text>
          {connected ? (
            <View style={styles.connected}>
              <Toggle
                label={t('health.writeWorkouts')}
                description={t('health.kcalCaption')}
                value={writeWorkouts}
                onValueChange={(v) => set({ healthWriteWorkouts: v })}
              />
              <View style={styles.source}>
                <Text variant="body">{t('health.weightSource')}</Text>
                <SegmentedControl
                  options={[
                    { key: 'prset', label: t('health.weightSourcePrset') },
                    { key: 'health', label: t('health.weightSourceHealth') },
                  ]}
                  value={weightSource ?? 'prset'}
                  onChange={onSourceChange}
                />
                <Text variant="caption" tone="t3">
                  {t('health.weightSourceHint')}
                </Text>
              </View>
              <Text variant="caption" tone="t3">
                {lastSync != null
                  ? t('health.lastWeightSync', { date: format(new Date(lastSync), 'd MMM yyyy · HH:mm', { locale: dateLocale }) })
                  : t('health.lastWeightSyncNever')}
              </Text>
              <Text variant="caption" tone="t3">
                {t('health.revokeHint')}
              </Text>
              <View style={styles.disconnectRow}>
                <Button title={t('health.disconnect')} variant="ghost" size="sm" onPress={() => void onDisconnect()} />
              </View>
            </View>
          ) : (
            <View style={styles.disconnected}>
              <Text variant="bodySm" tone="t2">
                {t('health.explain')}
              </Text>
              <Text variant="caption" tone="t3">
                {t('health.kcalCaption')}
              </Text>
              {denied ? (
                <View style={styles.denied}>
                  <Text variant="bodySm" tone="fail">
                    {t('health.denied')}
                  </Text>
                  <Text variant="caption" tone="t3">
                    {t('health.deniedHint')}
                  </Text>
                  <Button title={t('health.openSettings')} variant="secondary" size="sm" onPress={() => void Linking.openSettings()} />
                </View>
              ) : null}
              <Button title={t('health.connect')} variant="primary" size="md" disabled={busy} onPress={() => sheetRef.current?.present()} />
            </View>
          )}
        </View>
      </Card>
      <Sheet ref={sheetRef} snapPoints={['50%']} title={title}>
        <View style={styles.sheet}>
          <Text variant="bodySm" tone="t2">
            {t('health.explain')}
          </Text>
          <Text variant="caption" tone="t3">
            {t('health.kcalCaption')}
          </Text>
          <Button title={t('health.connect')} variant="primary" size="lg" disabled={busy} onPress={() => void onConfirmConnect()} />
          <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={() => sheetRef.current?.dismiss()} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  body: { gap: space.md },
  connected: { gap: space.md },
  disconnected: { gap: space.md, alignItems: 'flex-start' },
  denied: { gap: space.sm, alignItems: 'flex-start' },
  source: { gap: space.sm },
  disconnectRow: { alignItems: 'flex-end' },
  sheet: { gap: space.md, paddingBottom: space.lg },
});
