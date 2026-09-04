// Before/after comparator (spec 07.7, T-061): left photo full-size, right photo
// clipped to the divider, 1:1 Pan gesture on a shared value (.get()/.set()).

import React, { forwardRef, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { SyncedImage } from '@/components/ui/SyncedImage';
import { Text } from '@/components/ui/Text';
import type { ProgressPhoto } from '@/db/schema';
import { clampSlider, rubberBandSlider } from '@/domain/photos';
import { DRAG_HYSTERESIS_PT, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export interface CompareSliderProps {
  left: ProgressPhoto;
  right: ProgressPhoto;
  leftLabel: string;
  rightLabel: string;
  watermark: boolean;
  onWidth?: (w: number) => void;
}

export const CompareSlider = forwardRef<View, CompareSliderProps>(function CompareSlider({ left, right, leftLabel, rightLabel, watermark, onWidth }, ref) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const [width, setWidth] = React.useState(0);
  const [a11yNow, setA11yNow] = React.useState(50);
  const W = width > 0 ? width : 340;
  const H = (W * 3) / 4;
  const slider = useSharedValue(W / 2);
  const start = useSharedValue(0);

  React.useEffect(() => {
    if (width > 0) slider.set(width / 2);
  }, [width, slider]);

  // Mirror the divider position (0-100) to the RN thread so the adjustable
  // a11y value stays truthful; fires only when the rounded value changes.
  useAnimatedReaction(
    () => Math.round((clampSlider(slider.get(), W) / (W > 0 ? W : 1)) * 100),
    (cur, prev) => {
      if (cur !== prev) runOnJS(setA11yNow)(cur);
    },
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])
        .failOffsetY([-12, 12])
        .onBegin(() => {
          start.set(slider.get());
        })
        .onUpdate((e) => {
          slider.set(rubberBandSlider(start.get() + e.translationX, W));
        })
        .onEnd(() => {
          slider.set(withSpring(clampSlider(slider.get(), W), spring('ui')));
        }),
    [W, slider, start],
  );

  const clipShift = useAnimatedStyle(() => ({ transform: [{ translateX: slider.get() }] }));
  // Counter-translation keeps the inner photo aligned with the full-size photo
  // behind it while the static-width clip window slides: the visible slice is
  // always [slider, W], with no width animation.
  const innerShift = useAnimatedStyle(() => ({ transform: [{ translateX: -slider.get() }] }));
  const handleStyle = useAnimatedStyle(() => ({ transform: [{ translateX: slider.get() }] }));

  const adjust = (dir: 1 | -1) => {
    slider.set(withSpring(clampSlider(slider.get() + dir * W * 0.1, W), spring('ui')));
  };

  return (
    <View
      ref={ref}
      collapsable={false}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        setWidth(w);
        onWidth?.(w);
      }}
      style={{ width: '100%', height: H, backgroundColor: c.s1, borderRadius: radius.md, overflow: 'hidden' }}
    >
      <GestureDetector gesture={pan}>
        <View
          style={StyleSheet.absoluteFill}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('photos.slider')}
          accessibilityValue={{ min: 0, max: 100, now: a11yNow }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => adjust(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        >
          <SyncedImage table="progress_photos" id={left.id} uri={left.uri} style={StyleSheet.absoluteFill} contentFit="cover" />
          <Animated.View style={[styles.rightClip, clipShift]}>
            <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W, height: H }, innerShift]}>
              <SyncedImage table="progress_photos" id={right.id} uri={right.uri} style={{ width: W, height: H }} contentFit="cover" />
            </Animated.View>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.handle, handleStyle]}>
            <View style={[styles.line, { backgroundColor: c.edge }]} />
            <View style={[styles.grab, { backgroundColor: c.primary, borderColor: c.edge }]} />
          </Animated.View>
          <View pointerEvents="none" style={styles.chips}>
            <Card level={2} padded={false} style={styles.chip}>
              <Text variant="caption" tone="t1">
                {leftLabel}
              </Text>
            </Card>
            <Card level={2} padded={false} style={styles.chip}>
              <Text variant="caption" tone="t1">
                {rightLabel}
              </Text>
            </Card>
          </View>
          {watermark ? (
            <View pointerEvents="none" style={styles.watermark}>
              <Text variant="caption" tone="t1" style={styles.watermarkText}>
                PRSET
              </Text>
            </View>
          ) : null}
        </View>
      </GestureDetector>
    </View>
  );
});

CompareSlider.displayName = 'CompareSlider';

const styles = StyleSheet.create({
  rightClip: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, overflow: 'hidden' },
  handle: { position: 'absolute', top: 0, bottom: 0, left: -16, width: 32, alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', top: 0, bottom: 0, width: 2 },
  grab: { width: 32, height: 32, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
  chips: { position: 'absolute', left: space.sm, right: space.sm, bottom: space.sm, flexDirection: 'row', justifyContent: 'space-between' },
  chip: { paddingHorizontal: space.sm, paddingVertical: space.s6, borderRadius: radius.sm },
  watermark: { position: 'absolute', right: space.sm, bottom: 48, opacity: 0.4 },
  watermarkText: { letterSpacing: 2 },
});
