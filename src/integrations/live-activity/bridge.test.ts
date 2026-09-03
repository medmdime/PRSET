// State mapping + action routing for the OS timer surface (T-114).
import { describe, expect, test } from 'bun:test';

import {
  isExpired,
  isLiveActivitySupported,
  remainingS,
  routeSurfaceAction,
  syncTimerToSurface,
  toLiveTimerState,
} from './bridge';
import { createAndroidSurface } from './android';
import { createIosSurface } from './ios';
import { createNoopSurface } from './noop';
import type { LiveActivityAction, LiveTimerState, TimerSurface } from './types';

function fakeSurface(): TimerSurface & { calls: string[]; actions: ((a: LiveActivityAction) => void)[] } {
  const calls: string[] = [];
  const actions: ((a: LiveActivityAction) => void)[] = [];
  return {
    calls,
    actions,
    start: async () => {
      calls.push('start');
    },
    update: async () => {
      calls.push('update');
    },
    end: async () => {
      calls.push('end');
    },
    onAction: (cb) => {
      actions.push(cb);
      return () => {
        const i = actions.indexOf(cb);
        if (i >= 0) actions.splice(i, 1);
      };
    },
  };
}

const state = (endsAt: number): LiveTimerState => ({ endsAt, totalS: 90, exerciseName: 'DC', nextSetLabel: 'Série 3 · 80 × 8' });

describe('toLiveTimerState', () => {
  test('maps endsAt/totalS plus the display labels', () => {
    const mapped = toLiveTimerState({ endsAt: 1000, totalS: 90, exerciseId: 'x', setNumber: 2 }, 'DC', 'Série 3 · 80 × 8');
    expect(mapped).toEqual({ endsAt: 1000, totalS: 90, exerciseName: 'DC', nextSetLabel: 'Série 3 · 80 × 8' });
  });
});

describe('remainingS / isExpired', () => {
  test('counts down whole seconds, floored at zero', () => {
    expect(remainingS(state(61_000), 0)).toBe(61);
    expect(remainingS(state(500), 0)).toBe(1);
    expect(remainingS(state(0), 10_000)).toBe(0);
  });

  test('expired when endsAt is reached', () => {
    expect(isExpired(state(1000), 1000)).toBe(true);
    expect(isExpired(state(1001), 1000)).toBe(false);
  });
});

describe('syncTimerToSurface', () => {
  test('null → state starts, changed endsAt updates, state → null ends', async () => {
    const surface = fakeSurface();
    expect(await syncTimerToSurface(null, state(1000), surface)).toBe('started');
    expect(await syncTimerToSurface(state(1000), state(2000), surface)).toBe('updated');
    expect(await syncTimerToSurface(state(2000), null, surface)).toBe('ended');
    expect(surface.calls).toEqual(['start', 'update', 'end']);
  });

  test('identical state is a noop and null → null does nothing', async () => {
    const surface = fakeSurface();
    expect(await syncTimerToSurface(state(1000), state(1000), surface)).toBe('noop');
    expect(await syncTimerToSurface(null, null, surface)).toBe('noop');
    expect(surface.calls).toEqual([]);
  });

  test('a throwing surface never rejects', async () => {
    const broken: TimerSurface = {
      start: async () => {
        throw new Error('native missing');
      },
      update: async () => {
        throw new Error('native missing');
      },
      end: async () => {
        throw new Error('native missing');
      },
      onAction: () => () => {},
    };
    expect(await syncTimerToSurface(null, state(1000), broken)).toBe('noop');
  });
});

describe('routeSurfaceAction', () => {
  test('extend calls extend, skip calls skip', async () => {
    const seen: string[] = [];
    await routeSurfaceAction('extend', {
      extend: () => {
        seen.push('extend');
      },
      skip: () => {
        seen.push('skip');
      },
    });
    await routeSurfaceAction('skip', {
      extend: () => {
        seen.push('extend');
      },
      skip: () => {
        seen.push('skip');
      },
    });
    expect(seen).toEqual(['extend', 'skip']);
  });

  test('fake surface delivers OS actions to the subscriber', async () => {
    const surface = fakeSurface();
    const seen: LiveActivityAction[] = [];
    const off = surface.onAction((a) => {
      seen.push(a);
    });
    for (const cb of [...surface.actions]) cb('extend');
    off();
    expect(seen).toEqual(['extend']);
    expect(surface.actions.length).toBe(0);
  });
});

describe('surfaces degrade to noop without a native module', () => {
  test('noop/ios/android surfaces resolve and accept actions', async () => {
    for (const surface of [createNoopSurface(), createIosSurface(), createAndroidSurface()]) {
      await surface.start(state(1000));
      await surface.update(state(2000));
      await surface.end();
      const off = surface.onAction(() => {});
      off();
    }
  });
});

describe('isLiveActivitySupported', () => {
  test('gates old OS versions to the T-016 fallback', () => {
    expect(isLiveActivitySupported({ OS: 'ios', Version: '17.0' })).toBe(true);
    expect(isLiveActivitySupported({ OS: 'ios', Version: '16.1' })).toBe(false);
    expect(isLiveActivitySupported({ OS: 'android', Version: 33 })).toBe(true);
    expect(isLiveActivitySupported({ OS: 'android', Version: 25 })).toBe(false);
    expect(isLiveActivitySupported({ OS: 'web', Version: 1 })).toBe(false);
  });
});
