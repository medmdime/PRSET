import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';

/** Height over which the page dissolves into the dock's ground. */
const FADE_PT = space.xl;

interface ExerciseCtaDockProps {
  title: string;
  accessibilityLabel?: string;
  onPress: () => void;
}

/**
 * Bottom action of the exercise page: the kit's primary large `Button` (the
 * same rounded rectangle as « Démarrer une séance vide » on the Séance tab),
 * full width inside the screen margins, `space.lg` above the bottom safe
 * inset (I-005).
 *
 * It stands on an opaque `c.bg` ground that runs to the bottom edge, with a
 * short fade above it, so the page never shows through or around the button
 * (the tab bar's treatment). Touches pass through everywhere except on the
 * button itself.
 */
export function ExerciseCtaDock({ title, accessibilityLabel, onPress }: ExerciseCtaDockProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.dock} pointerEvents="box-none">
      <View style={styles.fade} pointerEvents="none">
        <Svg width="100%" height={FADE_PT}>
          <Defs>
            <LinearGradient id="exerciseCtaFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.bg} stopOpacity={0} />
              <Stop offset="1" stopColor={c.bg} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height={FADE_PT} fill="url(#exerciseCtaFade)" />
        </Svg>
      </View>
      <View style={[styles.ground, { backgroundColor: c.bg, paddingBottom: insets.bottom + space.lg }]} pointerEvents="box-none">
        <Button title={title} accessibilityLabel={accessibilityLabel} variant="primary" size="lg" onPress={onPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 10 },
  fade: { height: FADE_PT },
  ground: { paddingHorizontal: screenMargin },
});
