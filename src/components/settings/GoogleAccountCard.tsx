// Google Drive account card (spec 08 §S1 disconnected/connected states,
// ticket T-080). T-110 mounts it at the top of Réglages; until then it lives
// temporarily at the bottom of the Profil tab.

import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { isGoogleConfigured } from '@/sync/google';
import { useGoogleAccount } from '@/sync/use-google-account';
import { space } from '@/theme/tokens';

export function GoogleAccountCard() {
  const { t } = useTranslation();
  const { email, connected, connecting, connect, disconnect } = useGoogleAccount();
  const configured = isGoogleConfigured();

  return (
    <Card>
      <View style={styles.body}>
        <Text variant="hSm">{t('settings.backup')}</Text>
        {connected && email ? (
          <View style={styles.state}>
            <Text variant="body">{email}</Text>
            <Text variant="caption" tone="t3">
              {t('settings.lastBackup', { ago: '—' })}
            </Text>
            <View style={styles.disconnectRow}>
              <Button title={t('google.disconnect')} variant="ghost" onPress={disconnect} disabled={connecting} />
            </View>
          </View>
        ) : (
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
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  state: { gap: space.md },
  disconnectRow: { alignItems: 'flex-end' },
});
