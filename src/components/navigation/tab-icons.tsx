import React from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type TabIconName = 'home' | 'routines' | 'workout' | 'exercises' | 'profile';

export function TabIcon({ name, color, size = 24, strokeWidth = 1.9 }: { name: TabIconName; color: ColorValue; size?: number; strokeWidth?: number }) {
  const p = { stroke: color as string, strokeWidth, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 11 12 4l8 7v9H4z" {...p} />
          <Path d="M9 20V12h6v8" {...p} />
        </Svg>
      );
    case 'routines':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x={4} y={5} width={16} height={14} rx={2} {...p} />
          <Path d="M8 10h8M8 14h5" {...p} />
          <Path d="M12 5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v2" {...p} />
        </Svg>
      );
    case 'workout':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M2 12h20" {...p} />
          <Rect x={5} y={7} width={3} height={10} rx={1} {...p} />
          <Rect x={16} y={7} width={3} height={10} rx={1} {...p} />
          <Rect x={2} y={9} width={2} height={6} rx={1} {...p} />
          <Rect x={20} y={9} width={2} height={6} rx={1} {...p} />
        </Svg>
      );
    case 'exercises':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 5a2 2 0 0 1 2-2h6v18H6a2 2 0 0 0-2 2V5z" {...p} />
          <Path d="M12 3h6a2 2 0 0 1 2 2v18a2 2 0 0 0-2-2h-6V3z" {...p} />
        </Svg>
      );
    case 'profile':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={8} r={4} {...p} />
          <Path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" {...p} />
        </Svg>
      );
  }
}
