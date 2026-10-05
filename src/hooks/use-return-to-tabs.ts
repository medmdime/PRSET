import { useNavigationContainerRef } from 'expo-router';
import { useCallback } from 'react';

import { stackAboveTabs } from '@/lib/nav-state';

/**
 * Closes everything opened above the tabs: the root stack goes back to its
 * first route. Returns true when something was closed.
 *
 * `router.dismissAll()` is not that: it pops the *focused* stack, whichever it
 * is. Since the session is a sheet inside the tabs and no longer a route
 * (M-020), the logger stack holds a single screen, so `dismissAll()` followed
 * by `replace()` closed the summary and then replaced the tabs themselves with
 * the next screen — leaving a page with nothing under it and no way back. And
 * called from the tabs, with nothing above, it is an action no navigator handles.
 *
 * `then` is what opens next (the saved workout, the hub). When a modal was
 * closed it runs once that modal has left the screen: UIKit cannot dismiss one
 * modal and present another in the same pass — the new one came up over the old
 * one, which was still there when the new one was closed (seen on the
 * simulator: closing the saved workout landed back on the celebration).
 */
export const MODAL_DISMISS_MS = 450;

export function useReturnToTabs(): (then?: () => void) => boolean {
  const navigationRef = useNavigationContainerRef();
  return useCallback((then?: () => void) => {
    const stack = navigationRef.isReady() ? stackAboveTabs(navigationRef.getRootState()) : undefined;
    if (!stack || stack.routes.length <= 1) {
      then?.();
      return false;
    }
    navigationRef.dispatch({ type: 'POP_TO_TOP', target: stack.key });
    if (then) setTimeout(then, MODAL_DISMISS_MS);
    return true;
  }, [navigationRef]);
}
