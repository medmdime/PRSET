import React, { useCallback, useEffect } from 'react';
import { BackHandler, ScrollView, StyleSheet, View , AccessibilityInfo } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, runOnJS, useReducedMotion } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { GoldDisc } from '@/components/logger/GoldDisc';
import { GLOW, GOLD } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { spring } from '@/theme/motion';
import { haptics } from '@/lib/haptics';
import { db } from '@/db/client';
import { listRecords } from '@/db/repo/records';
import { resolveExercise } from '@/catalog/index';
import { formatWeight } from '@/domain/calc';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';

export default function CelebrationScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ workoutId: string }>();
  const workoutId = params.workoutId as string;
  const weightUnit = useSettings((s) => s.weightUnit);
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 2.6);
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const rotate = useSharedValue(reduceMotion ? 0 : -16);

  const records = (() => {
    try {
      return listRecords(db as unknown as import('@/db/types').AppDb, { workoutId });
    } catch {
      return [];
    }
  })();

  const first = records[0];
  const rest = records.slice(1, 5);
  const more = records.length > 5 ? records.length - 5 : 0;

  const onImpact = () => {
    haptics.success();
  };

  useEffect(() => {
    if (reduceMotion) {
      opacity.set(withSpring(1, spring('ui')));
      return;
    }
    opacity.set(withSpring(1, spring('ui')));
    scale.set(withSpring(1, spring('slam'), (finished) => {
      if (finished) runOnJS(onImpact)();
    }));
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
  const handleShare = () => {
    showToast({ message: t('common.soon') });
  };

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

  const exerciseName = (() => {
    try {
      return resolveExercise(first.exerciseId, [], 'fr')?.name ?? first.exerciseId;
    } catch {
      return first.exerciseId;
    }
  })();
  const valueText = (() => {
    if (first.kind === 'reps_at_weight') return `${first.value} reps @ ${formatWeight(first.weightKg ?? 0, weightUnit)}`;
    if (first.kind === 'session_volume') return formatWeight(first.value, weightUnit);
    return formatWeight(first.value, weightUnit);
  })();
  const deltaVal = first.previousValue != null ? first.value - first.previousValue : null;
  const deltaText = deltaVal != null ? `+${formatWeight(deltaVal, weightUnit)}` : '';
  const kindLabel = t(`records.kind.${first.kind}`);

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <View style={[styles.glow, { backgroundColor: GLOW.pink, opacity: 0.55 }]} />
      <View style={[styles.glow2, { backgroundColor: GLOW.mauve, opacity: 0.4 }]} />
      <ScrollView contentContainerStyle={styles.content} style={styles.scroll}>
        <Animated.View style={[styles.discWrap, animatedDisc]}>
          <GoldDisc size={160} />
        </Animated.View>
        {!reduceMotion ? <View style={styles.confetti}>{Array.from({ length: 14 }).map((_, i) => <View key={i} style={[styles.confettiPiece, { backgroundColor: i % 3 === 0 ? GOLD : i % 3 === 1 ? c.t1 : GLOW.pink, left: `${(i * 7) % 100}%`, top: 20 + (i % 4) * 10 }]} />)}</View> : null}
        <Text variant="micro" tone="t3" style={styles.title}>
          {t('workout.celebration.title')}
        </Text>
        <Text variant="hLg" style={{ color: c.t1, textAlign: 'center' }}>
          {exerciseName}
        </Text>
        <Text variant="numXl" style={{ color: c.t1, textAlign: 'center' }}>
          {valueText}
        </Text>
        <Text variant="caption" tone="t2" style={{ textAlign: 'center' }}>
          {deltaText ? `${kindLabel} · ${deltaText}` : kindLabel} {first.previousValue != null && deltaText ? t('workout.celebration.delta', { kind: kindLabel, delta: deltaText, date: new Date(first.achievedAt).toLocaleDateString() }) : t('workout.celebration.first', { kind: kindLabel })}
        </Text>
        {rest.length > 0 ? (
          <View style={styles.list}>
            {rest.map((r) => {
              const nm = (() => {
                try {
                  return resolveExercise(r.exerciseId, [], 'fr')?.name ?? r.exerciseId;
                } catch {
                  return r.exerciseId;
                }
              })();
              const kl = t(`records.kind.${r.kind}`);
              return (
                <Text key={r.id} variant="caption" tone="t2">
                  🏆 {nm} — {kl} {formatWeight(r.value, weightUnit)}
                </Text>
              );
            })}
            {more > 0 ? <Text variant="caption" tone="t3">{t('workout.celebration.more_other', { count: more })}</Text> : null}
          </View>
        ) : null}
        <View style={styles.buttons}>
          <Button title={t('workout.celebration.share')} variant="primary" size="lg" onPress={handleShare} />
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
  confetti: { position: 'absolute', top: 120, left: 0, right: 0, height: 200 },
  confettiPiece: { position: 'absolute', width: 8, height: 12, borderRadius: 2 },
  title: { marginTop: 12 },
  list: { gap: 6, marginTop: 12, width: '100%' },
  buttons: { gap: 12, width: '100%', marginTop: 20 },
});
