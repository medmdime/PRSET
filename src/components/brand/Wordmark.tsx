// PRSET wordmark (spec 11 §11.1, ticket T-112 §4): "PRSET" in tight tracking
// (-0.06em), Cabinet Grotesk. When fonts are not loaded yet, expo-font has
// not registered the family and React Native falls back to the system font —
// no code needed for the degraded case.

import React from 'react';
import type { TextStyle } from 'react-native';

import { Text } from '@/components/ui/Text';
import { fonts } from '@/theme/tokens';

export interface WordmarkProps {
  /** Font size in pt (default 34, the board screen-title size). */
  size?: number;
  /** Overrides the theme text colour (the share image forces dark-register white). */
  color?: string;
  style?: TextStyle;
}

export function Wordmark({ size = 34, color, style }: WordmarkProps) {
  return (
    <Text
      variant="display"
      accessibilityRole="header"
      style={[
        {
          fontSize: size,
          lineHeight: Math.round(size * 1.05),
          letterSpacing: -0.06 * size,
          fontFamily: fonts.display,
          textTransform: 'uppercase',
        },
        color ? { color } : null,
        style,
      ]}
    >
      PRSET
    </Text>
  );
}
