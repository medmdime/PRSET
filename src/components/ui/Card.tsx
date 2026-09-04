import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';

import { useTheme } from '@/theme/ThemeProvider';
import { CHROME_CARD, radius, space } from '@/theme/tokens';

export interface CardProps extends ViewProps {
  /** 1 = card/field veil (default) · 2 = sheet veil */
  level?: 1 | 2;
  padded?: boolean;
  /**
   * `opaque` (default) = the `s1`/`s2` veil, used everywhere. `chrome`
   * (H-018) = the board's translucent chrome over the glow: a static
   * `BlurView` (intensity 22) under the themed `chrome` fill + hairline, so
   * the nappe shows through. Only on glow screens, above the fold (≤ ~6
   * BlurViews per screen — lists pass chrome to the first 3 rows only).
   */
  material?: 'opaque' | 'chrome';
}

/**
 * A surface. In dark: a white veil + hairline (no shadow — invisible on black).
 * In light: white + soft shadow, hairline kept for structure. `chrome` swaps
 * the veil for the blurred translucent board material on glow screens.
 */
export function Card({ level = 1, padded = true, material = 'opaque', style, children, ...rest }: CardProps) {
  const { c, scheme, a11y } = useTheme();
  const chrome = material === 'chrome';
  // reduceTransparency (T-111): chrome becomes the opaque bg, no blur.
  const solid = chrome && a11y.reduceTransparency;
  return (
    <View
      {...rest}
      style={[
        styles.base,
        chrome
          ? { backgroundColor: solid ? c.chrome : 'transparent', borderColor: c.line, padding: padded ? space.lg : 0 }
          : { backgroundColor: level === 1 ? c.s1 : c.s2, borderColor: c.line, padding: padded ? space.lg : 0 },
        scheme === 'light' && !chrome ? [styles.lightShadow, { shadowColor: c.t1 }] : null,
        style,
      ]}
    >
      {chrome && !solid ? <BlurView intensity={CHROME_CARD.blur} tint={scheme === 'light' ? 'light' : 'dark'} style={StyleSheet.absoluteFill} /> : null}
      {chrome && !solid ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.chrome }]} /> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.card, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  lightShadow: { shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
});
