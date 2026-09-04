// Lava nappe (H-006): the board's glowing background — four soft blurred
// colour blobs drifting very slowly behind the top of the screen, fading out
// towards the content. Drawn once on the GPU (one Skia Canvas, one blur);
// drift runs on the UI thread via Reanimated shared values passed straight to
// Skia, so there is no React re-render per frame. Static under Reduce Motion.

import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Blur, Canvas, Circle, Group, LinearGradient, Mask, Rect, vec } from '@shopify/react-native-skia';
import { useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming, ReduceMotion } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { EASE_IN_OUT } from '@/theme/motion';
import { GLOW, GLOW_MASK, GLOW_SURFACE } from '@/theme/tokens';

interface BlobDef {
  color: string;
  /** Base centre as a fraction of (W, H), plus drift endpoints from the board keyframes prsetLavaA…D. */
  r: number;
  bx: number;
  by: number;
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  /** Loop duration in ms (board: very slow, 78 000–112 000). */
  duration: number;
}

const BLOBS: readonly BlobDef[] = [
  { color: GLOW.lavaPink, r: 180, bx: 0.3, by: 0.3, fx: 0.16, fy: 0.2, tx: -0.1, ty: 0.38, duration: 78000 },
  { color: GLOW.lavaRose, r: 200, bx: 0.72, by: 0.28, fx: -0.2, fy: 0.26, tx: 0.14, ty: 0.46, duration: 92000 },
  { color: GLOW.lavaPeriwinkle, r: 150, bx: 0.48, by: 0.4, fx: 0.18, fy: -0.16, tx: -0.14, ty: 0.1, duration: 104000 },
  { color: GLOW.lavaTeal, r: 140, bx: 0.8, by: 0.55, fx: 0, fy: 0, tx: -0.16, ty: -0.22, duration: 112000 },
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
  return <Circle cx={cx} cy={cy} r={def.r} color={def.color} opacity={opacity} />;
}

export function GlowBackground() {
  const { scheme } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const h = GLOW_SURFACE.height;
  const opacity = scheme === 'light' ? GLOW_SURFACE.opacityLight : GLOW_SURFACE.opacityDark;
  return (
    <View pointerEvents="none" aria-hidden style={styles.host}>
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
