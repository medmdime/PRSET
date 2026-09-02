// Haptic vocabulary (spec 11.8). Call on the SAME frame as the visual change.
//   validate a set → light · timer end → medium · PR slam → success
//   destructive → rigid · numeric keyboard tick → selection

import * as Haptics from 'expo-haptics';

const safe = (p: Promise<void>) => p.catch(() => undefined);

export const haptics = {
  light: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  rigid: () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)),
  success: () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  selection: () => safe(Haptics.selectionAsync()),
};
