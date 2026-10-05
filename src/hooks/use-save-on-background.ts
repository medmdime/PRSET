import { useEffect } from 'react';
import { AppState } from 'react-native';

import { flushPendingSetWrites } from '@/store/active-workout';

/**
 * Values typed in a set reach the database 300 ms after the last key. When the
 * app leaves the foreground that wait is skipped, so nothing typed is lost if
 * the system stops the app afterwards.
 *
 * Mounted once at the root. It lives here, not in the workout store, because
 * the store must not load `react-native`: doing it lazily with `import()`
 * evaluates every export of the package, including modules that are not in
 * the app binary, and that is a fatal error on device.
 */
export function useSaveOnBackground(): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void flushPendingSetWrites();
    });
    return () => subscription.remove();
  }, []);
}
