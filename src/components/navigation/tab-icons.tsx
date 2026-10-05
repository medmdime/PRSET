import React from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

/** The tabs drawn with an icon. Séance is the centre disc (`TabCenterButton`), not an icon. */
export type TabIconName = 'profile' | 'history' | 'exercises' | 'support';

/** The tab icons: 24 pt line drawings in the app's own stroke, tinted by the bar. */
export function TabIcon({ name, color, size = 24, strokeWidth = 1.9 }: { name: TabIconName; color: ColorValue; size?: number; strokeWidth?: number }) {
  const p = { stroke: color as string, strokeWidth, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'profile':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={8} r={4} {...p} />
          <Path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" {...p} />
        </Svg>
      );
    case 'history':
      // A clock running backwards: the arrow of "what was done".
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" {...p} />
          <Path d="M3 4.5v4h4" {...p} />
          <Path d="M12 7.5V12l3 2" {...p} />
        </Svg>
      );
    case 'exercises':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 5a2 2 0 0 1 2-2h6v18H6a2 2 0 0 0-2 2V5z" {...p} />
          <Path d="M12 3h6a2 2 0 0 1 2 2v18a2 2 0 0 0-2-2h-6V3z" {...p} />
        </Svg>
      );
    case 'support':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z" {...p} />
        </Svg>
      );
  }
}
