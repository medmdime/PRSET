import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Text } from '@/components/ui/Text';
import { CelebrationConfetti } from '@/components/logger/CelebrationConfetti';
import { CelebrationRecordList } from '@/components/logger/CelebrationRecordList';
import { GoldDisc } from '@/components/logger/GoldDisc';
import {GLOW, DARK, radius, space} from '@/theme/tokens';
import { spring } from '@/theme/motion';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { listRecords } from '@/db/repo/records';
import { compareRecordKinds } from '@/domain/records';
import { useSettings } from '@/store/settings';
import { useCelebrationRecord } from '@/hooks/use-celebration-record';

export default function CelebrationScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ workoutId: string }>();
  // Param validation (G-063): a missing or malformed id renders the
  // not-found state instead of querying records with garbage.
  const workoutIdParam = params.workoutId;
  const workoutId = typeof workoutIdParam === 'string' && workoutIdParam.length > 0 ? workoutIdParam : null;
  const locale = useLocale();
  const unit = useSettings((s) => s.weightUnit);
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 2.6);
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const rotate = useSharedValue(reduceMotion ? 0 : -16);
  const fired = useSharedValue(false);
  const [expanded, setExpanded] = useState(false);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const customs = (custom ?? []) as unknown as typeof exercises.$inferSelect[];

  // Hero = first of the kind-sorted list; the list shows the rest in the same order (spec 03 §3.11).
  // DB read stays out of render: computed once per workoutId (G-060).
  // Param validation (G-063): a missing id returns [] instead of querying with garbage.
  const records = useMemo(() => {
    if (!workoutId) return [];
    try {
      return [...listRecords(db, { workoutId })].sort(compareRecordKinds);
    } catch {
      return [];
    }
  }, [workoutId]);
  const first = records[0];
  const record = useCelebrationRecord(first, customs, locale, unit);

  useAnimatedReaction(
    () => scale.get(),
    (v, prev) => {
      if (prev != null && prev > 1 && v <= 1 && !fired.get()) {
        fired.set(true);
        scheduleOnRN(haptics.success);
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
    // Leave the logger stack entirely before landing on the detail (G-063):
    // dismiss the modal stack first so back never returns here.
    router.dismissAll();
    if (workoutId) router.replace({ pathname: '/workout/[id]', params: { id: workoutId } });
    else router.replace('/(tabs)/workout');
  }, [router, workoutId]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleLater();
      return true;
    });
    return () => sub.remove();
  }, [handleLater]);

  if (!workoutId) {
    // Invalid id (G-063): the not-found state, same exit as everywhere else.
    return (
      <View style={[styles.container, { backgroundColor: DARK.bg }]}>
        <EmptyState
          title={t('workout.detail.notFound')}
          cta={{
            title: t('tabs.workout'),
            onPress: () => {
              router.dismissAll();
              router.replace('/(tabs)/workout');
            },
          }}
        />
      </View>
    );
  }

  if (!first) {
    // Design decision (T-111): the celebration keeps the black ground in both registers.
    return (
      <View style={[styles.container, { backgroundColor: DARK.bg }]}>
        <Button title={t('common.later')} variant="ghost" size="md" onPress={handleLater} style={{ borderColor: DARK.edge }} textColor={DARK.t1} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: DARK.bg }]}>
      <View style={[styles.glow, { backgroundColor: GLOW.pink, opacity: 0.55 }]} />
      <View style={[styles.glow2, { backgroundColor: GLOW.mauve, opacity: 0.4 }]} />
      <ScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        <Animated.View style={[styles.discWrap, animatedDisc]}>
          <GoldDisc size={160} />
        </Animated.View>
        {reduceMotion ? null : <CelebrationConfetti count={14} />}
        <Text variant="micro" style={[styles.title, { color: DARK.t3 }]}>
          {t('workout.celebration.title')}
        </Text>
        <Text variant="hLg" style={{ color: DARK.t1, textAlign: 'center' }}>
          {record.name}
        </Text>
        <Text variant="numXl" style={{ color: DARK.t1, textAlign: 'center' }}>
          {record.valueText}
        </Text>
        <Text variant="caption" style={{ color: DARK.t2, textAlign: 'center' }}>
          {record.deltaLine}
        </Text>
        <CelebrationRecordList records={records} nameOf={record.nameOf} unit={unit} expanded={expanded} onExpand={() => setExpanded(true)} />
        <View style={styles.buttons}>
          <Button title={t('workout.celebration.share')} variant="primary" size="lg" onPress={() => { if (workoutId) router.push({ pathname: '/logger/share', params: { workoutId } }); }} style={{ backgroundColor: DARK.primary }} textColor={DARK.ink} />
          <Button title={t('common.later')} variant="ghost" size="md" onPress={handleLater} style={{ borderColor: DARK.edge }} textColor={DARK.t1} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: '60%', borderBottomLeftRadius: radius.pill, borderBottomRightRadius: radius.pill },
  glow2: { position: 'absolute', top: 40, left: 40, right: 40, height: 200, borderRadius: radius.pill, opacity: 0.3 },
  scroll: { flex: 1 },
  content: { alignItems: 'center', gap: space.md, padding: space.xl, paddingTop: space.s60 },
  discWrap: { marginTop: space.s20 },
  title: { marginTop: space.md },
  buttons: { gap: space.md, width: '100%', marginTop: space.s20 },
});