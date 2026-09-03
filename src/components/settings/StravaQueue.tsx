// S7 · Intégrations — failed/pending publications list (spec 08 §S7, T-101
// step 6). Mounted in the StravaCard `queueSlot`: title, date and a
// `Button size="sm"` "Réessayer" per failed row; pending rows show the
// waiting label. Failures are never notified (spec 16.4).

import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { inArray } from 'drizzle-orm';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { workouts } from '@/db/schema';
import { retryPublish } from '@/integrations/strava/queue';
import { useLocale } from '@/lib/locale';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** A row is likely quota-held (429) when its next slot is over 12 h away. */
const RATE_LIMITED_THRESHOLD_MS = 12 * 3600 * 1000;

export function StravaQueue() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { c } = useTheme();
  const [retrying, setRetrying] = useState<string | null>(null);
  // Snapshot for the quota-held caption (same `useState(() => Date.now())`
  // pattern as StreakBadge/SupportCard — lint-clean, stable per mount).
  const [nowMs] = useState(() => Date.now());
  const { data } = useLiveQuery(
    db.select().from(workouts).where(inArray(workouts.stravaState, ['failed', 'pending'])),
  );
  const rows = (data ?? [])
    .filter((w) => w.deletedAt == null)
    .sort((a, b) => b.startedAt - a.startedAt);
  if (rows.length === 0) return null;

  const onRetry = async (id: string) => {
    if (retrying != null) return;
    setRetrying(id);
    try {
      // Attempts reset to 0 and the row is processed at once (T-101 step 6).
      await retryPublish(db, id);
    } finally {
      setRetrying(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text variant="micro" tone="t3">
        {t('strava.failedTitle')}
      </Text>
      <Card>
        {rows.map((w, i) => {
          const failed = w.stravaState === 'failed';
          const rateLimited =
            w.stravaNextAttemptAt != null && w.stravaNextAttemptAt - nowMs > RATE_LIMITED_THRESHOLD_MS;
          return (
            <View key={w.id} style={[styles.row, i > 0 && { borderTopColor: c.line, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <View style={styles.meta}>
                <Text variant="body">{w.title}</Text>
                <Text variant="caption" tone="t3">
                  {format(new Date(w.startedAt), 'd MMM', { locale: locale === 'en' ? enUS : fr })}
                  {' · '}
                  {failed ? t('strava.failed', { count: w.stravaAttempts }) : t('strava.pending')}
                </Text>
                {rateLimited ? (
                  <Text variant="caption" tone="t3">
                    {t('strava.rateLimited')}
                  </Text>
                ) : null}
              </View>
              {failed ? (
                <Button
                  title={t('strava.retry')}
                  variant="secondary"
                  size="sm"
                  disabled={retrying != null}
                  onPress={() => onRetry(w.id)}
                />
              ) : null}
            </View>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  meta: { flex: 1, gap: space.xs },
});
