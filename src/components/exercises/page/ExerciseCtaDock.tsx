import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, screenMargin, shadows, space } from '@/theme/tokens';

const FADE_PT = 48;

interface ExerciseCtaDockProps {
  title: string;
  accessibilityLabel?: string;
  onPress: () => void;
}

/**
 * Floating bottom CTA of the exercise page (I-005): `space.lg` above the
 * bottom safe inset, full width minus the screen margins, pill, raised.
 * A 48-pt fade from transparent to `c.bg` sits under the button so scrolled
 * content dissolves instead of clipping. Touches pass through everywhere
 * except on the button itself.
 */
export function ExerciseCtaDock({ title, accessibilityLabel, onPress }: ExerciseCtaDockProps) {
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.dock, { bottom: insets.bottom + space.lg }]} pointerEvents="box-none">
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
      <Button
        title={title}
        accessibilityLabel={accessibilityLabel}
        variant="primary"
        size="lg"
        onPress={onPress}
        style={[styles.cta, scheme === 'dark' ? { boxShadow: shadows.tabDisc } : null]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { position: 'absolute', left: screenMargin, right: screenMargin, zIndex: 10 },
  fade: { height: FADE_PT },
  cta: { borderRadius: radius.pill },
});
