// Buy Me a Coffee link visibility (T-091).
//
// The in-app tiers go through RevenueCat IAP (review-safe). The external BMC
// link is kept behind a per-platform flag: if App Review objects to it
// (guideline 3.1.1 / 3.2.2), flip `ios` to false and ship — the IAP tiers
// alone are review-safe.

import { Platform } from 'react-native';

export const SHOW_EXTERNAL_DONATION_LINK: Record<'ios' | 'android', boolean> = {
  ios: true,
  android: true,
};

/** True when the BMC link may be rendered on this platform. */
export function showExternalDonationLink(): boolean {
  const os = Platform.OS;
  if (os === 'ios' || os === 'android') return SHOW_EXTERNAL_DONATION_LINK[os];
  return false;
}
