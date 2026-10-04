// Journey 9 — following the body: weigh-ins and measurements over time, a
// goal, a correction, a deletion and its undo.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { advance, at, releaseClock, resetWorld, T0, world } from './harness';

const { addMeasurement, deleteMeasurement, exportMeasurements, latestByKind, listMeasurements, restoreMeasurement, updateMeasurement, weightOnDay } =
  await import('@/db/repo/measurements');
const { weightSeries } = await import('@/db/repo/stats');

const DAY = 24 * 3600_000;

beforeEach(resetWorld);
afterAll(releaseClock);

describe('weigh-ins', () => {
  test('a week of weigh-ins reads back oldest first, and the latest one is "current"', () => {
    const values = [81.2, 81.0, 80.7, 80.9, 80.4, 80.1, 79.8];
    for (const value of values) {
      addMeasurement(world.db, { kind: 'weight', value });
      advance({ days: 1 });
    }

    expect(listMeasurements(world.db, 'weight').map((m) => m.value)).toEqual(values);
    expect(weightSeries(world.db).map((p) => p.v)).toEqual(values);
    expect(weightSeries(world.db)[0]!.t).toBe(T0);
    expect(latestByKind(world.db).weight!.value).toBe(79.8);
  });

  test('a period only returns what falls inside it', () => {
    for (let day = 0; day < 10; day++) {
      addMeasurement(world.db, { kind: 'weight', value: 80 - day * 0.1, measuredAt: T0 + day * DAY });
    }
    expect(listMeasurements(world.db, 'weight', { since: T0 + 7 * DAY })).toHaveLength(3);
  });

  test('two weigh-ins the same day: the later one is the weight of that day', () => {
    addMeasurement(world.db, { kind: 'weight', value: 81, measuredAt: T0 });
    addMeasurement(world.db, { kind: 'weight', value: 80.4, measuredAt: T0 + 3 * 3600_000 });
    expect(weightOnDay(world.db, T0)).toBe(80.4);
    expect(weightOnDay(world.db, T0 + DAY)).toBeNull();
  });

  test('a weigh-in can be entered for a past day', () => {
    at(T0 + 5 * DAY);
    addMeasurement(world.db, { kind: 'weight', value: 82, measuredAt: T0 });
    addMeasurement(world.db, { kind: 'weight', value: 80 });
    expect(listMeasurements(world.db, 'weight').map((m) => m.value)).toEqual([82, 80]);
  });
});

describe('other measurements', () => {
  test('each kind keeps its own history', () => {
    addMeasurement(world.db, { kind: 'weight', value: 80 });
    addMeasurement(world.db, { kind: 'bodyfat', value: 18.5 });
    addMeasurement(world.db, { kind: 'neck', value: 39 });
    advance({ days: 7 });
    addMeasurement(world.db, { kind: 'bodyfat', value: 18.1 });

    expect(listMeasurements(world.db, 'bodyfat').map((m) => m.value)).toEqual([18.5, 18.1]);
    expect(listMeasurements(world.db, 'neck').map((m) => m.value)).toEqual([39]);
    const latest = latestByKind(world.db);
    expect([latest.weight!.value, latest.bodyfat!.value, latest.neck!.value]).toEqual([80, 18.1, 39]);
    expect(latest.shoulders).toBeUndefined();
  });

  test('a goal is kept per kind in the settings and survives new entries', () => {
    world.setSettings({ weightGoalKg: 78, measurementGoals: { bodyfat: 15 } });
    addMeasurement(world.db, { kind: 'weight', value: 80 });
    expect(world.settings().weightGoalKg).toBe(78);
    expect(world.settings().measurementGoals.bodyfat).toBe(15);
    expect(latestByKind(world.db).weight!.value - world.settings().weightGoalKg!).toBe(2);
  });
});

describe('correct, delete, undo', () => {
  test('correcting a value keeps one entry', () => {
    const entry = addMeasurement(world.db, { kind: 'weight', value: 180 });
    updateMeasurement(world.db, entry.id, { value: 80 });
    expect(listMeasurements(world.db, 'weight').map((m) => [m.id, m.value])).toEqual([[entry.id, 80]]);
  });

  test('a deleted entry leaves the lists and the export, stays on disk, and can be restored', () => {
    const keep = addMeasurement(world.db, { kind: 'weight', value: 80 });
    advance({ days: 1 });
    const gone = addMeasurement(world.db, { kind: 'weight', value: 99 });

    deleteMeasurement(world.db, gone.id);

    expect(listMeasurements(world.db, 'weight').map((m) => m.id)).toEqual([keep.id]);
    expect(latestByKind(world.db).weight!.id).toBe(keep.id);
    expect(exportMeasurements(world.db).map((m) => m.id)).toEqual([keep.id]);
    const onDisk = world.db.select().from(world.schema.bodyMeasurements).all();
    expect(onDisk).toHaveLength(2);
    expect(onDisk.find((m) => m.id === gone.id)!.deletedAt).not.toBeNull();

    restoreMeasurement(world.db, gone.id);
    expect(listMeasurements(world.db, 'weight').map((m) => m.value)).toEqual([80, 99]);
  });
});
