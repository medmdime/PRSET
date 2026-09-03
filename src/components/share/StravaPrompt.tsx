// "Publier aussi sur Strava ?" one-time prompt (spec 16.9, ticket T-023).
// Placeholder only: OAuth and publishing land in T-100/T-101.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

export function StravaPrompt({ onConnect, onLater }: { onConnect: () => void; onLater: () => void }) {
  const { t } = useTranslation();
  return (
    <Card>
      <View style={styles.body}>
        <Text variant="headline">{t('strava.publishToo')}</Text>
        <Text variant="caption" tone="t3">
          {t('strava.publishBody')}
        </Text>
        <View style={styles.row}>
          <Button title={t('strava.connect')} variant="secondary" size="md" onPress={onConnect} />
          <Button title={t('common.later')} variant="ghost" size="md" onPress={onLater} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
});
