import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Appearance, StyleSheet, useColorScheme } from 'react-native';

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

/** Opacity crossfade length on scheme change (screen spec 08 S4: theme fade 250 ms). */
const CROSSFADE_MS = 250;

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

  // Native controls (tab bar, header buttons, sheets, menus, alerts) take
  // their look from the interface style of the app, not from our tokens. A
  // theme forced in the settings must force them too, or a dark app would
  // sit under a light tab bar; "system" hands the choice back to the OS.
  useEffect(() => {
    Appearance.setColorScheme(setting === 'system' ? 'unspecified' : setting);
  }, [setting]);

  const scheme: ColorScheme = setting === 'system' ? (system === 'light' ? 'light' : 'dark') : setting;
  // 250 ms opacity crossfade on scheme change (screen spec 08 S4); instant
  // when Reduce Motion is on. `Animated.timing` on opacity only (STACK §3).
  const [opacity] = useState(() => new Animated.Value(1));
  const prevScheme = useRef(scheme);
  useEffect(() => {
    if (prevScheme.current === scheme) return;
    prevScheme.current = scheme;
    if (sys.reduceMotion) {
      opacity.setValue(1);
      return;
    }
    opacity.setValue(0);
    const fade = Animated.timing(opacity, { toValue: 1, duration: CROSSFADE_MS, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [scheme, sys.reduceMotion, opacity]);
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
  return (
    <ThemeContext.Provider value={value}>
      <Animated.View style={[styles.fadeFill, { opacity }]}>{children}</Animated.View>
    </ThemeContext.Provider>
  );
}

/** Access the current palette and type scale. Dark is the default register. */
export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme must be used inside <ThemeProvider>');
  return t;
}

const styles = StyleSheet.create({
  fadeFill: { flex: 1 },
});
