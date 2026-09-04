import React from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { DARK } from '@/theme/tokens';

/**
 * Celebration / thanks disc. H-002: monochrome — the ink/paper action surface
 * with a punch-out of the ground, no warm accent. `onDark` pins the dark
 * palette for grounds that are always black (celebration, T-111 decision).
 */
export function GoldDisc({ size = 180, onDark = false }: { size?: number; onDark?: boolean }) {
  const { c } = useTheme();
  const fill = onDark ? DARK.primary : c.primary;
  const hole = onDark ? DARK.bg : c.bg;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.3, height: size * 0.3, borderRadius: size * 0.15, backgroundColor: hole }} />
    </View>
  );
}
