import React, { type ComponentType } from 'react';
import { View } from 'react-native';
import type { BlurViewProps } from 'expo-blur';

import { reportMissingNativeModule } from '@/lib/native-modules';

type BlurViewComponent = ComponentType<BlurViewProps>;

/** undefined = not attempted yet; null = unavailable (fallback to a plain view). */
let resolved: BlurViewComponent | null | undefined;

function loadBlurView(): BlurViewComponent | null {
  if (resolved !== undefined) return resolved;
  try {
    // expo-blur binds its native view manager at import time
    // (`requireNativeViewManager('ExpoBlur')` throws `Cannot find native
    // module` when the dev client predates it), so require it lazily here
    // where the throw can be caught instead of crashing the importer.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-blur') as { BlurView?: unknown };
    resolved = typeof mod.BlurView === 'function' ? (mod.BlurView as BlurViewComponent) : null;
  } catch {
    resolved = null;
  }
  if (resolved === null) reportMissingNativeModule('expo-blur');
  return resolved;
}

/**
 * K-005: `BlurView` that degrades to a plain view when the dev client lacks
 * the native `ExpoBlur` view manager. Same props; the caller already layers
 * its own opaque surface, so the fallback only loses the blur, never the
 * content. Never throws. Resolved once at import time (inside try/catch), so
 * no component is created during render.
 */
const ResolvedBlurView: BlurViewComponent | null = loadBlurView();

export function SafeBlurView(props: BlurViewProps) {
  if (ResolvedBlurView) return <ResolvedBlurView {...props} />;
  const { style, children } = props;
  return <View style={style}>{children}</View>;
}
