// Three-stop support slider (J-005, spec 13): petit · moyen · grand detents on
// one track. The knob follows the finger 1:1 on a shared value and snaps to
// the nearest detent on release; a tap on the track or a label jumps there.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui/Text';
import { detentFromX } from '@/domain/support';
import { haptics } from '@/lib/haptics';
import type { SupportTier } from '@/monetisation/support/purchases';
import { duration, spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, touch } from '@/theme/tokens';

export interface TierOption {
  tier: SupportTier;
  price: string;
}

interface TierSliderProps {
  options: TierOption[];
  selected: SupportTier;
  onSelect: (tier: SupportTier) => void;
}

/** Knob diameter; the track keeps this margin on each side so the knob stays inside. */
const KNOB = 28;
/** Track thickness (c.s2 veil). */
const TRACK_H = 6;
/** Detent dot diameter. */
const DOT = 6;
/** Canonical detent order (both screens pass small · medium · large in this order). */
const ORDER: SupportTier[] = ['small', 'medium', 'large'];

/** x of a detent stop inside the track (0 · width/2 · width). Runs on both threads. */
function anchorX(index: number, width: number): number {
  'worklet';
  if (index <= 0) return 0;
  if (index >= 2) return width;
  return width / 2;
}

/** Three detents on one track (default middle); the CTA reads « Soutenir · {price} ». */
export function TierSlider({ options, selected, onSelect }: TierSliderProps) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const trackW = Math.max(width - KNOB, 0);
  const selectedIdx = Math.max(
    options.findIndex((o) => o.tier === selected),
    0,
  );
  const [live, setLive] = useState(selectedIdx);

  const pos = useSharedValue(0);
  const startX = useSharedValue(0);
  const dragging = useSharedValue(false);
  const didInit = useRef(false);

  const name = (tier: SupportTier) =>
    tier === 'small' ? t('support.small') : tier === 'medium' ? t('support.medium') : t('support.large');

  const animateTo = useCallback(
    (target: number) => {
      if (reduceMotion) pos.set(withTiming(target, { duration: duration.fast }));
      else pos.set(withSpring(target, spring('ui')));
    },
    [pos, reduceMotion],
  );

  // First layout snaps instantly (no mount slide-in); later selection changes animate.
  // `live` needs no sync here: every path that changes `selected` (tap, release,
  // a11y) sets it in its own event callback.
  useEffect(() => {
    if (trackW <= 0) return;
    const target = anchorX(selectedIdx, trackW);
    if (!didInit.current) {
      didInit.current = true;
      pos.set(target);
      return;
    }
    if (!dragging.get()) animateTo(target);
  }, [trackW, selectedIdx, pos, dragging, animateTo]);

  /** Committed detent from a gesture release (stable for scheduleOnRN). */
  const commit = useCallback(
    (idx: number) => {
      setLive(idx);
      const tier = ORDER[idx] ?? 'medium';
      if (tier !== selected) onSelect(tier);
    },
    [selected, onSelect],
  );

  /** Detent crossing mid-drag: haptic + live label (never per-frame, only on change). */
  const tick = useCallback((idx: number) => {
    setLive(idx);
    haptics.selection();
  }, []);

  useAnimatedReaction(
    () => detentFromX(pos.get(), trackW),
    (cur, prev) => {
      if (prev !== null && cur !== prev && dragging.get()) scheduleOnRN(tick, cur);
    },
    [trackW],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-8, 8])
        .failOffsetY([-12, 12])
        .onBegin(() => {
          'worklet';
          dragging.set(true);
          startX.set(pos.get());
        })
        .onUpdate((e) => {
          'worklet';
          pos.set(Math.min(Math.max(startX.get() + e.translationX, 0), trackW));
        })
        .onEnd(() => {
          'worklet';
          const idx = detentFromX(pos.get(), trackW);
          const target = anchorX(idx, trackW);
          dragging.set(false);
          if (reduceMotion) pos.set(withTiming(target, { duration: duration.fast }));
          else pos.set(withSpring(target, spring('ui')));
          scheduleOnRN(commit, idx);
        }),
    [trackW, reduceMotion, pos, startX, dragging, commit],
  );

  const tap = useMemo(
    () =>
      Gesture.Tap().onEnd((e) => {
        'worklet';
        const idx = detentFromX(e.x - KNOB / 2, trackW);
        const target = anchorX(idx, trackW);
        if (reduceMotion) pos.set(withTiming(target, { duration: duration.fast }));
        else pos.set(withSpring(target, spring('ui')));
        scheduleOnRN(commit, idx);
      }),
    [trackW, reduceMotion, pos, commit],
  );

  const gesture = useMemo(() => Gesture.Race(tap, pan), [tap, pan]);

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pos.get() }] }));

  const go = (i: number) => {
    const clamped = Math.min(Math.max(i, 0), options.length - 1) as 0 | 1 | 2;
    setLive(clamped);
    animateTo(anchorX(clamped, trackW));
    const tier = options[clamped]?.tier;
    if (tier != null && tier !== selected) {
      onSelect(tier);
      haptics.selection();
    }
  };

  return (
    <View>
      <Text variant="micro" tone="t3" style={styles.label}>
        {t('support.choose')}
      </Text>
      <GestureDetector gesture={gesture}>
        <View
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={styles.hitArea}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('support.choose')}
          accessibilityValue={{ min: 0, max: options.length - 1, now: live }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => go(live + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
        >
          <View style={[styles.track, { backgroundColor: c.s2, marginHorizontal: KNOB / 2 }]}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[styles.dot, { backgroundColor: c.t4, left: i === 0 ? -DOT / 2 : i === 1 ? '50%' : undefined, right: i === 2 ? -DOT / 2 : undefined, marginLeft: i === 1 ? -DOT / 2 : undefined }]}
              />
            ))}
            <Animated.View style={[styles.knob, { backgroundColor: c.primary, left: -KNOB / 2 }, knobStyle]} />
          </View>
        </View>
      </GestureDetector>
      <View style={styles.labels}>
        {options.map((opt, i) => (
          <Pressable
            key={opt.tier}
            accessibilityRole="radio"
            accessibilityState={{ checked: i === live }}
            accessibilityLabel={t('support.tierA11y', { tier: name(opt.tier), price: opt.price })}
            onPress={() => go(i)}
            style={[styles.labelCell, i === 0 ? styles.left : i === options.length - 1 ? styles.right : styles.center]}
          >
            <Text variant="caption" tone={i === live ? 't1' : 't3'} align={i === 0 ? 'left' : i === options.length - 1 ? 'right' : 'center'} tabular>
              {`${name(opt.tier)} · ${opt.price}`}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: space.xl, marginBottom: space.sm },
  hitArea: { minHeight: touch.min, justifyContent: 'center' },
  track: { height: TRACK_H, borderRadius: radius.pill },
  dot: { position: 'absolute', top: (TRACK_H - DOT) / 2, width: DOT, height: DOT, borderRadius: radius.pill },
  knob: { position: 'absolute', top: (TRACK_H - KNOB) / 2, width: KNOB, height: KNOB, borderRadius: radius.pill },
  labels: { flexDirection: 'row', marginTop: space.sm },
  labelCell: { flex: 1, minHeight: touch.min, justifyContent: 'center' },
  left: { alignItems: 'flex-start' },
  center: { alignItems: 'center' },
  right: { alignItems: 'flex-end' },
});
