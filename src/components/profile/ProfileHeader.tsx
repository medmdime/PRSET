import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { and, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { totals } from '@/db/repo/stats';
import { workouts, type Workout } from '@/db/schema';
import { computeStreak } from '@/domain/streak';
import { formatDurationHuman, formatWeight } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

import { StreakBadge } from '@/components/home/StreakBadge';
import { Avatar } from './Avatar';

/** Profile header: avatar, name, streak chip, bio, link, counters card, actions (G-034). */
export function ProfileHeader() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const username = useSettings((s) => s.username);
  const displayName = useSettings((s) => s.displayName);
  const bio = useSettings((s) => s.bio);
  const link = useSettings((s) => s.link);
  const avatarUri = useSettings((s) => s.avatarUri);
  const weeklyGoal = useSettings((s) => s.weeklyGoal);
  const weekStart = useSettings((s) => s.weekStart);
  const weightUnit = useSettings((s) => s.weightUnit);

  const { data: rows } = useLiveQuery(
    db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))),
  );
  const list = useMemo(() => ((rows as unknown as Workout[] | undefined) ?? []), [rows]);
  const [now] = useState(() => Date.now());
  const summary = useMemo(() => {
    try {
      return totals(db);
    } catch {
      return { workouts: list.length, volumeKg: 0, durationS: 0 };
    }
  }, [list]);
  const streak = useMemo(
    () => computeStreak(list.map((w) => w.startedAt), weeklyGoal, now, weekStart),
    [list, weeklyGoal, now, weekStart],
  );

  const name = displayName.trim() || username.trim();
  const volumeLabel = formatWeight(summary.volumeKg, weightUnit, { tonnes: true, locale });
  const avgLabel = formatDurationHuman(summary.workouts > 0 ? summary.durationS / summary.workouts : 0, locale);
  const onShare = () => {
    void Share.share({ message: t('profile.shareText', { name, workouts: summary.workouts, volume: volumeLabel }) });
  };
  const openLink = () => {
    const raw = link.trim();
    if (!raw) return;
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    void WebBrowser.openBrowserAsync(url);
  };

  return (
    <View style={styles.root}>
      <View style={styles.identity}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('profile.edit.changePhoto')}
          onPress={() => router.push('/profile/edit' as never)}
        >
          <Avatar uri={avatarUri} name={name || '?'} size={64} />
        </Pressable>
        <View style={styles.names}>
          <View style={styles.nameRow}>
            <Text variant="h" style={styles.name}>
              {name || t('profile.addUsername')}
            </Text>
            {streak > 0 ? <StreakBadge /> : null}
          </View>
          {username ? (
            <Text variant="caption" tone="t3">
              {`@${username}`}
            </Text>
          ) : null}
          {bio ? (
            <Text variant="body" tone="t2" numberOfLines={2}>
              {bio.slice(0, 150)}
            </Text>
          ) : null}
          {link ? (
            <Pressable accessibilityRole="link" accessibilityLabel={link} onPress={openLink}>
              <Text variant="caption" tone="t2">
                {`🔗 ${link}`}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <Card>
        <View style={styles.counters}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('profile.workouts_other', { count: summary.workouts })}
            onPress={() => router.push('/profile/history' as never)}
            style={styles.column}
          >
            <Text variant="numLg" tabular>
              {String(summary.workouts)}
            </Text>
            <Text variant="micro" tone="t3" align="center">
              {t('profile.counters.workouts')}
            </Text>
          </Pressable>
          <View style={styles.column} accessibilityLabel={`${volumeLabel} ${t('profile.counters.volume')}`}>
            <Text variant="numLg" tabular>
              {volumeLabel}
            </Text>
            <Text variant="micro" tone="t3" align="center">
              {t('profile.counters.volume')}
            </Text>
          </View>
          <View style={styles.column} accessibilityLabel={`${avgLabel} ${t('profile.counters.avgDuration')}`}>
            <Text variant="numLg" tabular>
              {avgLabel}
            </Text>
            <Text variant="micro" tone="t3" align="center">
              {t('profile.counters.avgDuration')}
            </Text>
          </View>
        </View>
      </Card>
      <View style={styles.actions}>
        <Button title={t('profile.edit.title')} variant="secondary" size="sm" onPress={() => router.push('/profile/edit')} />
        <Button title={t('profile.share')} variant="secondary" size="sm" onPress={onShare} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.md },
  identity: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  names: { flex: 1, gap: space.xxs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flex: 1 },
  counters: { flexDirection: 'row', gap: space.sm },
  column: { flex: 1, alignItems: 'center', gap: space.xxs },
  actions: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
});
