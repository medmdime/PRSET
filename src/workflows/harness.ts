// Workflow test harness: the real stores and repositories on an in-memory
// SQLite database, with the device replaced by fakes.
//
//   import { world, resetWorld, at } from './harness';
//
// A workflow test reads like a user journey and asserts on what was saved.
// It never renders a component and never waits on the real clock: time is set
// with `at()` / `advance()` (bun's `setSystemTime`), so a test can jump eight
// hours in one line.
//
// Import this module before anything from `@/store` or `@/db/client`: it
// registers the module mocks the stores need under bun (React Native and the
// native SQLite client cannot load in a JavaScript-only runtime).

import { mock, setSystemTime } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as schema from '@/db/schema';

mock.module('react-native', () => ({
  Platform: { OS: 'ios', select: (o: Record<string, unknown>) => o.ios ?? o.default },
  AppState: { addEventListener: () => ({ remove: () => {} }) },
}));
mock.module('expo-localization', () => ({ getLocales: () => [{ languageCode: 'fr', languageTag: 'fr-FR' }] }));

/** One database for the whole run; `resetWorld()` empties it between tests. */
const db = createTestDb();
mock.module('@/db/client', () => ({ db }));

const { initI18n } = await import('@/i18n');
initI18n('fr');

const { __setStoreDbForTests, flushPendingSetWrites, useActiveWorkout } = await import('@/store/active-workout');
const { useLoggerUi } = await import('@/store/logger-ui');
const { useTimer } = await import('@/store/timer');
const { useSettings, getSettings } = await import('@/store/settings');
const { kv } = await import('@/lib/mmkv');

__setStoreDbForTests(db);

const initialSettings = { ...getSettings() };

/** A fixed, readable starting point: Monday 5 January 2026, 18:00 local time. */
export const T0 = new Date(2026, 0, 5, 18, 0, 0).getTime();

const MINUTE = 60_000;

/** Sets the clock to an absolute time (ms since epoch). */
export function at(ms: number): void {
  setSystemTime(new Date(ms));
}

/** Moves the clock forward. */
export function advance(opts: { seconds?: number; minutes?: number; hours?: number; days?: number }): void {
  const delta =
    (opts.seconds ?? 0) * 1000 + (opts.minutes ?? 0) * MINUTE + (opts.hours ?? 0) * 60 * MINUTE + (opts.days ?? 0) * 24 * 60 * MINUTE;
  setSystemTime(new Date(Date.now() + delta));
}

/**
 * Back to a fresh install: empty database, default settings, no active
 * workout, no timer, clock at `T0`. Call it in `beforeEach`.
 */
export async function resetWorld(): Promise<void> {
  await flushPendingSetWrites();
  const client = (db as unknown as { $client: { exec: (q: string) => void; query: (q: string) => { all: () => { name: string }[] } } }).$client;
  const tables = client
    .query("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%'")
    .all()
    .map((r) => r.name);
  client.exec('PRAGMA foreign_keys = OFF');
  for (const name of tables) client.exec(`DELETE FROM "${name}"`);
  client.exec('PRAGMA foreign_keys = ON');
  (kv() as unknown as { clearAll: () => void }).clearAll();
  useSettings.setState({ ...initialSettings });
  useActiveWorkout.setState({
    workout: null,
    hydrated: false,
    mode: 'live',
    editWorkoutId: null,
    frozenDurationS: 0,
    targets: {},
    restOverrides: {},
    summaryDraft: null,
    finishOptions: null,
    lastRemovedExerciseId: null,
  });
  useLoggerUi.setState({ focusedField: null, draft: '', pristine: false, supersetPick: null });
  useTimer.setState({ active: null });
  at(T0);
}

/** Restores the real clock. Call it in `afterAll`. */
export function releaseClock(): void {
  setSystemTime();
}

export const world = {
  db,
  schema,
  /** Store handles — `world.workout()` is the live state, `world.act` the actions. */
  workout: () => useActiveWorkout.getState().workout,
  act: () => useActiveWorkout.getState(),
  timer: () => useTimer.getState(),
  ui: () => useLoggerUi.getState(),
  settings: () => getSettings(),
  setSettings: (patch: Partial<ReturnType<typeof getSettings>>) => useSettings.setState(patch),
  flush: flushPendingSetWrites,
};
