import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Image } from 'expo-image';

import { Text } from '@/components/ui/Text';
import { DRAG_HYSTERESIS_PT, SWIPE_DELETE_THRESHOLD_PT, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

interface HistoryRowProps {
  dateLabel: string;
  valueText: string;
  deltaText: string | null;
  note: string | null;
  photoUri: string | null;
  a11yLabel: string;
  onEdit: () => void;
  onDelete: () => void;
}

/** History row with 1:1 swipe-left to delete (SetRow gesture pattern, T-060). */
export function HistoryRow({ dateLabel, valueText, deltaText, note, photoUri, a11yLabel, onEdit, onDelete }: HistoryRowProps) {
  const { c } = useTheme();
  const translateX = useSharedValue(0);
  const engagedSv = useSharedValue(false);
  const [engaged, setEngaged] = useState(false);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
        .failOffsetY([-10, 10])
        .onUpdate((e) => {
          const x = Math.min(0, Math.max(-160, e.translationX));
          translateX.set(x);
          const next = Math.abs(x) > SWIPE_DELETE_THRESHOLD_PT;
          if (next !== engagedSv.get()) {
            engagedSv.set(next);
            runOnJS(setEngaged)(next);
          }
        })
        .onEnd((e) => {
          const fastLeft = Math.abs(e.velocityX) > 200 && e.velocityX < 0;
          const slowPast = Math.abs(e.velocityX) <= 200 && translateX.get() < -SWIPE_DELETE_THRESHOLD_PT;
          if (fastLeft || slowPast) {
            translateX.set(withSpring(-300, spring('ui')));
            runOnJS(onDelete)();
          } else {
            translateX.set(withSpring(0, spring('ui')));
          }
        }),
    [translateX, engagedSv, onDelete],
  );

  const animatedRow = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));

  return (
    <View style={styles.wrapper}>
      <View style={[styles.deleteBg, { backgroundColor: c.fail, opacity: engaged ? 1 : 0 }]} />
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, animatedRow]}>
          <Pressable accessibilityRole="button" accessibilityLabel={a11yLabel} onPress={onEdit} style={styles.press}>
            <Text variant="caption" tone="t2" style={styles.date}>
              {dateLabel}
            </Text>
            <Text variant="num" tabular>
              {valueText}
            </Text>
            {deltaText ? (
              <Text variant="caption" tone="t3">
                {deltaText}
              </Text>
            ) : null}
            {note ? (
              <Text variant="bodySm" tone="t3" numberOfLines={1} style={styles.note}>
                {note}
              </Text>
            ) : null}
            {photoUri ? <Image source={{ uri: photoUri }} cachePolicy="disk" style={styles.thumb} contentFit="cover" /> : null}
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { minHeight: 56, overflow: 'hidden' },
  deleteBg: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'flex-end', paddingRight: space.lg },
  row: { minHeight: 56, justifyContent: 'center' },
  press: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56, paddingVertical: space.xs },
  date: { width: 72 },
  note: { flex: 1 },
  thumb: { width: 32, height: 32, borderRadius: 8 },
});
