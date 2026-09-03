// Strava import (ticket T-102, spec 16.5 + 16.7): pull cardio activities into
// the calendar as private completed workouts. Opt-in (`stravaImportEnabled`),
// requires the extra `activity:read` scope, pulls only new activities since
// the last import, never re-publishes them (`stravaState: 'sent'` so T-101's
// guards skip them). Quota discipline: at most one import per foreground,
// at most once every 6 h unless forced (spec 16.5 "lisser dans le temps").
//
// Pure parts (`mapSportType`, `activityToWorkoutTree`) are unit-tested; the
// network part talks to `stravaFetch` (T-100) through injectable seams so bun
// tests can inject a fake fetch.

import { insertCompletedWorkout, workoutByStravaActivityId } from '@/db/repo/workouts';
import type { AppDb } from '@/db/types';
import { useSettings } from '@/store/settings';
import { stravaFetch } from './api';
import { hasReadScope, loadTokens } from './tokens';

/** Minimum delay between two automatic imports (spec 16.5). */
export const STRAVA_IMPORT_MIN_INTERVAL_MS = 6 * 3600_000;

export interface StravaActivity {
  id: number;
  name: string;
  sport_type: string;
  type?: string;
  start_date_local: string;
  elapsed_time: number;
  moving_time: number;
  distance: number;
}

export interface ImportSettings {
  stravaConnected: boolean;
  stravaImportEnabled: boolean;
  stravaLastImportAt: number | null;
}

/** Injectable seams: the app uses the defaults, tests inject fakes. */
export interface ImportDeps {
  now?: () => number;
  fetchFn?: typeof fetch;
  getImportSettings?: () => ImportSettings;
  setLastImportAt?: (ms: number) => void;
}

interface ResolvedImportDeps {
  now: () => number;
  fetchFn?: typeof fetch;
  getImportSettings: () => ImportSettings;
  setLastImportAt: (ms: number) => void;
}

function resolveDeps(deps: ImportDeps = {}): ResolvedImportDeps {
  const s = useSettings.getState();
  return {
    now: deps.now ?? Date.now,
    fetchFn: deps.fetchFn,
    getImportSettings:
      deps.getImportSettings ??
      (() => ({
        stravaConnected: s.stravaConnected,
        stravaImportEnabled: s.stravaImportEnabled,
        stravaLastImportAt: s.stravaLastImportAt,
      })),
    setLastImportAt: deps.setLastImportAt ?? ((ms: number) => useSettings.getState().set({ stravaLastImportAt: ms })),
  };
}

/**
 * Map a Strava `sport_type` to a catalogue cardio exercise id (spec 16,
 * ticket T-102). Returns `null` for anything else (skipped with a counter).
 * `course-exterieur` exists in the catalogue (T-044), so runs map there
 * rather than to `course-tapis`.
 */
export function mapSportType(sportType: string): string | null {
  switch (sportType) {
    case 'Run':
    case 'TrailRun':
    case 'VirtualRun':
      return 'course-exterieur';
    case 'Ride':
    case 'VirtualRide':
    case 'GravelRide':
    case 'MountainBikeRide':
    case 'EBikeRide':
      return 'velo';
    case 'Rowing':
      return 'rameur';
    case 'Walk':
    case 'Hike':
      return 'marche';
    case 'Swim':
      return 'natation';
    default:
      return null;
  }
}

export interface ImportWorkoutTree {
  workout: {
    title: string;
    startedAt: number;
    endedAt: number;
    visibility: 'private';
    importSource: 'strava';
    stravaActivityId: number;
    stravaState: 'sent';
  };
  exercises: {
    exerciseId: string;
    position: number;
    sets: {
      position: number;
      setType: 'N';
      distanceM: number | null;
      durationS: number | null;
      completed: boolean;
      completedAt: number;
    }[];
  }[];
}

/**
 * Pure: a Strava activity → a completed private cardio workout tree (ticket
 * T-102 §"Data model"). One `workout_exercises` row with one cardio
 * `workout_sets` row (`distanceM`, `durationS = moving_time`,
 * `completed: true`). Throws on unknown sport types (the caller skips those).
 */
export function activityToWorkoutTree(activity: StravaActivity, deviceId: string): ImportWorkoutTree {
  void deviceId;
  const exerciseId = mapSportType(activity.sport_type);
  if (!exerciseId) throw new Error('unsupported_sport_type');
  const parsed = Date.parse(activity.start_date_local);
  const startedAt = Number.isFinite(parsed) ? parsed : Date.now();
  const elapsedS = activity.elapsed_time ?? activity.moving_time ?? 0;
  const movingS = activity.moving_time ?? elapsedS;
  const endedAt = startedAt + Math.max(0, elapsedS) * 1000;
  const distanceM = activity.distance ?? 0;
  return {
    workout: {
      title: activity.name,
      startedAt,
      endedAt,
      visibility: 'private',
      importSource: 'strava',
      stravaActivityId: activity.id,
      stravaState: 'sent',
    },
    exercises: [
      {
        exerciseId,
        position: 0,
        sets: [
          {
            position: 0,
            setType: 'N',
            distanceM,
            durationS: movingS,
            completed: true,
            completedAt: endedAt,
          },
        ],
      },
    ],
  };
}

export interface ImportResult {
  imported: number;
  skipped: number;
}

/**
 * Import new Strava activities (ticket T-102 plan step 1). Guards: the import
 * toggle must be on, the grant must be connected with `activity:read`, and at
 * least 6 h must have passed since the last import unless `force`. Paginated
 * fetch (`per_page=50` until a short page); existing ids and unmapped sports
 * are skipped; `stravaLastImportAt = now` on success. Never throws for the
 * guard cases (returns zeros); network/auth errors propagate to the caller.
 */
export async function importStravaActivities(
  db: AppDb,
  opts: { force?: boolean } & ImportDeps = {},
): Promise<ImportResult> {
  const { force, ...depOpts } = opts;
  const d = resolveDeps(depOpts);
  const settings = d.getImportSettings();
  if (!settings.stravaImportEnabled) return { imported: 0, skipped: 0 };
  if (!settings.stravaConnected) return { imported: 0, skipped: 0 };
  const tokens = await loadTokens();
  if (!tokens || !hasReadScope(tokens)) return { imported: 0, skipped: 0 };
  const started = d.now();
  if (!force && settings.stravaLastImportAt != null && started - settings.stravaLastImportAt < STRAVA_IMPORT_MIN_INTERVAL_MS) {
    return { imported: 0, skipped: 0 };
  }

  const after = settings.stravaLastImportAt != null ? Math.floor(settings.stravaLastImportAt / 1000) : 0;
  let imported = 0;
  let skipped = 0;
  let page = 1;
  for (;;) {
    const res = await stravaFetch(`/athlete/activities?after=${after}&per_page=50&page=${page}`, {}, { fetchFn: d.fetchFn });
    const json = (await res.json()) as unknown;
    const activities = Array.isArray(json) ? (json as StravaActivity[]) : [];
    for (const activity of activities) {
      if (typeof activity?.id !== 'number') {
        skipped += 1;
        continue;
      }
      if (workoutByStravaActivityId(db, activity.id)) {
        skipped += 1;
        continue;
      }
      let tree: ImportWorkoutTree;
      try {
        tree = activityToWorkoutTree(activity, '');
      } catch {
        skipped += 1;
        continue;
      }
      insertCompletedWorkout(db, tree as never, { skipRecompute: true });
      imported += 1;
    }
    if (activities.length < 50) break;
    page += 1;
  }
  d.setLastImportAt(d.now());
  return { imported, skipped };
}
