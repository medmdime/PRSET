import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { and, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { workouts } from '@/db/schema';
import { shouldShowSupportCard } from '@/domain/support';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

/** U1c · Accueil card (T-091). Mounted after the 3rd workout card; self-hiding per `shouldShowSupportCard`. */
export function SupportCard() {
  const { t } = useTranslation();
  const router = useRouter();
  const supporterSince = useSettings((s) => s.supporterSince);
  const dismissedAt = useSettings((s) => s.supportCardDismissedAt);
  const [now] = useState(() => Date.now());
  const { data } = useLiveQuery(
    db.select({ id: workouts.id }).from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))),
  );
  const workoutCount = data?.length ?? 0;
  if (!shouldShowSupportCard({ workouts: workoutCount, supporterSince, dismissedAt, now })) return null;
  return (
    <Card style={styles.card}>
      <Text variant="headline">💛 {t('support.cardTitle')}</Text>
      <Text variant="bodySm" tone="t2">
        {t('support.cardBody')}
      </Text>
      <View style={styles.row}>
        <Button title={t('support.cardCta')} size="sm" onPress={() => router.push('/settings/support')} />
        <Button
          title={t('support.cardDismiss')}
          variant="ghost"
          size="sm"
          onPress={() => useSettings.getState().set({ supportCardDismissedAt: Date.now() })}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
});
