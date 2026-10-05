import { describe, expect, test } from 'bun:test';

import { frameCrop, illustrationPath, optimizePath, parsePath, pathPoints, writeIllustration } from './svg-path';

describe('parsePath', () => {
  test('splits implicit repetitions and compact numbers', () => {
    expect(parsePath('M10 20l1-2 .5.5')).toEqual([
      { cmd: 'M', args: [10, 20] },
      { cmd: 'l', args: [1, -2] },
      { cmd: 'l', args: [0.5, 0.5] },
    ]);
  });
  test('coordinates after a moveto are linetos', () => {
    expect(parsePath('m1 1 2 2M5 5 6 6z').map((s) => s.cmd)).toEqual(['m', 'l', 'M', 'L', 'z']);
  });
  test('arc flags may be written without separators', () => {
    expect(parsePath('M0 0a5 5 0 01.5.5')).toEqual([
      { cmd: 'M', args: [0, 0] },
      { cmd: 'a', args: [5, 5, 0, 0, 1, 0.5, 0.5] },
    ]);
  });
  test('rejects what it does not understand', () => {
    expect(() => parsePath('M0 0x5 5')).toThrow('unsupported');
    expect(() => parsePath('5 5')).toThrow('invalid');
    expect(() => parsePath('M0 0zl5')).toThrow('invalid');
    expect(() => parsePath('M0 0z5 5')).toThrow('invalid');
  });
});

describe('pathPoints', () => {
  test('resolves every command to absolute points', () => {
    expect(pathPoints('M10 10h5v5H0V0l1 1zm2 2')).toEqual([
      [10, 10],
      [15, 10],
      [15, 15],
      [0, 15],
      [0, 0],
      [1, 1],
      [12, 12],
    ]);
    expect(pathPoints('M0 0c1 1 2 2 3 3s1 1 2 2q1 1 2 2t1 1a1 1 0 0 1 2 2')).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
      [5, 5],
      [6, 6],
      [7, 7],
      [8, 8],
      [10, 10],
    ]);
  });
});

/** Largest distance between the points of two paths, command by command. */
function drift(a: string, b: string, offset = { x: 0, y: 0 }): number {
  const pa = pathPoints(a);
  const pb = pathPoints(b);
  expect(pb).toHaveLength(pa.length);
  let worst = 0;
  pa.forEach(([x, y], i) => {
    const [bx = NaN, by = NaN] = pb[i] ?? [];
    worst = Math.max(worst, Math.abs(x - offset.x - bx), Math.abs(y - offset.y - by));
  });
  return worst;
}

describe('optimizePath', () => {
  // A long run of small relative steps: naive rounding of each step would drift by several units.
  const wiggle = `M100.4 100.4${'l.34.34'.repeat(400)}c.26.77 1.79 1.39 3.45 1.39s1.2.3 2.4.6q.3.3.6.6t.3.3h.44v.44H90.2V80.6a2.3 2.3 0 0 1 4.6 0zm3.3 3.3L5.5 5.5`;

  test('never drifts by more than half a step', () => {
    expect(drift(wiggle, optimizePath(wiggle, 0))).toBeLessThanOrEqual(0.5);
    expect(drift(wiggle, optimizePath(wiggle, 1))).toBeLessThanOrEqual(0.05 + 1e-9);
  });
  test('is shorter and written in relative commands', () => {
    const out = optimizePath(wiggle, 0);
    expect(out.length).toBeLessThan(wiggle.length);
    expect(out.startsWith('M100 100l')).toBe(true);
    expect(out.slice(1)).not.toMatch(/[MLHVCSQTAZ]/);
  });
  test('subtracts the crop offset from the whole drawing', () => {
    const offset = { x: 40, y: 25 };
    expect(drift(wiggle, optimizePath(wiggle, 0, offset), offset)).toBeLessThanOrEqual(0.5);
  });
  test('formats numbers compactly and keeps arc radii', () => {
    expect(optimizePath('M0.5 0.5L10 10.04L-5.3 3', 1)).toBe('M.5 .5l9.5 9.5-15.3-7');
    expect(optimizePath('M10 10a.4.4 0 1 0 .8 0', 0)).toBe('M10 10a.4 .4 0 1 0 1 0');
    expect(optimizePath('M1 1l.2.2', 0)).toBe('M1 1l0 0');
  });
  test('a closed sub-path returns to its start before a relative moveto', () => {
    const out = optimizePath('M10 10l5 0 0 5zm20 20l1 1', 0);
    expect(out).toBe('M10 10l5 0 0 5zm20 20l1 1');
    expect(pathPoints(out).at(-1)).toEqual([31, 31]);
  });
});

describe('illustration files', () => {
  const upstream = (d: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path fill="#fff" fill-rule="evenodd" d="${d}"/></svg>`;

  test('reads the single path of an upstream file', () => {
    expect(illustrationPath(upstream('M1 1l2 2'))).toEqual({ d: 'M1 1l2 2', fillRule: 'evenodd' });
    expect(illustrationPath('<svg><path d="M0 0"/></svg>')).toEqual({ d: 'M0 0', fillRule: null });
  });
  test('refuses a file that is not a single path', () => {
    expect(() => illustrationPath('<svg><path d="M0 0"/><path d="M1 1"/></svg>')).toThrow('unexpected');
    expect(() => illustrationPath('<svg><circle r="2"/></svg>')).toThrow('unexpected');
  });
  test('one square crop for all the frames, centred on the figure', () => {
    const crop = frameCrop(['M100 200l100 0', 'M150 180l0 60'], 10);
    expect(crop).toEqual({ x: 90, y: 150, size: 120 });
    expect(() => frameCrop(['z'])).toThrow('empty');
  });
  test('writes a cropped, white-on-transparent document', () => {
    const svg = writeIllustration({ d: 'M100 200l100 0', fillRule: 'evenodd' }, { x: 90, y: 150, size: 120 });
    expect(svg).toBe('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><path fill="#fff" fill-rule="evenodd" d="M10 50l100 0"/></svg>\n');
    expect(writeIllustration({ d: 'M1 1', fillRule: null }, { x: 0, y: 0, size: 8 })).not.toContain('fill-rule');
  });
});
