import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { IconTrash } from '@/components/ui/icons';
import { DRAG_HYSTERESIS_PT, SWIPE_DELETE_THRESHOLD_PT, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

interface HistoryRowProps {
  dateLabel: string;
  valueText: string;
  deltaText: string | null;
  /** True when the step moved toward the goal (spec 07.3 §B3: success tone). */
  deltaSuccess?: boolean;
  note: string | null;
  photoUri: string | null;
  a11yLabel: string;
  onEdit: () => void;
  onDelete: () => void;
}

/** History row with 1:1 swipe-left to delete (SetRow gesture pattern, T-060). */
export function HistoryRow({ dateLabel, valueText, deltaText, deltaSuccess = false, note, photoUri, a11yLabel, onEdit, onDelete }: HistoryRowProps) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const translateX = useSharedValue(0);
  const engagedSv = useSharedValue(false);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
        .failOffsetY([-10, 10])
        .onUpdate((e) => {
          const raw = Math.min(0, Math.max(-160, e.translationX));
          const over = Math.abs(raw) - SWIPE_DELETE_THRESHOLD_PT;
          translateX.set(over > 0 ? -(SWIPE_DELETE_THRESHOLD_PT + over * 0.4) : raw);
          engagedSv.set(Math.abs(raw) > SWIPE_DELETE_THRESHOLD_PT);
        })
        .onEnd((e) => {
          const fastLeft = Math.abs(e.velocityX) > 200 && e.velocityX < 0;
          const slowPast = Math.abs(e.velocityX) <= 200 && translateX.get() < -SWIPE_DELETE_THRESHOLD_PT;
          if (fastLeft || slowPast) {
            translateX.set(withSpring(-300, spring('ui', { velocity: e.velocityX })));
            scheduleOnRN(onDelete);
          } else {
            translateX.set(withSpring(0, spring('ui', { velocity: e.velocityX })));
          }
        }),
    [translateX, engagedSv, onDelete],
  );

  const animatedRow = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));
  const animatedDeleteBg = useAnimatedStyle(() => ({ opacity: engagedSv.get() ? 1 : 0 }));

  return (
    <View style={[styles.wrapper, { borderBottomColor: c.line }]}>
      <Animated.View style={[styles.deleteBg, { backgroundColor: c.fail }, animatedDeleteBg]}>
        <IconTrash size={20} color={c.ink} />
        <Text variant="bodySm" tone="ink">
          {t('common.delete')}
        </Text>
      </Animated.View>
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
              <Text variant="caption" tone={deltaSuccess ? 'success' : 't3'}>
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
  wrapper: { minHeight: 56, overflow: 'hidden', borderBottomWidth: StyleSheet.hairlineWidth },
  deleteBg: { ...StyleSheet.absoluteFill, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: space.sm, paddingRight: space.lg },
  row: { minHeight: 56, justifyContent: 'center' },
  press: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56, paddingVertical: space.xs },
  date: { width: 72 },
  note: { flex: 1 },
  thumb: { width: 32, height: 32, borderRadius: radius.sm },
});
