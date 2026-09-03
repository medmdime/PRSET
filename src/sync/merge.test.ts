// Tests for the row-LWW merge engine (ticket T-081 §2). Pure: hand-built backups.

import { describe, expect, test } from 'bun:test';

import type { SyncedTableName } from '@/db/schema';
import { DEFAULT_SETTINGS, type Settings } from '@/store/settings';

import { SYNCED_TABLE_NAMES, type BackupFile } from './format';
import { mergeTables, type MergeResult } from './merge';

type SyncRow = Record<string, unknown>;

const row = (id: string, updatedAt: number, extra: SyncRow = {}): SyncRow => ({
  id,
  updatedAt,
  createdAt: 1,
  deletedAt: null,
  deviceId: 'device-a',
  ...extra,
});

const settings = (patch: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, ...patch });

function emptyTables(): BackupFile['tables'] {
  const tables = {} as BackupFile['tables'];
  for (const n of SYNCED_TABLE_NAMES) tables[n] = [];
  return tables;
}

function makeBackup(opts: {
  deviceId?: string;
  settings?: Settings;
  rows?: Partial<{ [K in SyncedTableName]: SyncRow[] }>;
}): BackupFile {
  const tables = emptyTables();
  for (const [name, rows] of Object.entries(opts.rows ?? {})) {
    tables[name as SyncedTableName] = rows as SyncRow[];
  }
  return {
    schemaVersion: 1,
    appVersion: '0.1.0',
    deviceId: opts.deviceId ?? 'device-a',
    exportedAt: 1000,
    settings: opts.settings ?? settings({}),
    tables,
  };
}

const workoutRow = (id: string, updatedAt: number, extra: SyncRow = {}): SyncRow =>
  row(id, updatedAt, { title: 'T', startedAt: 100, status: 'completed', ...extra });

describe('mergeTables conflicts', () => {
  test('same workout id: remote newer wins, local newer wins, tie keeps local', () => {
    const newerRemote = mergeTables(
      makeBackup({ rows: { workouts: [workoutRow('w1', 10, { title: 'Local' })] } }),
      makeBackup({ rows: { workouts: [workoutRow('w1', 20, { title: 'Remote' })] } }),
      { localOnboarded: true },
    );
    expect((newerRemote.merged.workouts[0] as SyncRow)['title']).toBe('Remote');
    expect(newerRemote.changedIds.workouts).toEqual(['w1']);

    const newerLocal = mergeTables(
      makeBackup({ rows: { workouts: [workoutRow('w1', 30, { title: 'Local' })] } }),
      makeBackup({ rows: { workouts: [workoutRow('w1', 20, { title: 'Remote' })] } }),
      { localOnboarded: true },
    );
    expect((newerLocal.merged.workouts[0] as SyncRow)['title']).toBe('Local');
    expect(newerLocal.changedIds.workouts).toEqual([]);

    const tie = mergeTables(
      makeBackup({ rows: { workouts: [workoutRow('w1', 20, { title: 'Local' })] } }),
      makeBackup({ rows: { workouts: [workoutRow('w1', 20, { title: 'Remote' })] } }),
      { localOnboarded: true },
    );
    expect((tie.merged.workouts[0] as SyncRow)['title']).toBe('Local');
    expect(tie.changedIds.workouts).toEqual([]);
  });

  test('delete propagation: newer delete wins in both directions', () => {
    // Remote deleted after the local edit → deleted locally.
    const remoteDelete = mergeTables(
      makeBackup({ rows: { routines: [row('r1', 10, { title: 'Local edit' })] } }),
      makeBackup({ rows: { routines: [row('r1', 20, { deletedAt: 20 })] } }),
      { localOnboarded: true },
    );
    expect((remoteDelete.merged.routines[0] as SyncRow)['deletedAt']).toBe(20);
    expect(remoteDelete.changedIds.routines).toEqual(['r1']);

    // Local delete newer than the remote edit → stays deleted.
    const localDelete = mergeTables(
      makeBackup({ rows: { routines: [row('r1', 30, { deletedAt: 30 })] } }),
      makeBackup({ rows: { routines: [row('r1', 20, { title: 'Remote edit' })] } }),
      { localOnboarded: true },
    );
    expect((localDelete.merged.routines[0] as SyncRow)['deletedAt']).toBe(30);
    expect(localDelete.changedIds.routines).toEqual([]);
  });

  test('new rows on each side are both present; nothing is ever dropped', () => {
    const result = mergeTables(
      makeBackup({
        rows: {
          routines: [row('local-only', 10)],
          workouts: [workoutRow('w1', 10)],
        },
      }),
      makeBackup({
        rows: {
          routines: [row('remote-only', 10)],
          workouts: [workoutRow('w1', 10), workoutRow('w2', 10)],
        },
      }),
      { localOnboarded: true },
    );
    expect(result.merged.routines.map((r) => (r as SyncRow)['id']).sort()).toEqual([
      'local-only',
      'remote-only',
    ]);
    expect(result.merged.workouts.map((r) => (r as SyncRow)['id']).sort()).toEqual(['w1', 'w2']);
    expect(result.changedIds.routines).toEqual(['remote-only']);
    expect(result.changedIds.workouts).toEqual(['w2']);
  });
});

describe('mergeTables settings', () => {
  test('fresh install takes remote settings; onboarded device keeps its own', () => {
    const local = makeBackup({ settings: settings({ username: 'local', weeklyGoal: 3 }) });
    const remote = makeBackup({ settings: settings({ username: 'remote', weeklyGoal: 5 }) });

    expect(mergeTables(local, remote, { localOnboarded: false }).settings.username).toBe('remote');
    expect(mergeTables(local, remote, { localOnboarded: false }).settings.weeklyGoal).toBe(5);

    const kept = mergeTables(local, remote, { localOnboarded: true }).settings;
    expect(kept.username).toBe('local');
    expect(kept.weeklyGoal).toBe(3);
  });
});

describe('mergeTables invariants', () => {
  test('merging a backup into itself is a no-op', () => {
    const backup = makeBackup({
      rows: {
        workouts: [workoutRow('w1', 10), workoutRow('w2', 20, { deletedAt: 20 })],
        routines: [row('r1', 5)],
      },
    });
    const result: MergeResult = mergeTables(backup, backup, { localOnboarded: true });
    for (const name of SYNCED_TABLE_NAMES) {
      expect(result.changedIds[name]).toEqual([]);
      expect(result.merged[name]).toEqual(backup.tables[name]);
    }
  });

  test('inputs are never mutated', () => {
    const local = makeBackup({ rows: { workouts: [workoutRow('w1', 10, { title: 'Local' })] } });
    const remote = makeBackup({ rows: { workouts: [workoutRow('w1', 20, { title: 'Remote' })] } });
    const localJson = JSON.stringify(local);
    const remoteJson = JSON.stringify(remote);
    const result = mergeTables(local, remote, { localOnboarded: true });
    expect(JSON.stringify(local)).toBe(localJson);
    expect(JSON.stringify(remote)).toBe(remoteJson);
    // Mutating the result must not leak back into the inputs.
    (result.merged.workouts[0] as SyncRow)['title'] = 'Changed';
    expect(((local.tables.workouts[0] as SyncRow)['title'] as string)).toBe('Local');
  });
});
