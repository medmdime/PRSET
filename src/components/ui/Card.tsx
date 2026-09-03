import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export interface CardProps extends ViewProps {
  /** 1 = card/field veil (default) · 2 = sheet veil */
  level?: 1 | 2;
  padded?: boolean;
}

/**
 * A surface. In dark: a white veil + hairline (no shadow — invisible on black).
 * In light: white + soft shadow, hairline kept for structure.
 */
export function Card({ level = 1, padded = true, style, ...rest }: CardProps) {
  const { c, scheme } = useTheme();
  return (
    <View
      {...rest}
      style={[
        styles.base,
        { backgroundColor: level === 1 ? c.s1 : c.s2, borderColor: c.line, padding: padded ? space.lg : 0 },
        scheme === 'light' ? [styles.lightShadow, { shadowColor: c.t1 }] : null,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.card, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  lightShadow: { shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
});
