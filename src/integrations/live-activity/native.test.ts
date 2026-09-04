// Decision logic + debounced native surface for the Live Activity (H-010).
import { describe, expect, test } from 'bun:test';

import { NATIVE_UPDATE_DEBOUNCE_MS, createNativeSurface, isFreshWidgetAction, isNativeModuleAvailable, parseWidgetAction, selectSurfaceKind } from './native';
import { routeSurfaceAction } from './bridge';
import type { PrsetLiveActivityNative } from '../../../modules/prset-live-activity/src/index';
import type { LiveTimerState } from './types';

function fakeNative(): PrsetLiveActivityNative & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    isSupported: async () => {
      calls.push('isSupported');
      return true;
    },
    start: async () => {
      calls.push('start');
      return true;
    },
    update: async () => {
      calls.push('update');
      return true;
    },
    end: async () => {
      calls.push('end');
      return true;
    },
    takeWidgetAction: async () => {
      calls.push('takeWidgetAction');
      return null;
    },
  };
}

/** Manual scheduler: `run()` fires everything scheduled so far. */
function manualClock(): { clock: { now: () => number; schedule: (fn: () => void, ms: number) => void }; run: () => void; scheduled: number[] } {
  const queue: (() => void)[] = [];
  const scheduled: number[] = [];
  return {
    clock: {
      now: () => 0,
      schedule: (fn, ms) => {
        queue.push(fn);
        scheduled.push(ms);
      },
    },
    run: () => {
      while (queue.length > 0) (queue.shift() as () => void)();
    },
    scheduled,
  };
}

const state = (endsAt: number, exerciseName = 'DC'): LiveTimerState => ({
  endsAt,
  totalS: 90,
  exerciseName,
  nextSetLabel: 'Série 3 · 80 × 8',
});

describe('selectSurfaceKind', () => {
  const native = fakeNative();
  test('native only on iOS ≥ 16.2 with a well-formed module', () => {
    expect(selectSurfaceKind('ios', '17.0', native)).toBe('native');
    expect(selectSurfaceKind('ios', 16.2, native)).toBe('native');
  });

  test('mirror on old iOS, without a module, or off iOS', () => {
    expect(selectSurfaceKind('ios', '16.1', native)).toBe('mirror');
    expect(selectSurfaceKind('ios', '17.0', null)).toBe('mirror');
    expect(selectSurfaceKind('ios', '17.0', {})).toBe('mirror');
    expect(selectSurfaceKind('android', 33, native)).toBe('mirror');
    expect(selectSurfaceKind('web', 1, native)).toBe('mirror');
  });
});

describe('isNativeModuleAvailable', () => {
  test('rejects null, primitives and partial modules', () => {
    expect(isNativeModuleAvailable(fakeNative())).toBe(true);
    expect(isNativeModuleAvailable(null)).toBe(false);
    expect(isNativeModuleAvailable('PrsetLiveActivity')).toBe(false);
    expect(isNativeModuleAvailable({ start: async () => true })).toBe(false);
  });
});

describe('parseWidgetAction / isFreshWidgetAction', () => {
  test('accepts extend/skip with a finite timestamp', () => {
    expect(parseWidgetAction({ action: 'extend', at: 1000 })).toEqual({ action: 'extend', at: 1000 });
    expect(parseWidgetAction({ action: 'skip', at: 1000 })).toEqual({ action: 'skip', at: 1000 });
  });

  test('rejects malformed payloads', () => {
    expect(parseWidgetAction(null)).toBeNull();
    expect(parseWidgetAction({ action: 'pause', at: 1000 })).toBeNull();
    expect(parseWidgetAction({ action: 'extend' })).toBeNull();
    expect(parseWidgetAction({ action: 'extend', at: Number.NaN })).toBeNull();
  });

  test('each tap applies once; stale taps are ignored', () => {
    expect(isFreshWidgetAction({ action: 'extend', at: 1000 }, null, 2000)).toBe(true);
    expect(isFreshWidgetAction({ action: 'extend', at: 1000 }, 1000, 2000)).toBe(false);
    expect(isFreshWidgetAction({ action: 'extend', at: 500 }, 1000, 2000)).toBe(false);
    expect(isFreshWidgetAction({ action: 'extend', at: 1000 }, null, 1000 + 5 * 60 * 1000 + 1)).toBe(false);
  });

  test('widget taps reduce to the timer store calls (+15 s → adjust(15), Passer → skip)', async () => {
    // Mirrors `pollOnce` in `use-widget-actions.ts`: the timer store itself
    // is not bun-testable (expo-sqlite import chain), so the handlers stand
    // in for `store.adjust` / `store.skip`.
    const adjusted: number[] = [];
    let skipped = 0;
    const handlers = {
      extend: (deltaS: number) => {
        adjusted.push(deltaS);
      },
      skip: () => {
        skipped += 1;
      },
    };
    const apply = async (raw: unknown, lastAppliedAt: number | null, now: number): Promise<number | null> => {
      const action = parseWidgetAction(raw);
      if (action === null || !isFreshWidgetAction(action, lastAppliedAt, now)) return lastAppliedAt;
      await routeSurfaceAction(action.action, {
        extend: () => handlers.extend(15),
        skip: () => handlers.skip(),
      });
      return action.at;
    };
    expect(await apply({ action: 'extend', at: 1000 }, null, 2000)).toBe(1000);
    expect(adjusted).toEqual([15]);
    expect(skipped).toBe(0);
    // Same tap twice: idempotent, no second adjust.
    expect(await apply({ action: 'extend', at: 1000 }, 1000, 2000)).toBe(1000);
    expect(adjusted).toEqual([15]);
    expect(await apply({ action: 'skip', at: 2000 }, 1000, 3000)).toBe(2000);
    expect(skipped).toBe(1);
  });
});

describe('createNativeSurface', () => {
  test('start is immediate, updates are trailing-edge debounced', async () => {
    const native = fakeNative();
    const { clock, run, scheduled } = manualClock();
    const surface = createNativeSurface(native, clock);
    await surface.start(state(1000));
    expect(native.calls).toEqual(['start']);
    await surface.update(state(2000));
    await surface.update(state(3000));
    expect(native.calls).toEqual(['start']);
    expect(scheduled).toEqual([NATIVE_UPDATE_DEBOUNCE_MS, NATIVE_UPDATE_DEBOUNCE_MS]);
    run();
    expect(native.calls).toEqual(['start', 'update']);
  });

  test('a label change restarts the activity so the island shows it', async () => {
    const native = fakeNative();
    const surface = createNativeSurface(native, manualClock().clock);
    await surface.start(state(1000, 'DC'));
    await surface.update(state(2000, 'Squat'));
    expect(native.calls).toEqual(['start', 'end', 'start']);
  });

  test('end cancels a pending update and ends the activity', async () => {
    const native = fakeNative();
    const { clock, run } = manualClock();
    const surface = createNativeSurface(native, clock);
    await surface.start(state(1000));
    await surface.update(state(2000));
    await surface.end();
    run();
    expect(native.calls).toEqual(['start', 'end']);
  });

  test('a throwing native module never rejects the surface', async () => {
    const broken = {
      ...fakeNative(),
      start: async () => {
        throw new Error('native missing');
      },
    };
    const surface = createNativeSurface(broken, manualClock().clock);
    await surface.start(state(1000));
    await surface.update(state(2000));
    await surface.end();
  });
});
