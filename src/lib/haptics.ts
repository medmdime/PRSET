// Haptic vocabulary (spec 11.8). Call on the SAME frame as the visual change.
//   validate a set → light · timer end → medium · PR slam → success
//   destructive → rigid · numeric keyboard tick → selection

import * as Haptics from 'expo-haptics';

import { reportMissingNativeModule } from './native-modules';

const isUnavailable = (e: unknown): boolean =>
  typeof e === 'object' && e !== null && (e as { code?: unknown }).code === 'ERR_UNAVAILABLE';

// expo-haptics rejects with `ERR_UNAVAILABLE` where the native module is
// missing (K-005): swallow it like any other haptics failure, but record the
// module so the dev banner can name it. Never throws.
const safe = (p: Promise<void>): Promise<void> =>
  p.catch((e: unknown) => {
    if (isUnavailable(e)) reportMissingNativeModule('expo-haptics');
  });

export const haptics = {
  light: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  rigid: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)),
  success: () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  selection: () => safe(Haptics.selectionAsync()),
};
