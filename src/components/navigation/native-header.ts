import { Platform } from 'react-native';

import i18n from '@/i18n';
import { fonts, type ColorScheme, type Palette } from '@/theme/tokens';

/**
 * iOS 26 draws the scroll-edge effect under a transparent header itself;
 * adding `headerBlurEffect` on top double-blurs the chrome and RNScreens
 * warns about it on every screen. Older iOS still needs the blur for the
 * transparent header to read as chrome. One helper so the nine stacks agree.
 */
export const IOS_MAJOR = Platform.OS === 'ios' ? parseInt(String(Platform.Version), 10) : 0;
export const HEADER_BLUR_NEEDED = Platform.OS === 'ios' && IOS_MAJOR > 0 && IOS_MAJOR < 26;

/** True where the native header is transparent and drawn over the content (iOS). */
export const HEADER_OVERLAYS_CONTENT = Platform.OS === 'ios';

/**
 * First iOS major whose native header draws liquid-glass bubbles around
 * header buttons (I-009), and the first with the `prominent` bar button
 * style. Header buttons are the system's own items there: see
 * `headerActions` in `./header-actions`.
 */
export const HEADER_GLASS_IOS_MAJOR = 26;

export function headerBlur(scheme: ColorScheme): { headerBlurEffect?: 'systemChromeMaterialDark' | 'systemChromeMaterialLight' } {
  if (!HEADER_BLUR_NEEDED) return {};
  return { headerBlurEffect: scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight' };
}

/**
 * Shared stack `screenOptions` (I-009): blurred transparent chrome, `t1`
 * tint, chevron-only back, large display title collapsing to the compact
 * display title (Cabinet Grotesk in both sizes — the family ships Medium
 * only, which is the semibold-equivalent weight). Every stack spreads this
 * so the nine layouts stop duplicating the options.
 */
export function nativeHeaderOptions(c: Palette, scheme: ColorScheme) {
  return {
    // iOS lets content scroll under a transparent header and insets scroll
    // views by itself. Android has no such inset: a transparent header there
    // sits on top of the first rows, so it gets an opaque bar and the content
    // simply starts below it.
    headerTransparent: HEADER_OVERLAYS_CONTENT,
    ...(HEADER_OVERLAYS_CONTENT ? {} : { headerStyle: { backgroundColor: c.bg } }),
    ...headerBlur(scheme),
    headerTintColor: c.t1,
    headerBackButtonDisplayMode: 'minimal' as const,
    // I-016: display mode stays `minimal` (chevron only, nothing drawn) but
    // VoiceOver reads « Retour » instead of the raw route name ("(tabs)").
    headerBackTitle: i18n.t('common.back'),
    headerLargeTitle: true,
    headerLargeTitleStyle: { fontFamily: fonts.display, fontSize: 34 },
    headerTitleStyle: { fontFamily: fonts.display, fontSize: 17 },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: c.bg },
  };
}
