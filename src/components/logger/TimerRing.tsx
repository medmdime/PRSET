import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { Canvas, Circle, Group, Path, Skia, type SkRect } from '@shopify/react-native-skia';
import { Easing, ReduceMotion, useDerivedValue, useSharedValue, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';

import { BAR_STEEL, PLATES } from '@/theme/tokens';
import { EASE_OUT, duration } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { platesRemaining, remainingFraction } from '@/domain/timer-ring';

const ARC_COUNT = 5;

/** One plate of the ring. It is drawn up to `progress − index` of its length, so the ring empties plate after plate, continuously. */
function PlateArc({ index, progress, rect, strokeWidth, color }: { index: number; progress: SharedValue<number>; rect: SkRect; strokeWidth: number; color: string }) {
  const end = useDerivedValue(() => Math.min(1, Math.max(0, progress.get() - index)), [index]);
  // A fully trimmed stroke still leaves its round cap: hide the plate once it is gone.
  const opacity = useDerivedValue(() => (progress.get() - index > 0.01 ? 1 : 0), [index]);
  const path = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    b.addArc(rect, -90 + index * 72, 68);
    return b.build();
  }, [rect, index]);
  return <Path path={path} style="stroke" strokeWidth={strokeWidth} color={color} strokeCap="round" start={0} end={end} opacity={opacity} />;
}

/**
 * The rest as a bar loaded with five plates that come off one by one.
 *
 * With `endsAt` (preferred) the ring runs by itself on the UI thread: one
 * linear animation from the share of the rest that is left down to zero, read
 * from the end time. No tick of JavaScript moves it. When the timer is moved
 * (±15 s) the ring goes to its new place at once and carries on from there;
 * coming back from the background it is read again from the end time.
 *
 * Without `endsAt` it draws `remainingS` of `totalS`, whole plates, each
 * time the caller renders it.
 */
export function TimerRing({ endsAt, remainingS = 0, totalS, size = 40 }: { endsAt?: number; remainingS?: number; totalS: number; size?: number }) {
  const { a11y } = useTheme();
  const reduceMotion = a11y.reduceMotion;
  const strokeWidth = 4;
  const radius = size / 2;
  const innerRadius = radius - strokeWidth * 3;
  const rect = useMemo(() => Skia.XYWHRect(strokeWidth / 2, strokeWidth / 2, size - strokeWidth, size - strokeWidth), [size]);

  const progress = useSharedValue(ARC_COUNT);
  const drawn = useRef(false);
  // Bumped when the app comes back to the foreground: the animation is started again from the end time.
  const [resumed, setResumed] = useState(0);
  useEffect(() => {
    if (endsAt == null) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setResumed((n) => n + 1);
    });
    return () => sub.remove();
  }, [endsAt]);

  const plates = platesRemaining(Math.max(0, totalS - remainingS), totalS);
  useEffect(() => {
    if (endsAt == null) {
      // Skia values, not touchable: timing is allowed here.
      progress.set(withTiming(plates, { duration: duration.base, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
      return;
    }
    const now = Date.now();
    const leftMs = Math.max(0, endsAt - now);
    const first = !drawn.current;
    drawn.current = true;
    // The depletion is the information itself, not an ornament: it runs under Reduce Motion too.
    const deplete = (ms: number) => withTiming(0, { duration: ms, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
    const settle = first || reduceMotion ? 0 : Math.min(duration.fast, leftMs);
    if (settle === 0) {
      progress.set(ARC_COUNT * remainingFraction(endsAt, totalS, now));
      progress.set(deplete(leftMs));
      return;
    }
    // Moved while running: a short, eased move to where the ring will be at the end of that move, then on at its new speed.
    const target = ARC_COUNT * remainingFraction(endsAt, totalS, now + settle);
    progress.set(withSequence(withTiming(target, { duration: settle, easing: EASE_OUT, reduceMotion: ReduceMotion.Never }), deplete(leftMs - settle)));
  }, [endsAt, totalS, plates, resumed, reduceMotion, progress]);

  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <Circle cx={radius} cy={radius} r={innerRadius} color={BAR_STEEL} />
        <Group>
          {Array.from({ length: ARC_COUNT }).map((_, i) => (
            <PlateArc key={i} index={i} progress={progress} rect={rect} strokeWidth={strokeWidth} color={PLATES[i % PLATES.length]!.hex} />
          ))}
        </Group>
      </Canvas>
    </View>
  );
}
