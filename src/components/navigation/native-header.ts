import { Platform } from 'react-native';

import type { ColorScheme } from '@/theme/tokens';

/**
 * iOS 26 draws the scroll-edge effect under a transparent header itself;
 * adding `headerBlurEffect` on top double-blurs the chrome and RNScreens
 * warns about it on every screen. Older iOS still needs the blur for the
 * transparent header to read as chrome. One helper so the nine stacks agree.
 */
const IOS_MAJOR = Platform.OS === 'ios' ? parseInt(String(Platform.Version), 10) : 0;
export const HEADER_BLUR_NEEDED = Platform.OS === 'ios' && IOS_MAJOR > 0 && IOS_MAJOR < 26;

export function headerBlur(scheme: ColorScheme): { headerBlurEffect?: 'systemChromeMaterialDark' | 'systemChromeMaterialLight' } {
  if (!HEADER_BLUR_NEEDED) return {};
  return { headerBlurEffect: scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight' };
}
