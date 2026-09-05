// App-wide background (J-001 → K-013): one still image behind the whole app.
// Dark: Higgsfield wash in the PRSET palette, darkened for the dark theme;
// light: Higgsfield pale wash. Mounted once at the root (under a transparent
// navigation theme, J-008) and again as the first child of layers that
// present on their own (native modals, the workout overlay). No animation —
// the user asked for a static ground (K-013).

import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import appDark from '@/assets/backgrounds/app-dark.jpg';
import appLight from '@/assets/backgrounds/app-light.jpg';
import { useTheme } from '@/theme/ThemeProvider';

export function AppBackground() {
  const { scheme } = useTheme();
  return (
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      <Image source={scheme === 'light' ? appLight : appDark} contentFit="cover" cachePolicy="memory" style={StyleSheet.absoluteFill} />
    </View>
  );
}
