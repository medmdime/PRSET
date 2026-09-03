// Immediate local notification (CSV import done, T-071). Bun-safe: no
// static native imports — expo-notifications loads lazily, and without the
// native module (bun tests) this is a no-op that never throws.

/** Show a local notification now. Never throws. */
export async function notifyNow(title: string, body: string): Promise<void> {
  try {
    const mod = (await import('expo-notifications')) as typeof import('expo-notifications');
    await mod.scheduleNotificationAsync({ content: { title, body }, trigger: null });
  } catch {
    // No native module (tests) or system refusal: the in-app progress
    // screen already shows the result.
  }
}
