import React, { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { CelebrationConfetti } from '@/components/logger/CelebrationConfetti';
import { GoldDisc } from '@/components/logger/GoldDisc';
import { GLOW } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { spring } from '@/theme/motion';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { listRecords } from '@/db/repo/records';
import { resolveExercise } from '@/catalog/index';
import { formatNumber, formatWeight } from '@/domain/calc';
import { formatRecordValue } from '@/domain/records';
import { useSettings } from '@/store/settings';

export default function CelebrationScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ workoutId: string }>();
  const workoutId = params.workoutId as string;
  const locale = useLocale();
  const unit = useSettings((s) => s.weightUnit);
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 2.6);
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const rotate = useSharedValue(reduceMotion ? 0 : -16);
  const fired = useSharedValue(false);
  const [expanded, setExpanded] = useState(false);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const customs = (custom ?? []) as unknown as typeof exercises.$inferSelect[];

  const records = (() => {
    try {
      return listRecords(db, { workoutId });
    } catch {
      return [];
    }
  })();
  const first = records[0];
  const rest = expanded ? records.slice(1) : records.slice(1, 5);
  const more = records.length > 5 && !expanded ? records.length - 5 : 0;

  useAnimatedReaction(
    () => scale.get(),
    (v, prev) => {
      if (prev != null && prev > 1 && v <= 1 && !fired.get()) {
        fired.set(true);
        runOnJS(haptics.success)();
      }
    },
  );

  useEffect(() => {
    if (reduceMotion) {
      opacity.set(withSpring(1, spring('ui')));
      return;
    }
    opacity.set(withSpring(1, spring('ui')));
    scale.set(withSpring(1, spring('slam')));
    rotate.set(withSpring(0, spring('slam')));
    AccessibilityInfo.announceForAccessibility(t('workout.celebration.title'));
  }, [opacity, scale, rotate, reduceMotion, t]);

  const animatedDisc = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }, { rotate: `${rotate.get()}deg` }],
    opacity: opacity.get(),
  }));

  const handleLater = useCallback(() => {
    router.replace('/(tabs)/workout' as never);
  }, [router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleLater();
      return true;
    });
    return () => sub.remove();
  }, [handleLater]);

  if (!first) {
    return (
      <View style={[styles.container, { backgroundColor: c.bg }]}>
        <Button title={t('common.later')} variant="ghost" size="md" onPress={handleLater} />
      </View>
    );
  }

  const nameOf = (id: string) => {
    try {
      return resolveExercise(id, customs, locale)?.name ?? id;
    } catch {
      return id;
    }
  };
  const kindLabel = t(`records.kind.${first.kind}`);
  const valueText = first.kind === 'reps_at_weight' && first.weightKg != null
    ? `${formatRecordValue(first.kind, first.value, unit)} @ ${formatWeight(first.weightKg, unit)}`
    : formatRecordValue(first.kind as never, first.value, unit);
  const deltaVal = first.previousValue != null ? first.value - first.previousValue : null;
  const prevSame = (() => {
    try {
      const older = listRecords(db, { exerciseId: first.exerciseId, kind: first.kind as never }).filter((r) => r.achievedAt < first.achievedAt);
      return older.length > 0 ? older[0] : null;
    } catch {
      return null;
    }
  })();
  // celebration.delta already embeds the "+{{delta}}" pattern of workoutDetail.recordDelta:
  // passing a signed value here would render "++". Raw (unsigned) delta, single render.
  const rawDelta = deltaVal != null ? (first.kind === 'reps_at_weight' ? `${formatNumber(deltaVal, 'fr', 0)} rep${deltaVal > 1 ? 's' : ''}` : formatWeight(deltaVal, unit)) : null;
  const deltaLine = rawDelta != null && prevSame
    ? t('workout.celebration.delta', { kind: kindLabel, delta: rawDelta, date: format(new Date(prevSame.achievedAt), 'd MMM yyyy', { locale: locale === 'en' ? enUS : fr }) })
    : t('workout.celebration.first', { kind: kindLabel });

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <View style={[styles.glow, { backgroundColor: GLOW.pink, opacity: 0.55 }]} />
      <View style={[styles.glow2, { backgroundColor: GLOW.mauve, opacity: 0.4 }]} />
      <ScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        <Animated.View style={[styles.discWrap, animatedDisc]}>
          <GoldDisc size={160} />
        </Animated.View>
        {reduceMotion ? null : <CelebrationConfetti count={14} />}
        <Text variant="micro" tone="t3" style={styles.title}>
          {t('workout.celebration.title')}
        </Text>
        <Text variant="hLg" style={{ color: c.t1, textAlign: 'center' }}>
          {nameOf(first.exerciseId)}
        </Text>
        <Text variant="numXl" style={{ color: c.t1, textAlign: 'center' }}>
          {valueText}
        </Text>
        <Text variant="caption" tone="t2" style={{ textAlign: 'center' }}>
          {deltaLine}
        </Text>
        {rest.length > 0 ? (
          <View style={styles.list}>
            {rest.map((r) => (
              <Text key={r.id} variant="caption" tone="t2">
                {t('workoutDetail.recordLine', { exercise: nameOf(r.exerciseId), kind: t(`records.kind.${r.kind}`), value: formatRecordValue(r.kind as never, r.value, unit) })}
              </Text>
            ))}
            {more > 0 ? (
              <Text variant="caption" tone="t3" onPress={() => setExpanded(true)}>
                {more === 1 ? t('workout.celebration.more_one', { count: more }) : t('workout.celebration.more_other', { count: more })}
              </Text>
            ) : null}
          </View>
        ) : null}
        <View style={styles.buttons}>
          {/* Share image lands with T-023 (out of scope): hidden until then. */}
          <Button title={t('common.later')} variant="ghost" size="md" onPress={handleLater} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: '60%', borderBottomLeftRadius: 999, borderBottomRightRadius: 999 },
  glow2: { position: 'absolute', top: 40, left: 40, right: 40, height: 200, borderRadius: 999, opacity: 0.3 },
  scroll: { flex: 1 },
  content: { alignItems: 'center', gap: 12, padding: 24, paddingTop: 60 },
  discWrap: { marginTop: 20 },
  title: { marginTop: 12 },
  list: { gap: 6, marginTop: 12, width: '100%' },
  buttons: { gap: 12, width: '100%', marginTop: 20 },
});
