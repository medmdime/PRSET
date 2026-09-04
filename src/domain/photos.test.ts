import { describe, expect, test } from 'bun:test';

import { clampSlider, compareDelta, groupPhotosByMonth, orderForCompare, poseShortLabel, rubberBandSlider, type PhotoLike } from './photos';

const p = (id: string, takenAt: number, weightKg: number | null = null): PhotoLike => ({ id, takenAt, pose: 'front', weightKg });

describe('groupPhotosByMonth', () => {
  test('groups by month newest first, photos newest first', () => {
    const a = p('a', new Date('2026-08-10T10:00:00').getTime());
    const b = p('b', new Date('2026-09-02T10:00:00').getTime());
    const c = p('c', new Date('2026-08-02T10:00:00').getTime());
    const sections = groupPhotosByMonth([a, b, c], 'fr');
    expect(sections.length).toBe(2);
    expect(sections[0]!.title).toBe('septembre 2026');
    expect(sections[0]!.data.map((x) => x.id)).toEqual(['b']);
    expect(sections[1]!.data.map((x) => x.id)).toEqual(['a', 'c']);
  });

  test('english title', () => {
    const sections = groupPhotosByMonth([p('a', new Date('2026-08-10T10:00:00').getTime())], 'en');
    expect(sections[0]!.title).toBe('August 2026');
  });

  test('empty list', () => {
    expect(groupPhotosByMonth([])).toEqual([]);
  });
});

describe('orderForCompare', () => {
  test('older photo is always left', () => {
    const older = p('old', 1000);
    const newer = p('new', 2000);
    expect(orderForCompare(newer, older).map((x) => x.id)).toEqual(['old', 'new']);
    expect(orderForCompare(older, newer).map((x) => x.id)).toEqual(['old', 'new']);
  });
});

describe('compareDelta', () => {
  test('weight delta and day span', () => {
    const older = p('o', new Date('2026-06-12T10:00:00').getTime(), 82.1);
    const newer = p('n', new Date('2026-09-02T10:00:00').getTime(), 78.4);
    const d = compareDelta(older, newer);
    expect(d.deltaKg).toBeCloseTo(-3.7, 5);
    expect(d.days).toBe(82);
  });

  test('null delta when a weigh-in is missing', () => {
    expect(compareDelta(p('o', 1000, null), p('n', 2000, 78)).deltaKg).toBeNull();
  });
});

describe('clampSlider', () => {
  test('clamps to [0, width]', () => {
    expect(clampSlider(-5, 300)).toBe(0);
    expect(clampSlider(400, 300)).toBe(300);
    expect(clampSlider(120, 300)).toBe(120);
    expect(clampSlider(50, 0)).toBe(0);
  });
});

describe('rubberBandSlider', () => {
  test('identity inside the width', () => {
    expect(rubberBandSlider(120, 300)).toBe(120);
    expect(rubberBandSlider(0, 300)).toBe(0);
    expect(rubberBandSlider(300, 300)).toBe(300);
  });

  test('damps the overshoot past the edges', () => {
    expect(rubberBandSlider(-100, 300)).toBeCloseTo(-35, 5);
    expect(rubberBandSlider(400, 300)).toBeCloseTo(335, 5);
  });

  test('zero width stays at 0', () => {
    expect(rubberBandSlider(-50, 0)).toBe(0);
  });
});

describe('poseShortLabel', () => {
  test('front/side/back map to F/P/D', () => {
    expect(poseShortLabel('front')).toBe('F');
    expect(poseShortLabel('side')).toBe('P');
    expect(poseShortLabel('back')).toBe('D');
  });
});
