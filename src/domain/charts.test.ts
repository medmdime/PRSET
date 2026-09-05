import { describe, expect, test } from 'bun:test';

import { CHART_BAR_FILL, CHART_LABEL_HALF_WIDTH, CHART_LEFT_INSET, chartLayout, pickLabelIndexes } from './charts';

describe('chartLayout', () => {
  test('step splits the usable plot width over n bars', () => {
    const l = chartLayout(393 - 32, 8);
    expect(l.plotWidth).toBe(393 - 32 - CHART_LEFT_INSET - CHART_LABEL_HALF_WIDTH);
    expect(l.step).toBeCloseTo(l.plotWidth / 8, 6);
  });
  test('bar width is 60 % of the step (spec 11.9)', () => {
    const l = chartLayout(361, 8);
    expect(l.barWidth).toBeCloseTo(l.step * CHART_BAR_FILL, 6);
    expect(l.barWidth).toBeLessThanOrEqual(l.step * 0.6 + 1e-9);
  });
  test('right inset is half a label width and bars fit inside the container', () => {
    const l = chartLayout(361, 8);
    expect(l.rightInset).toBe(CHART_LABEL_HALF_WIDTH);
    expect(CHART_LEFT_INSET + l.step * 8 + l.rightInset).toBeLessThanOrEqual(361 + 1e-9);
  });
  test('pickLabelIndexes keeps first, last and one label per 56 pt', () => {
    expect(pickLabelIndexes(1, 393)).toEqual([0]);
    expect(pickLabelIndexes(0, 393)).toEqual([]);
    expect(pickLabelIndexes(8, 0)).toEqual([0]);
    const idx = pickLabelIndexes(8, 361 - 32, 56);
    expect(idx[0]).toBe(0);
    expect(idx[idx.length - 1]).toBe(7);
    expect(idx.length).toBeLessThanOrEqual(Math.floor((361 - 32) / 56));
    expect(idx.length).toBeGreaterThan(1);
    expect(pickLabelIndexes(3, 500, 56)).toEqual([0, 1, 2]);
  });
  test('clamps degenerate inputs', () => {
    expect(chartLayout(0, 8).step).toBe(0);
    expect(chartLayout(-50, 8).plotWidth).toBe(0);
    expect(chartLayout(361, 0).step).toBeCloseTo(361 - CHART_LEFT_INSET - CHART_LABEL_HALF_WIDTH, 6);
    expect(chartLayout(NaN, 4).plotWidth).toBe(0);
  });
});
