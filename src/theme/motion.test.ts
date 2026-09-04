// Regression test for H-016: `spring()` is called from UI-thread worklets
// (gesture onEnd in SetRow/HistoryRow/TargetRow, DragList, NumericKeyboard…),
// so it must stay worklet-safe with identical JS behaviour.
// Pure-TS suite: react-native-reanimated cannot load under bun, so it is
// mocked with the real enum values (ReduceMotion.System === 'system').
// Dynamic imports: static imports evaluate before mock.module() registers.

import { describe, expect, mock, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReduceMotion } from 'react-native-reanimated';

mock.module('react-native-reanimated', () => ({
  Easing: { bezier: (...points: number[]) => ({ __bezier: points }) },
  ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
}));

const { spring } = await import('./motion');
const { SPRINGS } = await import('./tokens');

describe('spring (H-016 worklet-safe)', () => {
  test('returns the ui preset with the velocity override', () => {
    expect(spring('ui', { velocity: 3 })).toEqual({
      dampingRatio: SPRINGS.ui.dampingRatio,
      duration: SPRINGS.ui.duration,
      velocity: 3,
      overshootClamping: undefined,
      reduceMotion: 'system' as ReduceMotion,
    });
  });

  test('defaults match the preset with no overrides', () => {
    expect(spring('sheet')).toEqual({
      dampingRatio: SPRINGS.sheet.dampingRatio,
      duration: SPRINGS.sheet.duration,
      velocity: undefined,
      overshootClamping: undefined,
      reduceMotion: 'system' as ReduceMotion,
    });
  });

  test('carries the worklet directive so the UI runtime can call it', () => {
    // Bun strips directive literals at runtime, so assert on the source:
    // the first statement of spring() must be the 'worklet' directive.
    const source = readFileSync(join(import.meta.dir, 'motion.ts'), 'utf8');
    expect(source).toMatch(/export function spring\([^)]*\):[^{]*\{\s*['"]worklet['"]/);
  });
});
