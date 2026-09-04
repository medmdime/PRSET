import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Circle, Group, Path, Skia, type SkRect } from '@shopify/react-native-skia';
import { useDerivedValue, useSharedValue, withTiming, ReduceMotion } from 'react-native-reanimated';

import { BAR_STEEL, PLATES } from '@/theme/tokens';
import { EASE_OUT, duration } from '@/theme/motion';
import { platesRemaining } from '@/domain/timer-ring';

const ARC_COUNT = 5;

function PlateArc({ index, progress, rect, strokeWidth, color }: { index: number; progress: ReturnType<typeof useSharedValue<number>>; rect: SkRect; strokeWidth: number; color: string }) {
  const opacity = useDerivedValue(() => (progress.get() > index ? 1 : 0), [index]);
  const path = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    b.addArc(rect, -90 + index * 72, 68);
    return b.build();
  }, [rect, index]);
  return <Path path={path} style="stroke" strokeWidth={strokeWidth} color={color} strokeCap="round" opacity={opacity} />;
}

export function TimerRing({ remainingS, totalS, size = 40 }: { remainingS: number; totalS: number; size?: number }) {
  const strokeWidth = 4;
  const radius = size / 2;
  const innerRadius = radius - strokeWidth * 3;
  const rect = useMemo(() => Skia.XYWHRect(strokeWidth / 2, strokeWidth / 2, size - strokeWidth, size - strokeWidth), [size]);

  const elapsed = Math.max(0, totalS - remainingS);
  const plates = platesRemaining(elapsed, totalS);
  // Skia values, not touchable: timing is allowed here. The plate arcs unload
  // one by one as time passes instead of popping discretely.
  const progress = useSharedValue(ARC_COUNT);
  useEffect(() => {
    progress.set(withTiming(plates, { duration: duration.base, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
  }, [plates, progress]);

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
