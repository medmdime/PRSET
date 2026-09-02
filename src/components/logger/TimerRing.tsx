import React from 'react';
import { View } from 'react-native';
import { Canvas, Circle, Group, Path, Skia } from '@shopify/react-native-skia';

import { BAR_STEEL, PLATES } from '@/theme/tokens';
import { platesRemaining } from '@/domain/timer-ring';

export function TimerRing({ remainingS, totalS, size = 40 }: { remainingS: number; totalS: number; size?: number }) {
  const elapsed = Math.max(0, totalS - remainingS);
  const plates = platesRemaining(elapsed, totalS);
  const radius = size / 2;
  const strokeWidth = 4;
  const innerRadius = radius - strokeWidth * 3;

  const rect = Skia.XYWHRect(strokeWidth / 2, strokeWidth / 2, size - strokeWidth, size - strokeWidth);

  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <Circle cx={radius} cy={radius} r={innerRadius} color={BAR_STEEL} />
        <Group>
          {Array.from({ length: plates }).map((_, i) => {
            const start = -90 + i * 72;
            const path = Skia.Path.Make();
            path.addArc(rect, start, 68);
            return <Path key={i} path={path} style="stroke" strokeWidth={strokeWidth} color={PLATES[i % PLATES.length]!.hex} strokeCap="round" />;
          })}
        </Group>
      </Canvas>
    </View>
  );
}
