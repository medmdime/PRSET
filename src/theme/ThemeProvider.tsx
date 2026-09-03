import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';

import { useSettings } from '@/store/settings';

import { derivePalette } from './derive';
import { type ColorScheme, palette, type Palette, radius, space, type } from './tokens';

/** Accessibility state: system value OR the manual settings override (T-111). */
export interface ThemeA11y {
  reduceTransparency: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
}

export interface Theme {
  scheme: ColorScheme;
  c: Palette;
  type: typeof type;
  radius: typeof radius;
  space: typeof space;
  a11y: ThemeA11y;
}

const ThemeContext = createContext<Theme | null>(null);

function querySystemA11y(): Promise<ThemeA11y> {
  const reduceTransparency =
    typeof AccessibilityInfo.isReduceTransparencyEnabled === 'function'
      ? AccessibilityInfo.isReduceTransparencyEnabled().catch(() => false)
      : Promise.resolve(false);
  const reduceMotion = AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
  const contrast =
    typeof AccessibilityInfo.isHighTextContrastEnabled === 'function'
      ? AccessibilityInfo.isHighTextContrastEnabled().catch(() => false)
      : Promise.resolve(false);
  const bold =
    typeof AccessibilityInfo.isBoldTextEnabled === 'function'
      ? AccessibilityInfo.isBoldTextEnabled().catch(() => false)
      : Promise.resolve(false);
  return Promise.all([reduceTransparency, reduceMotion, contrast, bold]).then(([t, m, c, b]) => ({
    reduceTransparency: t,
    reduceMotion: m,
    highContrast: c || b,
  }));
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const setting = useSettings((s) => s.theme);
  const overrideContrast = useSettings((s) => s.a11yHighContrast);
  const overrideTransparency = useSettings((s) => s.a11yReduceTransparency);
  const system = useColorScheme();
  const [sys, setSys] = useState<ThemeA11y>({ reduceTransparency: false, reduceMotion: false, highContrast: false });

  useEffect(() => {
    let live = true;
    void querySystemA11y().then((v) => {
      if (live) setSys(v);
    });
    const refresh = () => {
      void querySystemA11y().then((v) => {
        if (live) setSys(v);
      });
    };
    const subs = [
      AccessibilityInfo.addEventListener('reduceTransparencyChanged', (v: boolean) => {
        if (live) setSys((s) => ({ ...s, reduceTransparency: v }));
      }),
      AccessibilityInfo.addEventListener('reduceMotionChanged', (v: boolean) => {
        if (live) setSys((s) => ({ ...s, reduceMotion: v }));
      }),
      // Contrast comes from two OS sources (Android high-text-contrast, iOS
      // bold text): re-query both so turning either off clears the flag.
      AccessibilityInfo.addEventListener('highTextContrastChanged', refresh),
      AccessibilityInfo.addEventListener('boldTextChanged', refresh),
    ];
    return () => {
      live = false;
      for (const sub of subs) sub.remove();
    };
  }, []);

  const scheme: ColorScheme = setting === 'system' ? (system === 'light' ? 'light' : 'dark') : setting;
  const value = useMemo<Theme>(() => {
    const a11y: ThemeA11y = {
      reduceTransparency: sys.reduceTransparency || overrideTransparency,
      reduceMotion: sys.reduceMotion,
      highContrast: sys.highContrast || overrideContrast,
    };
    const base = palette(scheme);
    const derived =
      a11y.reduceTransparency || a11y.highContrast
        ? derivePalette(scheme, { highContrast: a11y.highContrast, reduceTransparency: a11y.reduceTransparency })
        : { ...base };
    return { scheme, c: derived, type, radius, space, a11y };
  }, [scheme, sys, overrideContrast, overrideTransparency]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Access the current palette and type scale. Dark is the default register. */
export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme must be used inside <ThemeProvider>');
  return t;
}
