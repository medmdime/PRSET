import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { useSettings } from '@/store/settings';

import { type ColorScheme, palette, type Palette, radius, space, type } from './tokens';

export interface Theme {
  scheme: ColorScheme;
  c: Palette;
  type: typeof type;
  radius: typeof radius;
  space: typeof space;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const setting = useSettings((s) => s.theme);
  const system = useColorScheme();
  const scheme: ColorScheme = setting === 'system' ? (system === 'light' ? 'light' : 'dark') : setting;
  const value = useMemo<Theme>(() => ({ scheme, c: palette(scheme), type, radius, space }), [scheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Access the current palette and type scale. Dark is the default register. */
export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme must be used inside <ThemeProvider>');
  return t;
}
