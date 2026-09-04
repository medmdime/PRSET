// Polls the App Group pending-action key written by the widget +15 s /
// Passer App Intents and applies each tap once through the timer store
// (H-010 §2). Pure parsing/dedupe lives in `native.ts` (unit-tested); this
// hook only wires polling (foreground + interval) to the store.
//
// NOTE: mount once next to `useLiveActivity()` in `src/app/_layout.tsx`
// (`useWidgetActions();`) — that file is outside this ticket's scope.

import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useTimer } from '@/store/timer';
import { loadPrsetLiveActivity } from '../../../modules/prset-live-activity/src/index';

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
  if (action.action === 'extend') void store.adjust(15);
  else void store.skip();
  return action.at;
}

export function useWidgetActions(): void {
  const lastApplied = useRef<number | null>(null);

  useEffect(() => {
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
  }, []);
}
