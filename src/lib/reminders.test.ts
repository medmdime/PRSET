import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import { finishWorkout, startWorkout } from '@/db/repo/workouts';

import {
  applyStreakReminder,
  applyWeighInReminder,
  applyWorkoutReminder,
  streakReminderDate,
  type ReminderScheduler,
  type ReminderText,
} from './reminders';

const W: ReminderText = { title: 't', body: 'b' };

/** Local-time helper: month is 1-based. September 2026: Wed 2 · Fri 4 · Sat 5 · Sun 6 · Mon 7. */
const at = (day: number, hour: number, minute = 0) => new Date(2026, 8, day, hour, minute, 0).getTime();

interface Call {
  fn: string;
  args: unknown[];
}

/** In-memory scheduler: no native modules, records every call. */
function makeFake(): { scheduler: ReminderScheduler; calls: Call[] } {
  const calls: Call[] = [];
  const scheduler: ReminderScheduler = {
    scheduleWeekly: async (kind, days, hour, minute, text) => {
      calls.push({ fn: 'scheduleWeekly', args: [kind, days, hour, minute, text] });
      return days.map((_, i) => `fake-${kind}-${i}`);
    },
    cancelKind: async (kind) => {
      calls.push({ fn: 'cancelKind', args: [kind] });
    },
    scheduleStreakNudge: async (fireAt, text) => {
      calls.push({ fn: 'scheduleStreakNudge', args: [fireAt, text] });
    },
  };
  return { scheduler, calls };
}

describe('streakReminderDate', () => {
  test('remaining 0 → null', () => {
    expect(streakReminderDate(at(6, 10), 'monday', 0)).toBeNull();
  });

  test('remaining 2 → null', () => {
    expect(streakReminderDate(at(6, 10), 'monday', 2)).toBeNull();
  });

  test('remaining 1 with 3 days left → null', () => {
    // Friday 10:00, Monday-start week ends Monday 00:00: 62 h > 2 days.
    expect(streakReminderDate(at(4, 10), 'monday', 1)).toBeNull();
  });

  test('remaining 1 with 1 day left → tonight 19:00', () => {
    const fireAt = streakReminderDate(at(6, 10), 'monday', 1);
    expect(fireAt).not.toBeNull();
    const d = new Date(fireAt!);
    expect(d.getDate()).toBe(6);
    expect(d.getHours()).toBe(19);
    expect(d.getMinutes()).toBe(0);
  });

  test('remaining 1 with Sunday week start → Saturday 19:00', () => {
    const fireAt = streakReminderDate(at(5, 10), 'sunday', 1);
    expect(fireAt).not.toBeNull();
    const d = new Date(fireAt!);
    expect(d.getDate()).toBe(5);
    expect(d.getHours()).toBe(19);
  });

  test('after 19:00 with the week ending at midnight → null', () => {
    // Sunday 20:00: the next 19:00 (Monday) is past the week end.
    expect(streakReminderDate(at(6, 20), 'monday', 1)).toBeNull();
  });
});

describe('applyWorkoutReminder', () => {
  test('enabling Mon/Wed/Fri at 18:00 cancels then schedules one weekly trigger per day', async () => {
    const { scheduler, calls } = makeFake();
    const ids = await applyWorkoutReminder({ days: [1, 3, 5], hour: 18, minute: 0 }, W, scheduler);
    expect(ids.length).toBe(3);
    expect(calls[0]).toEqual({ fn: 'cancelKind', args: ['workoutReminder'] });
    expect(calls[1]).toEqual({ fn: 'scheduleWeekly', args: ['workoutReminder', [1, 3, 5], 18, 0, W] });
  });

  test('disabling cancels without scheduling', async () => {
    const { scheduler, calls } = makeFake();
    const ids = await applyWorkoutReminder(null, W, scheduler);
    expect(ids).toEqual([]);
    expect(calls).toEqual([{ fn: 'cancelKind', args: ['workoutReminder'] }]);
  });
});

describe('applyWeighInReminder', () => {
  test('works the same with its own id', async () => {
    const { scheduler, calls } = makeFake();
    const ids = await applyWeighInReminder({ days: [2, 4], hour: 8, minute: 0 }, W, scheduler);
    expect(ids.length).toBe(2);
    expect(calls[0]).toEqual({ fn: 'cancelKind', args: ['weighIn'] });
    expect(calls[1]).toEqual({ fn: 'scheduleWeekly', args: ['weighIn', [2, 4], 8, 0, W] });
  });

  test('disabling cancels without scheduling', async () => {
    const { scheduler, calls } = makeFake();
    await applyWeighInReminder(null, W, scheduler);
    expect(calls).toEqual([{ fn: 'cancelKind', args: ['weighIn'] }]);
  });
});

function seedCompleted(db: ReturnType<typeof createTestDb>, startedAt: number): void {
  const w = startWorkout(db, { title: 'w', startedAt });
  finishWorkout(db, w.id, { endedAt: startedAt + 3_600_000 });
}

describe('applyStreakReminder', () => {
  test('goal 3, two done, week ending tomorrow → tonight 19:00 with the count', async () => {
    const db = createTestDb();
    const nowMs = at(6, 10); // Sunday 10:00, Monday-start week ends Monday 00:00.
    seedCompleted(db, at(1, 10));
    seedCompleted(db, at(3, 18));
    const { scheduler, calls } = makeFake();
    const fireAt = await applyStreakReminder(
      db,
      { weeklyGoal: 3, weekStart: 'monday', notifStreak: true },
      { title: 't', body: 'left {{count}}' },
      nowMs,
      scheduler,
    );
    expect(fireAt).not.toBeNull();
    const d = new Date(fireAt!);
    expect(d.getDate()).toBe(6);
    expect(d.getHours()).toBe(19);
    expect(calls).toEqual([{ fn: 'scheduleStreakNudge', args: [fireAt, { title: 't', body: 'left 1' }] }]);
  });

  test('goal met → cancelled, nothing scheduled', async () => {
    const db = createTestDb();
    const nowMs = at(6, 10);
    seedCompleted(db, at(1, 10));
    seedCompleted(db, at(3, 18));
    seedCompleted(db, at(5, 9));
    const { scheduler, calls } = makeFake();
    const fireAt = await applyStreakReminder(
      db,
      { weeklyGoal: 3, weekStart: 'monday', notifStreak: true },
      W,
      nowMs,
      scheduler,
    );
    expect(fireAt).toBeNull();
    expect(calls).toEqual([{ fn: 'cancelKind', args: ['streak'] }]);
  });

  test('streak off → cancelled', async () => {
    const db = createTestDb();
    const { scheduler, calls } = makeFake();
    const fireAt = await applyStreakReminder(
      db,
      { weeklyGoal: 3, weekStart: 'monday', notifStreak: false },
      W,
      at(6, 10),
      scheduler,
    );
    expect(fireAt).toBeNull();
    expect(calls).toEqual([{ fn: 'cancelKind', args: ['streak'] }]);
  });
});
