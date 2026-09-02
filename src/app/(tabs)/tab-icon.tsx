import React from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type TabIconName = 'home' | 'routines' | 'workout' | 'exercises' | 'profile';

/** Minimal 24-pt line icons. Replaced by the final icon set in ticket T-006. */
export function TabIcon({ name, color, size = 24 }: { name: TabIconName; color: ColorValue; size?: number; focused?: boolean }) {
  const p = { stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 11 12 4l8 7v9H4z" {...p} />
        </Svg>
      );
    case 'routines':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x={4} y={5} width={16} height={14} rx={2} {...p} />
          <Path d="M8 10h8M8 14h5" {...p} />
        </Svg>
      );
    case 'workout':
      // the loaded bar — the app's signature
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M2 12h20" {...p} />
          <Rect x={5} y={7} width={3} height={10} rx={1} {...p} />
          <Rect x={16} y={7} width={3} height={10} rx={1} {...p} />
        </Svg>
      );
    case 'exercises':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M5 5h14M5 12h14M5 19h14" {...p} />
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
