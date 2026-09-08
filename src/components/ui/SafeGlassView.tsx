import React, { type ComponentType } from 'react';
import { Platform, View } from 'react-native';
import type { GlassViewProps } from 'expo-glass-effect';

import { reportMissingNativeModule } from '@/lib/native-modules';

type GlassViewComponent = ComponentType<GlassViewProps>;

/**
 * Liquid-glass view resolved once at import time: `GlassView` when the device
 * runs iOS 26+ with Liquid Glass and the dev client ships `ExpoGlassEffect`,
 * `null` otherwise (older iOS, Android, or a dev client that predates the
 * module — `requireNativeViewManager` throws there, so the require is lazy
 * and caught). Callers branch on `hasLiquidGlass` to draw their own fallback
 * chrome instead of a transparent box.
 */
function loadGlassView(): GlassViewComponent | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-glass-effect') as { GlassView?: unknown; isLiquidGlassAvailable?: () => boolean };
    if (typeof mod.isLiquidGlassAvailable !== 'function' || !mod.isLiquidGlassAvailable()) return null;
    return typeof mod.GlassView === 'function' ? (mod.GlassView as GlassViewComponent) : null;
  } catch {
    reportMissingNativeModule('expo-glass-effect');
    return null;
  }
}

const ResolvedGlassView: GlassViewComponent | null = loadGlassView();

/** True when `SafeGlassView` renders real Liquid Glass (iOS 26+). */
export const hasLiquidGlass = ResolvedGlassView !== null;

/**
 * `GlassView` that degrades to a plain view when Liquid Glass is unavailable.
 * Same props; the caller draws its own fallback surface (border, veil) when
 * `hasLiquidGlass` is false, so the fallback only loses the glass, never the
 * content. Never throws.
 */
export function SafeGlassView(props: GlassViewProps) {
  if (ResolvedGlassView) return <ResolvedGlassView {...props} />;
  const { style, children } = props;
  return <View style={style}>{children}</View>;
}
