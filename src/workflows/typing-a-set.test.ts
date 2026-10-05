// Journey 12 — typing a set with the numeric keyboard: what a key does to a
// field that is empty and to a field that already holds a value, and when
// the typed value reaches the workout.

import { afterAll, beforeEach, describe, expect, test } from 'bun:test';

import { releaseClock, resetWorld, world } from './harness';

const { applyKey } = await import('@/domain/keypad');
type Key = import('@/domain/keypad').Key;

const BENCH = 'developpe-couche-barre';

beforeEach(resetWorld);
afterAll(releaseClock);

async function start() {
  await world.act().startEmpty();
  await world.act().addExercises([BENCH]);
  return world.workout()!.exercises[0]!.sets[0]!.id;
}

const set = () => world.workout()!.exercises[0]!.sets[0]!;

/** Presses keys the way the keyboard does: the rule from the domain, the draft in the store. */
function press(keys: Key[], decimal: boolean): void {
  for (const key of keys) {
    const { draft, pristine } = world.ui();
    world.ui().setDraft(applyKey(draft, key, { decimal, replace: pristine }));
  }
}

describe('typing in an empty field', () => {
  test('the keys build the value and moving to the next field saves it', async () => {
    const id = await start();
    world.ui().setFocus({ setId: id, field: 'weight' });
    expect(world.ui().draft).toBe('');
    expect(world.ui().pristine).toBe(false);

    press(['6', '2', ',', '5'], true);
    expect(world.ui().draft).toBe('62,5');
    // Nothing reaches the workout while typing.
    expect(set().weightKg).toBeNull();

    world.ui().setFocus({ setId: id, field: 'reps' });
    await world.flush();
    expect(set().weightKg).toBe(62.5);
    press(['8'], false);
    world.ui().blur();
    await world.flush();
    expect(set().reps).toBe(8);
  });
});

describe('typing in a field that already holds a value', () => {
  test('the first key replaces the value instead of being appended to it', async () => {
    const id = await start();
    await world.act().updateSet(id, { weightKg: 60, reps: 8 });
    await world.flush();

    world.ui().setFocus({ setId: id, field: 'reps' });
    expect(world.ui().draft).toBe('8');
    expect(world.ui().pristine).toBe(true);

    press(['1', '2'], false);
    expect(world.ui().draft).toBe('12');
    world.ui().blur();
    await world.flush();
    expect(set().reps).toBe(12);
  });

  test('backspace empties the field', async () => {
    const id = await start();
    await world.act().updateSet(id, { weightKg: 60, reps: 8 });
    await world.flush();

    world.ui().setFocus({ setId: id, field: 'weight' });
    press(['back'], true);
    expect(world.ui().draft).toBe('');
    world.ui().blur();
    await world.flush();
    expect(set().weightKg).toBeNull();
    expect(set().reps).toBe(8);
  });

  test('focusing and leaving without a key changes nothing', async () => {
    const id = await start();
    await world.act().updateSet(id, { weightKg: 62.5, reps: 8 });
    await world.flush();

    world.ui().setFocus({ setId: id, field: 'weight' });
    world.ui().setFocus({ setId: id, field: 'reps' });
    world.ui().blur();
    await world.flush();
    expect(set().weightKg).toBe(62.5);
    expect(set().reps).toBe(8);
  });

  test('a validated set keeps its state when one of its values is corrected', async () => {
    const id = await start();
    await world.act().toggleSet(id, { weightKg: 60, reps: 8 });
    expect(set().completed).toBe(true);

    world.ui().setFocus({ setId: id, field: 'reps' });
    press(['1', '0'], false);
    // The keyboard's key on the last field of a validated set only moves on:
    // it saves the draft and never toggles the set.
    world.ui().blur();
    await world.flush();
    expect(set().reps).toBe(10);
    expect(set().completed).toBe(true);
  });
});
