// Tests for src/theme/derive.ts (ticket T-111).
// Pure TS: no React Native imports (bun runs these directly).

import { describe, expect, test } from 'bun:test';

import { blendOver, contrastRatio, derivePalette } from './derive';
import { DARK, LIGHT } from './tokens';

describe('derivePalette', () => {
  test('returns the base palette untouched when no flag is set', () => {
    expect(derivePalette('dark', { highContrast: false, reduceTransparency: false })).toEqual({ ...DARK });
    expect(derivePalette('light', { highContrast: false, reduceTransparency: false })).toEqual({ ...LIGHT });
  });

  test('dark high-contrast thickens veils, hardens the hairline, steps text up', () => {
    const p = derivePalette('dark', { highContrast: true, reduceTransparency: false });
    expect(p.s1).toBe('rgba(255,255,255,0.14)');
    expect(p.s2).toBe('rgba(255,255,255,0.2)');
    expect(p.line).toBe('rgba(255,255,255,0.4)');
    expect(p.t3).toBe(DARK.t2);
    expect(p.t4).toBe(DARK.t3);
    // Untouched roles keep their token values.
    expect(p.bg).toBe(DARK.bg);
    expect(p.nav).toBe(DARK.nav);
    expect(p.success).toBe(DARK.success);
  });

  test('light high-contrast keeps solid cards, hardens the hairline, steps text up', () => {
    const p = derivePalette('light', { highContrast: true, reduceTransparency: false });
    expect(p.s1).toBe(LIGHT.s1);
    expect(p.s2).toBe(LIGHT.s2);
    expect(p.line).toBe('rgba(0,0,0,0.35)');
    expect(p.t3).toBe(LIGHT.t2);
    expect(p.t4).toBe(LIGHT.t3);
    expect(p.nav).toBe(LIGHT.nav);
  });

  test('reduceTransparency makes chrome the opaque bg (both registers)', () => {
    expect(derivePalette('dark', { highContrast: false, reduceTransparency: true }).chrome).toBe(DARK.bg);
    expect(derivePalette('light', { highContrast: false, reduceTransparency: true }).chrome).toBe(LIGHT.bg);
  });

  test('both flags compose', () => {
    const p = derivePalette('dark', { highContrast: true, reduceTransparency: true });
    expect(p.chrome).toBe(DARK.bg);
    expect(p.line).toBe('rgba(255,255,255,0.4)');
    expect(p.t3).toBe(DARK.t2);
  });
});

describe('contrast helper', () => {
  test('sanity: black on white is 21, same colour is 1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 4);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 4);
  });

  test('high-contrast secondary text passes WCAG AA (≥ 4.5:1) on the veil, both registers', () => {
    for (const scheme of ['dark', 'light'] as const) {
      const p = derivePalette(scheme, { highContrast: true, reduceTransparency: false });
      // The veil is translucent: flatten it over the canvas first.
      const ground = blendOver(p.s1, p.bg);
      expect(contrastRatio(p.t3, ground)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
