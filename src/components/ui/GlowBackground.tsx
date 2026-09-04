// Lava nappe (H-006): the board's glowing background — four soft blurred
// colour blobs drifting very slowly behind the top of the screen, fading out
// towards the content. Drawn once on the GPU (one Skia Canvas, one blur);
// drift runs on the UI thread via Reanimated shared values passed straight to
// Skia, so there is no React re-render per frame. Static under Reduce Motion.

import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Blur, Canvas, Circle, Group, LinearGradient, Mask, RadialGradient, Rect, vec } from '@shopify/react-native-skia';
import { useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming, ReduceMotion } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { EASE_IN_OUT } from '@/theme/motion';
import { GLOW, GLOW_MASK, GLOW_SURFACE, withAlpha } from '@/theme/tokens';

interface BlobDef {
  color: string;
  /** Half the board blob box. */
  r: number;
  /** Board opacity (each `data-lava` blob carries its own, 0.32–0.42). */
  opacity: number;
  /** Base centre as a fraction of (W, H), plus drift endpoints from the board keyframes prsetLavaA…D. */
  bx: number;
  by: number;
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  /** Loop duration in ms (board: very slow, 78 000–112 000). */
  duration: number;
}

// H-023: the four `data-lava` blobs of the board (design/PRSET-Planche.dc.html,
// 393 × 852 screen): radial gradients fading to transparent at 72 % of the
// radius, screen-blended, each at its own low opacity — a soft multi-hue
// nappe, not a spotlight. Centres are mapped onto this 420-pt canvas; the two
// lower blobs sit in the mask's fade so only their upper halo shows.
const BLOBS: readonly BlobDef[] = [
  { color: GLOW.lavaPeriwinkle, r: 215, opacity: 0.42, bx: 0.33, by: 0.23, fx: 0, fy: 0, tx: 0.12, ty: 0.16, duration: 78000 },
  { color: GLOW.lavaPink, r: 195, opacity: 0.37, bx: 1.0, by: 0.55, fx: 0, fy: 0, tx: -0.14, ty: 0.2, duration: 94000 },
  { color: GLOW.lavaTeal, r: 205, opacity: 0.32, bx: 0.38, by: 0.95, fx: 0, fy: 0, tx: 0.14, ty: -0.12, duration: 112000 },
  { color: GLOW.lavaRose, r: 225, opacity: 0.35, bx: 0.9, by: 1.15, fx: 0, fy: 0, tx: -0.12, ty: -0.16, duration: 86000 },
];

/** One drifting blob: its centre is a UI-thread derived value Skia reads directly. */
function GlowBlob({ def, w, h, opacity, staticPose }: { def: BlobDef; w: number; h: number; opacity: number; staticPose: boolean }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    if (staticPose) return;
    progress.set(withRepeat(withTiming(1, { duration: def.duration, easing: EASE_IN_OUT, reduceMotion: ReduceMotion.System }), -1, true));
  }, [progress, def.duration, staticPose]);
  const cx = useDerivedValue(() => w * (def.bx + def.fx + (def.tx - def.fx) * progress.get()), [progress, w]);
  const cy = useDerivedValue(() => h * (def.by + def.fy + (def.ty - def.fy) * progress.get()), [progress, h]);
  const centre = useDerivedValue(() => vec(cx.get(), cy.get()), [cx, cy]);
  return (
    <Circle cx={cx} cy={cy} r={def.r} opacity={opacity * def.opacity} blendMode="screen">
      <RadialGradient c={centre} r={def.r} colors={[def.color, withAlpha(def.color, 0)]} positions={[0, 0.72]} />
    </Circle>
  );
}

/** `style` lets a scroll screen anchor the nappe above its content (see Screen). */
export function GlowBackground({ style }: { style?: StyleProp<ViewStyle> } = {}) {
  const { scheme } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const h = GLOW_SURFACE.height;
  const opacity = scheme === 'light' ? GLOW_SURFACE.opacityLight : GLOW_SURFACE.opacityDark;
  return (
    <View pointerEvents="none" aria-hidden style={[styles.host, style]}>
      <Canvas style={{ width, height: h }}>
        <Mask
          mode="alpha"
          mask={
            <Rect x={0} y={0} width={width} height={h}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, h)}
                colors={[GLOW_MASK.solid, GLOW_MASK.solid, GLOW_MASK.clear]}
                positions={[0, GLOW_SURFACE.maskOpaqueStop, 1]}
              />
            </Rect>
          }
        >
          <Group>
            <Blur blur={GLOW_SURFACE.blur} />
            {BLOBS.map((def) => (
              <GlowBlob key={def.color} def={def} w={width} h={h} opacity={opacity} staticPose={reduceMotion} />
            ))}
          </Group>
        </Mask>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', top: 0, left: 0, right: 0, height: GLOW_SURFACE.height },
});
