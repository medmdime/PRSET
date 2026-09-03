// Health sync triggers (ticket T-113, specs 07.5 + 09 › Intégrations).
//
// - after `finishWorkout` → `onWorkoutSaved` writes a strength-training
//   session (duration + estimated kcal) when connected and enabled;
// - `addMeasurement(kind: 'weight')` → `onWeightAdded` writes the weigh-in
//   to Health when the source of truth is PRSET;
// - on foreground → `pullWeightIfNeeded` imports the latest Health weight
//   when the source of truth is Santé (never loops: `shouldImportHealthWeight`).
//
// Every entry is guarded by settings + `isAvailable()` and never throws: a
// Health failure must never break a save.

import { addMeasurement, latestByKind } from '@/db/repo/measurements';
import { getWorkout } from '@/db/repo/workouts';
import type { AppDb } from '@/db/types';
import { estimateKcal, HEALTH_FALLBACK_WEIGHT_KG, shouldImportHealthWeight } from '@/domain/calc';
import { useSettings } from '@/store/settings';

import { getHealth, type HealthAdapter } from './index';

export interface HealthSyncSettings {
  healthConnected: boolean;
  healthWriteWorkouts: boolean;
  healthWeightSource: 'prset' | 'health' | null;
}

export interface HealthSyncDeps {
  adapter?: HealthAdapter;
  settings?: HealthSyncSettings;
  onSynced?: (patch: { healthLastWeightSyncAt: number }) => void;
  now?: () => number;
}

function resolveDeps(deps: HealthSyncDeps = {}): Required<HealthSyncDeps> {
  const s = useSettings.getState();
  return {
    adapter: deps.adapter ?? getHealth(),
    settings: deps.settings ?? {
      healthConnected: s.healthConnected,
      healthWriteWorkouts: s.healthWriteWorkouts,
      healthWeightSource: s.healthWeightSource,
    },
    onSynced: deps.onSynced ?? ((patch) => useSettings.getState().set(patch)),
    now: deps.now ?? Date.now,
  };
}

/**
 * Write a saved workout to Health as Traditional Strength Training
 * (iOS) / ExerciseSession type 70 (Android) with duration + `estimateKcal`.
 * Returns the external id, or null when skipped/failed.
 */
export async function onWorkoutSaved(db: AppDb, workoutId: string, deps: HealthSyncDeps = {}): Promise<string | null> {
  const { adapter, settings } = resolveDeps(deps);
  try {
    if (!settings.healthConnected || !settings.healthWriteWorkouts) return null;
    if (!(await adapter.isAvailable())) return null;
    const tree = getWorkout(db, workoutId);
    if (!tree || tree.status !== 'completed') return null;
    const endedAt = tree.endedAt ?? tree.startedAt;
    if (!(endedAt > tree.startedAt)) return null;
    const latest = latestByKind(db).weight;
    const weightKg = latest && latest.value > 0 ? latest.value : HEALTH_FALLBACK_WEIGHT_KG;
    const kcal = estimateKcal(weightKg, Math.round((endedAt - tree.startedAt) / 1000));
    return await adapter.writeWorkout({ startedAt: tree.startedAt, endedAt, kcal, title: tree.title });
  } catch {
    return null;
  }
}

/** Mirror a PRSET weigh-in into Health (source = PRSET). Never throws. */
export async function onWeightAdded(kg: number, at: number, deps: HealthSyncDeps = {}): Promise<void> {
  const { adapter, settings, onSynced, now } = resolveDeps(deps);
  try {
    if (!settings.healthConnected || settings.healthWeightSource !== 'prset') return;
    if (!(kg > 0)) return;
    if (!(await adapter.isAvailable())) return;
    await adapter.writeWeight(kg, at);
    onSynced({ healthLastWeightSyncAt: now() });
  } catch {
    // A failed write retries on the next weigh-in; the save flow is unaffected.
  }
}

/**
 * Foreground pull (source = Santé): import the latest Health weight when it
 * is strictly newer than the last local weigh-in. Nothing is written back.
 */
export async function pullWeightIfNeeded(db: AppDb, deps: HealthSyncDeps = {}): Promise<boolean> {
  const { adapter, settings, onSynced, now } = resolveDeps(deps);
  try {
    if (!settings.healthConnected || settings.healthWeightSource !== 'health') return false;
    if (!(await adapter.isAvailable())) return false;
    const remote = await adapter.readLatestWeight();
    if (!remote) return false;
    const localRow = latestByKind(db).weight;
    const local = localRow ? { kg: localRow.value, at: localRow.measuredAt } : null;
    if (!shouldImportHealthWeight(local, remote)) return false;
    addMeasurement(db, { kind: 'weight', value: remote.kg, measuredAt: remote.at });
    onSynced({ healthLastWeightSyncAt: now() });
    return true;
  } catch {
    return false;
  }
}
