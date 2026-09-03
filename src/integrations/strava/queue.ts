// Strava publish queue (spec 16, ticket T-101): guards, enqueue, processor
// with backoff, edit sync. Every SQLite write goes through `db/repo/`; every
// network call through `stravaFetch` (T-100). Never throws out of
// `processQueue` (a background trigger must not crash the app).

import { formatISO } from 'date-fns';
import { eq, isNull } from 'drizzle-orm';

import { resolveExercise } from '@/catalog/index';
import { exercises, workouts, type Workout } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { measureTypeOf } from '@/db/repo/exercises';
import { listRecords } from '@/db/repo/records';
import {
  getWorkout,
  listStravaDue,
  markStravaAttempt,
  markStravaPending,
  markStravaRateLimited,
  markStravaSent,
} from '@/db/repo/workouts';
import { workoutDurationS, type WeightUnit } from '@/domain/calc';
import type { MeasureType } from '@/domain/enums';
import { deviceId } from '@/lib/device';
import { useSettings } from '@/store/settings';
import { stravaFetch, StravaRateLimitError } from './api';
import { nextAttempt, STRAVA_RATE_LIMIT_DELAY_S } from './backoff';
import { buildDescription, type DescriptionExercise, type DescriptionRecord } from './description';
import { StravaAuthError } from './oauth';

export interface PublishSettings {
  stravaConnected: boolean;
  stravaAutoPublish: boolean;
}

/** Injectable seams: the app uses the defaults, tests inject fakes. */
export interface QueueDeps {
  now?: () => number;
  thisDevice?: () => string;
  getPublishSettings?: () => PublishSettings;
  fetchFn?: typeof fetch;
  unit?: WeightUnit;
  locale?: 'fr' | 'en';
}

type ResolvedDeps = Required<QueueDeps>;

function resolveDeps(deps: QueueDeps = {}): ResolvedDeps {
  const s = useSettings.getState();
  return {
    now: deps.now ?? Date.now,
    thisDevice: deps.thisDevice ?? deviceId,
    getPublishSettings: deps.getPublishSettings ??
      (() => ({ stravaConnected: s.stravaConnected, stravaAutoPublish: s.stravaAutoPublish })),
    fetchFn: deps.fetchFn ?? fetch,
    unit: deps.unit ?? s.weightUnit,
    locale: deps.locale ?? (s.language === 'en' ? 'en' : 'fr'),
  };
}

export type PublishableWorkout = Pick<Workout, 'visibility' | 'deviceId' | 'stravaActivityId' | 'stravaState'>;

/**
 * Pure publish decision (spec 16.1 + 16.6): connected, per-workout override
 * (falling back to the global auto-publish setting), never private, only the
 * device that created the workout, never twice. (spec §16.1, §16.6)
 */
export function shouldPublish(
  w: PublishableWorkout,
  s: PublishSettings,
  thisDevice: string,
  override?: boolean,
): boolean {
  if (!s.stravaConnected) return false;
  if (!(override ?? s.stravaAutoPublish)) return false;
  if (w.visibility === 'private') return false;
  if (w.deviceId !== thisDevice) return false;
  if (w.stravaActivityId != null) return false;
  if (w.stravaState === 'sent') return false;
  return true;
}

/** Flag a finished workout for publication when the guards pass. */
export async function enqueueWorkout(
  db: AppDb,
  workoutId: string,
  override?: boolean,
  deps: QueueDeps = {},
): Promise<void> {
  const d = resolveDeps(deps);
  const row = db.select().from(workouts).where(eq(workouts.id, workoutId)).get() as Workout | undefined;
  if (!row || row.deletedAt != null) return;
  if (shouldPublish(row, d.getPublishSettings(), d.thisDevice(), override)) markStravaPending(db, workoutId);
}

interface PublishPayload {
  name: string;
  startDateLocal: string;
  elapsedTime: number;
  description: string;
}

