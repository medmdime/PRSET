import { describe, expect, test } from 'bun:test';

import { catalog, catalogToView, searchIndex } from './index';

describe('catalogue (spec 15.10 acceptance)', () => {
  const index = catalog.exercises.map((e) => catalogToView(e));

  test('has been built and is non-empty', () => {
    expect(catalog.count).toBeGreaterThan(0);
    expect(catalog.exercises.length).toBe(catalog.count);
  });

  test('ids are unique and every alt resolves', () => {
    const ids = new Set(catalog.exercises.map((e) => e.id));
    expect(ids.size).toBe(catalog.exercises.length);
    for (const e of catalog.exercises) if (e.alt) expect(ids.has(e.alt)).toBe(true);
  });

  test('the most common exercises are found without accents and with typos', () => {
    const expectTop = (query: string, id: string) => expect(searchIndex(index, query, { limit: 3 }).map((e) => e.id)).toContain(id);
    expectTop('developpe couche', 'developpe-couche-barre');
    expectTop('souleve de terre', 'souleve-de-terre');
    expectTop('tirage horizontal', 'tirage-horizontal');
    expectTop('developper couche', 'developpe-couche-barre');
  });

  test('english gym words find their french counterpart', () => {
    const top = (q: string) => searchIndex(index, q, { limit: 1 })[0]?.id;
    expect(top('bench')).toBe('developpe-couche-barre');
    expect(top('squat')).toBe('squat-barre');
    expect(top('deadlift')).toBe('souleve-de-terre');
    expect(top('row')).toBeDefined();
  });

  test('every exercise has a measure type and a primary muscle from the closed lists', () => {
    for (const e of catalog.exercises) {
      expect(['weight_reps', 'reps', 'assisted', 'duration', 'cardio']).toContain(e.t);
      expect(e.m.length).toBeGreaterThan(0);
      expect(e.q.length).toBeGreaterThan(0);
    }
  });
});
