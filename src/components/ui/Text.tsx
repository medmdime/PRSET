import React from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import type { Palette, type } from '@/theme/tokens';

export type TextVariant = keyof typeof type;
export type TextTone = 't1' | 't2' | 't3' | 't4' | 't5' | 'success' | 'warm' | 'fail' | 'drop' | 'nav' | 'ink';

export interface TextProps extends RNTextProps {
  /** type scale role (src/theme/tokens.ts › type) — default 'body' */
  variant?: TextVariant;
  /** colour role — default 't1' */
  tone?: TextTone;
  /** shortcut for tabular numerals on any variant */
  tabular?: boolean;
  align?: TextStyle['textAlign'];
}

/** Text follows the system font size up to this factor (large text stays inside fixed-height controls). */
export const MAX_FONT_SCALE = 1.3;

/**
 * The only way to render text. Picks family/size/tracking from the type scale
 * and colour from the palette, so screens never hard-code either.
 */
export function Text({ variant = 'body', tone = 't1', tabular, align, style, ...rest }: TextProps) {
  const { c, type: scale } = useTheme();
  const color = c[tone as keyof Palette];
  return (
    <RNText
      {...rest}
      allowFontScaling
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      style={[scale[variant] as TextStyle, { color, textAlign: align }, tabular ? { fontVariant: ['tabular-nums'] } : null, style]}
    />
  );
}