/** Assemble the POST fields from the workout tree + its records (spec 16.2 + 16.3). */
export function buildPayload(db: AppDb, workoutId: string, unit: WeightUnit, locale: 'fr' | 'en', nowMs: number): PublishPayload {
  const tree = getWorkout(db, workoutId);
  if (!tree) throw new Error('Workout not found');
  const customs = db.select().from(exercises).where(isNull(exercises.deletedAt)).all() as (typeof exercises.$inferSelect)[];
  const nameOf = (id: string): string => resolveExercise(id, customs, locale)?.name ?? id;

  const records: DescriptionRecord[] = listRecords(db, { workoutId }).map((r) => ({
    exerciseName: nameOf(r.exerciseId),
    kind: r.kind,
    value: r.value,
    weightKg: r.weightKg ?? undefined,
  }));

  const lines: DescriptionExercise[] = [...tree.exercises]
    .sort((a, b) => a.position - b.position)
    .map((we) => {
      const mt: MeasureType = measureTypeOf(db, we.exerciseId);
      let topWeightKg: number | null = null;
      let topDurationS: number | null = null;
      let workingSets = 0;
      for (const s of we.sets) {
        if (!s.completed || s.setType === 'W' || s.deletedAt != null) continue;
        workingSets++;
        if (s.weightKg != null && (topWeightKg == null || s.weightKg > topWeightKg)) topWeightKg = s.weightKg;
        if (s.durationS != null && (topDurationS == null || s.durationS > topDurationS)) topDurationS = s.durationS;
      }
      return { name: nameOf(we.exerciseId), workingSets, topWeightKg, topDurationS, measureType: mt };
    });

  const durationS = workoutDurationS(tree.startedAt, tree.endedAt ?? nowMs);
  return {
    name: tree.title,
    startDateLocal: formatISO(new Date(tree.startedAt)),
    elapsedTime: durationS,
    description: buildDescription(
      { title: tree.title, durationS, volumeKg: tree.volumeKg ?? 0, setCount: tree.setCount ?? 0, records, exercises: lines },
      unit,
      locale,
    ),
  };
}

let processing = false;

/**
 * Publish every due row, once each. Success stores the activity id; 429
 * pushes to the next day without counting; a revoked grant stops the loop
 * and marks the row failed; any other error follows the backoff. Never
 * throws and never posts the same workout twice (spec §16.1, §16.4, §16.5).
 */
export async function processQueue(db: AppDb, deps: QueueDeps = {}): Promise<void> {
  if (processing) return;
  processing = true;
  try {
    const d = resolveDeps(deps);
    const due = listStravaDue(db, d.now());
    for (const row of due) {
      const fresh = db.select().from(workouts).where(eq(workouts.id, row.id)).get() as Workout | undefined;
      // The row was already queued: only the invariant guards are re-checked
      // here (override=true) so a per-workout opt-in survives a global
      // auto-publish toggle flip, while disconnect / private / sent stops it.
      if (!fresh || !shouldPublish(fresh, d.getPublishSettings(), d.thisDevice(), true)) continue;
      try {
        const payload = buildPayload(db, row.id, d.unit, d.locale, d.now());
        const body = new URLSearchParams({
          name: payload.name,
          sport_type: 'WeightTraining',
          start_date_local: payload.startDateLocal,
          elapsed_time: String(payload.elapsedTime),
          distance: '0',
          description: payload.description,
        }).toString();
        const res = await stravaFetch(
          '/activities',
          { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body },
          { fetchFn: d.fetchFn },
        );
        const json = (await res.json()) as { id: number };
        if (typeof json.id !== 'number') throw new Error('strava_missing_id');
        markStravaSent(db, row.id, json.id);
      } catch (e) {
        if (e instanceof StravaRateLimitError) {
          markStravaRateLimited(db, row.id, d.now() + STRAVA_RATE_LIMIT_DELAY_S * 1000);
          continue;
        }
        if (e instanceof StravaAuthError && e.code === 'revoked') {
          // The grant died at Strava: stop the loop, surface `reconnect`.
          markStravaAttempt(db, row.id, { nextAttemptAt: null, failed: true });
          break;
        }
        const cur = db.select().from(workouts).where(eq(workouts.id, row.id)).get() as Workout | undefined;
        const { nextAttemptAt, failed } = nextAttempt((cur?.stravaAttempts ?? 0) + 1, d.now(), 'error');
        markStravaAttempt(db, row.id, { nextAttemptAt, failed });
      }
    }
  } finally {
    processing = false;
  }
}

/**
 * Push title/description edits to Strava (spec 16.8). No-op unless the
 * workout was published. Throws on network/auth errors — callers
 * fire-and-forget it so an edit never fails because of Strava.
 */
export async function updateActivity(db: AppDb, workoutId: string, deps: QueueDeps = {}): Promise<void> {
  const d = resolveDeps(deps);
  const row = db.select().from(workouts).where(eq(workouts.id, workoutId)).get() as Workout | undefined;
  if (!row || row.stravaState !== 'sent' || row.stravaActivityId == null) return;
  if (!d.getPublishSettings().stravaConnected) return;
  const payload = buildPayload(db, workoutId, d.unit, d.locale, d.now());
  const body = new URLSearchParams({ name: payload.name, description: payload.description }).toString();
  await stravaFetch(
    `/activities/${row.stravaActivityId}`,
    { method: 'PUT', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body },
    { fetchFn: d.fetchFn },
  );
}

/** Manual retry from Réglages: attempts reset, due now, processed at once. */
export async function retryPublish(db: AppDb, workoutId: string, deps: QueueDeps = {}): Promise<void> {
  markStravaPending(db, workoutId);
  await processQueue(db, deps);
}
