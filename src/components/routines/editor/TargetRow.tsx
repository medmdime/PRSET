// One target row of the routine editor (spec 04.2), aligned on the block's
// column headers: Série (48, the set number — or the warm-up mark — in a
// pill) · Type (the set type spelled out) · Cible (the target in words).
// Tap → Target sheet, swipe-left → delete (toast + undo in the caller).

import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui/Text';
import type { SetType } from '@/domain/enums';
import type { TextTone } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { DRAG_HYSTERESIS_PT, SWIPE_DELETE_THRESHOLD_PT, spring } from '@/theme/motion';
import { radius, space } from '@/theme/tokens';

const TYPE_TONE = { W: 'warm', N: 't2', F: 'fail', D: 'drop' } as const;

/** Column widths shared with the header row of `RoutineBlock`. */
export const TARGET_COLUMNS = StyleSheet.create({
  set: { width: 48, alignItems: 'center' },
  type: { flex: 1 },
  target: { flex: 1.6 },
});

export function TargetRow({
  label,
  setType,
  text,
  a11y,
  onPress,
  onDelete,
}: {
  /** what the Série column shows: the set number, or the short warm-up mark */
  label: string;
  setType: SetType;
  text: string;
  a11y: string;
  onPress: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const tone: TextTone = TYPE_TONE[setType] ?? 't2';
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
    <View style={styles.wrapper}>
      <Animated.View style={[styles.deleteBg, { backgroundColor: c.fail }, animatedDeleteBg]} />
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.row, { backgroundColor: c.s1, borderColor: c.line }, animatedRow]}>
          <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={styles.press}>
            <View style={TARGET_COLUMNS.set}>
              <View style={[styles.pill, { backgroundColor: c.s2, borderColor: c.line }]}>
                <Text variant="caption" tone={setType === 'W' ? tone : 't1'} tabular>
                  {label}
                </Text>
              </View>
            </View>
            <Text variant="caption" tone={tone} numberOfLines={1} style={TARGET_COLUMNS.type}>
              {t(`setTypes.${setType}`)}
            </Text>
            <Text variant="bodySm" tabular style={TARGET_COLUMNS.target} numberOfLines={1}>
              {text}
            </Text>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { overflow: 'hidden', borderRadius: radius.row },
  deleteBg: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'flex-end', paddingRight: space.lg, borderRadius: radius.row },
  row: { height: 48, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.row },
  press: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md },
  pill: { minWidth: 28, height: 28, paddingHorizontal: space.xs, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
