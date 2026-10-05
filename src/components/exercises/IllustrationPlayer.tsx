import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';

import type { IllustrationFrames } from '@/components/exercises/illustration';
import { EASE_IN_OUT } from '@/theme/motion';

/** Each frame is held, then crossfaded into the next: 1 → 2 → 3 → 2 → 1. */
const HOLD_MS = 420;
const FADE_MS = 220;
/** Length of one full cycle (four steps), for callers that play it once. */
export const ILLUSTRATION_CYCLE_MS = 4 * (HOLD_MS + FADE_MS);

export type IllustrationMode = 'still' | 'loop' | 'once';

function step(to: number) {
  return withDelay(HOLD_MS, withTiming(to, { duration: FADE_MS, easing: EASE_IN_OUT }));
}

/** Opacity of frame `index` (0, 1, 2) for a position between 0 and 2: 1 on its frame, 0 one frame away. */
function useFrameOpacity(position: SharedValue<number>, index: number) {
  return useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(position.get() - index)) }));
}

/**
 * The three frames of an exercise illustration, stacked and tinted with a
 * theme colour (the drawings are white line art on transparent).
 *
 * - `still`: frame 1 only — a single image, nothing animated. This is what a
 *   list row mounts.
 * - `loop` / `once`: frames 2 and 3 are mounted too and the stack plays
 *   1 → 2 → 3 → 2 → 1 on the UI thread (hold, then a short crossfade). The
 *   drawings have no background, so the outgoing frame fades out while the
 *   incoming one fades in. Playback waits until both extra frames are decoded:
 *   fading to a frame that is not there yet would blank the picture.
 *
 * A recycled list row passes other `frames`: the position goes back to frame 1
 * and any playback stops, so a tile never inherits the previous exercise's state.
 */
export function IllustrationPlayer({ frames, color, mode = 'still', inset = 0 }: { frames: IllustrationFrames; color: string; mode?: IllustrationMode; inset?: number }) {
  const [first, second, third] = frames;
  const position = useSharedValue(0);
  const firstStyle = useFrameOpacity(position, 0);
  const secondStyle = useFrameOpacity(position, 1);
  const thirdStyle = useFrameOpacity(position, 2);
  // Decoded extra frames, remembered per illustration (the id of its first frame).
  const [loaded, setLoaded] = useState<{ id: number; second: boolean; third: boolean }>({ id: first, second: false, third: false });
  const current = loaded.id === first ? loaded : { id: first, second: false, third: false };
  // Both frames can finish decoding in the same tick: update from the previous state, not from a render's copy.
  const markLoaded = (frame: 'second' | 'third') =>
    setLoaded((prev) => ({ ...(prev.id === first ? prev : { id: first, second: false, third: false }), [frame]: true }));
  const animated = mode !== 'still';
  const ready = animated && current.second && current.third;

  useEffect(() => {
    if (!ready) return;
    const cycle = withSequence(step(1), step(2), step(1), step(0));
    position.set(mode === 'loop' ? withRepeat(cycle, -1) : cycle);
    return () => {
      cancelAnimation(position);
      position.set(0);
    };
  }, [ready, mode, first, position]);

  const box = { left: inset, right: inset, top: inset, bottom: inset };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.frame, box, firstStyle]}>
        <Image source={first} tintColor={color} contentFit="contain" cachePolicy="memory" transition={0} recyclingKey={String(first)} style={styles.image} />
      </Animated.View>
      {animated ? (
        <>
          <Animated.View style={[styles.frame, box, secondStyle]}>
            <Image
              source={second}
              tintColor={color}
              contentFit="contain"
              cachePolicy="memory"
              transition={0}
              recyclingKey={String(second)}
              style={styles.image}
              onLoad={() => markLoaded('second')}
            />
          </Animated.View>
          <Animated.View style={[styles.frame, box, thirdStyle]}>
            <Image
              source={third}
              tintColor={color}
              contentFit="contain"
              cachePolicy="memory"
              transition={0}
              recyclingKey={String(third)}
              style={styles.image}
              onLoad={() => markLoaded('third')}
            />
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { position: 'absolute' },
  image: { width: '100%', height: '100%' },
});
