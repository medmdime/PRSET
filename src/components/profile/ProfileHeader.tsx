import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { and, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { totals } from '@/db/repo/stats';
import { workouts, type Workout } from '@/db/schema';
import { computeStreak } from '@/domain/streak';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

import { Avatar } from './Avatar';

/** Profile header: avatar, name, streak, bio, link, workouts counter, actions (T-053). */
export function ProfileHeader() {
  const { t } = useTranslation();
  const router = useRouter();
  const username = useSettings((s) => s.username);
  const displayName = useSettings((s) => s.displayName);
  const bio = useSettings((s) => s.bio);
  const link = useSettings((s) => s.link);
  const avatarUri = useSettings((s) => s.avatarUri);
  const weeklyGoal = useSettings((s) => s.weeklyGoal);
  const weekStart = useSettings((s) => s.weekStart);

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
  const onShare = () => {
    void Share.share({ message: t('profile.shareText', { name, workouts: summary.workouts, streak }) });
  };
  const openLink = () => {
    const raw = link.trim();
    if (!raw) return;
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    void Linking.openURL(url);
  };

  return (
    <View style={styles.root}>
      <View style={styles.identity}>
        <Avatar uri={avatarUri} name={name || '?'} size={96} />
        <View style={styles.names}>
          <Text variant="h">{name || t('profile.addUsername')}</Text>
          {username ? (
            <Text variant="caption" tone="t3">
              {`@${username} · ${t('profile.streakWeeks', { count: streak })}`}
            </Text>
          ) : null}
          {bio ? (
            <Text variant="body" tone="t2" numberOfLines={3}>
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('profile.workouts_other', { count: summary.workouts })}
        onPress={() => router.push('/profile/history' as never)}
      >
        <Card>
          <View style={styles.counter}>
            <Text variant="numLg" tabular>
              {String(summary.workouts)}
            </Text>
            <Text variant="micro" tone="t3">
              {t('profile.counters.workouts')}
            </Text>
          </View>
        </Card>
      </Pressable>
      <View style={styles.actions}>
        <Button title={t('profile.edit.title')} variant="secondary" size="sm" onPress={() => router.push('/profile/edit')} />
        <Button title={t('profile.share')} variant="secondary" size="sm" onPress={onShare} />
        <IconButton icon={<Text variant="headline">⚙️</Text>} label={t('profile.settings')} size={44} disabled />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.md },
  identity: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  names: { flex: 1, gap: 2 },
  counter: { alignItems: 'center', gap: 2 },
  actions: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
});
