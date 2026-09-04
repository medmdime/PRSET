// Polls the App Group pending-action key written by the widget +15 s /
// Passer App Intents and applies each tap once through the timer store
// (H-010 §2). Pure parsing/dedupe lives in `native.ts` (unit-tested); this
// hook only wires polling (foreground + interval) to the store.
//
// Mounted once next to `useLiveActivity()` in `src/app/_layout.tsx`.
// No-op unless an activity is live (polling starts on timer `start`, stops
// on `end`/`skip`) and off iOS 16.2+ (Android, old iOS, web): there the
// T-016 local notification stays the behaviour.

import { useEffect, useRef } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { useTimer } from '@/store/timer';
import { loadPrsetLiveActivity } from '../../../modules/prset-live-activity/src/index';

import { isLiveActivitySupported, routeSurfaceAction } from './bridge';
import { isFreshWidgetAction, parseWidgetAction } from './native';

const WIDGET_POLL_MS = 2000;

async function pollOnce(lastAppliedAt: number | null): Promise<number | null> {
  let raw: unknown = null;
  try {
    const mod = await loadPrsetLiveActivity();
    if (mod === null) return lastAppliedAt;
    raw = await mod.takeWidgetAction();
  } catch {
    return lastAppliedAt;
  }
  const action = parseWidgetAction(raw);
  if (action === null || !isFreshWidgetAction(action, lastAppliedAt)) return lastAppliedAt;
  const store = useTimer.getState();
  await routeSurfaceAction(action.action, {
    extend: () => store.adjust(15),
    skip: () => store.skip(),
  });
  return action.at;
}

export function useWidgetActions(): void {
  // Atomic boolean selector: re-renders only on live/rest transitions.
  const hasActive = useTimer((s) => s.active !== null);
  const lastApplied = useRef<number | null>(null);

  useEffect(() => {
    if (!hasActive) return;
    if (!isLiveActivitySupported({ OS: Platform.OS, Version: Platform.Version })) return;
    let cancelled = false;
    const poll = (): void => {
      void pollOnce(lastApplied.current).then((at) => {
        if (!cancelled) lastApplied.current = at;
      });
    };
    const onAppState = (status: AppStateStatus): void => {
      if (status === 'active') poll();
    };
    const id = setInterval(poll, WIDGET_POLL_MS);
    const subscription = AppState.addEventListener('change', onAppState);
    return () => {
      cancelled = true;
      clearInterval(id);
      subscription.remove();
    };
  }, [hasActive]);
}
