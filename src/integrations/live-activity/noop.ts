// Fallback surface (T-114): renders nothing. The T-016 local notification
// ("Repos terminé") remains the V1 behaviour wherever no native surface is
// available (unsupported OS, missing native module, tests).

import type { LiveActivityAction, LiveTimerState, TimerSurface } from './types';

export function createNoopSurface(): TimerSurface {
  const listeners = new Set<(a: LiveActivityAction) => void>();
  return {
    start: async (_s: LiveTimerState) => {},
    update: async (_s: LiveTimerState) => {},
    end: async () => {},
    onAction: (cb: (a: LiveActivityAction) => void) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
  };
}
