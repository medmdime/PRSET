import { useFonts } from 'expo-font';

export const FONT_MAP = {
  Inter: require('@/assets/fonts/Inter-Regular.ttf'),
  'Inter-Medium': require('@/assets/fonts/Inter-Medium.ttf'),
  'Inter-SemiBold': require('@/assets/fonts/Inter-SemiBold.ttf'),
  'Inter-Bold': require('@/assets/fonts/Inter-Bold.ttf'),
  'Inter-ExtraBold': require('@/assets/fonts/Inter-ExtraBold.ttf'),
  'CabinetGrotesk-Medium': require('@/assets/fonts/CabinetGrotesk-Medium.ttf'),
} as const;

/** true once every family in FONT_MAP is available (or failed — never block forever). */
export function useAppFonts(): { ready: boolean; error: Error | null } {
  const [loaded, error] = useFonts(FONT_MAP);
  return { ready: loaded || !!error, error: error ?? null };
}
