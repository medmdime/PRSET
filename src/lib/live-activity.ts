// Stable entry point for the rest-timer Live Activity (H-010).
//
// The T-114 mirror layer lives in `src/integrations/live-activity/`; this
// facade is what app code imports. `isLiveActivityNativeSupported` is the full
// "when `isSupported()`" gate: OS version (T-114 bridge) + module presence +
// the native `isSupported()` check (iOS 16.2+,
// `ActivityAuthorizationInfo().areActivitiesEnabled`).

import { loadPrsetLiveActivity } from '../../modules/prset-live-activity/src/index';
import { isLiveActivitySupported } from '@/integrations/live-activity/bridge';
import { isNativeModuleAvailable } from '@/integrations/live-activity/native';

export { getTimerSurface } from '@/integrations/live-activity/select';
export { createIosSurface, createManagedIosSurface } from '@/integrations/live-activity/ios';
export {
  createNativeSurface,
  isFreshWidgetAction,
  isNativeModuleAvailable,
  parseWidgetAction,
  selectSurfaceKind,
} from '@/integrations/live-activity/native';
export { useWidgetActions } from '@/integrations/live-activity/use-widget-actions';
export { loadPrsetLiveActivity };

/** True only where the rest timer can drive a real Live Activity. */
export async function isLiveActivityNativeSupported(
  platform: { OS: string; Version: number | string } = { OS: 'ios', Version: '17.0' },
): Promise<boolean> {
  if (!isLiveActivitySupported(platform)) return false;
  const mod = await loadPrsetLiveActivity();
  if (!isNativeModuleAvailable(mod)) return false;
  try {
    return await mod.isSupported();
  } catch {
    return false;
  }
}
