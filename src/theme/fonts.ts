import { useFonts } from 'expo-font';

import CabinetGroteskMedium from '@/assets/fonts/CabinetGrotesk-Medium.ttf';
import InterBold from '@/assets/fonts/Inter-Bold.ttf';
import InterExtraBold from '@/assets/fonts/Inter-ExtraBold.ttf';
import InterMedium from '@/assets/fonts/Inter-Medium.ttf';
import InterRegular from '@/assets/fonts/Inter-Regular.ttf';
import InterSemiBold from '@/assets/fonts/Inter-SemiBold.ttf';

export const FONT_MAP = {
  Inter: InterRegular,
  'Inter-Medium': InterMedium,
  'Inter-SemiBold': InterSemiBold,
  'Inter-Bold': InterBold,
  'Inter-ExtraBold': InterExtraBold,
  'CabinetGrotesk-Medium': CabinetGroteskMedium,
} as const;

/** true once every family in FONT_MAP is available (or failed — never block forever). */
export function useAppFonts(): { ready: boolean; error: Error | null } {
  const [loaded, error] = useFonts(FONT_MAP);
  return { ready: loaded || !!error, error: error ?? null };
}
