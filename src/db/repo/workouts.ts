// Workouts repository — the heart of the logger.
// Every function takes db first. No RN imports. See docs/REPOSITORIES.md.

import { and, asc, desc, eq, inArray, isNotNull, isNull } from 'drizzle-orm';

import { isWorkingSet, setVolumeKg } from '@/domain/calc';
import { detectRecords, finalRecords } from '@/domain/records';
import { hasLoggableValues, type SetValues } from '@/domain/placeholders';
import type { PrKind } from '@/domain/enums';
import {
  workouts,
  workoutExercises,
  workoutSets,
  workoutPhotos,
  personalRecords,
} from '@/db/schema';
import type { AppDb } from '@/db/types';
import { stampCreate, stampDelete, stampUpdate } from '@/db/repo/_util';
import { selectCompletedExerciseSets } from '@/db/repo/_history';
import type { ExportRow } from '@/export/csv';
import { newId, now } from '@/lib/ids';
import { deviceId } from '@/lib/device';
import { getExercisePrefs, measureTypeOf } from '@/db/repo/exercises';
import { getRoutine, touchRoutineUsed } from '@/db/repo/routines';
import { recomputeRecords, getBests } from '@/db/repo/records';

export class ActiveWorkoutExistsError extends Error {
  constructor() {
    super('An active workout already exists');
    this.name = 'ActiveWorkoutExistsError';
  }
}

export type WorkoutTree = typeof workouts.$inferSelect & {
  exercises: (typeof workoutExercises.$inferSelect & { sets: (typeof workoutSets.$inferSelect)[] })[];
  photos: (typeof workoutPhotos.$inferSelect)[];
};

/** Previous values carried as targets when repeating a workout (F-005 §6). */
export interface WorkoutTargetSet {
  setId: string;
  repsMin?: number | null;
  repsMax?: number | null;
  weightKg?: number | null;
  rpe?: number | null;
  durationS?: number | null;
  distanceM?: number | null;
}

// ── helpers ────────────────────────────────────────────────────────────

function assembleTree(
  db: AppDb,
  w: typeof workouts.$inferSelect,
): WorkoutTree | null {
  if (!w || w.deletedAt != null) return null;
  const exRows = db
    .select()
    .from(workoutExercises)
    .where(and(eq(workoutExercises.workoutId, w.id), isNull(workoutExercises.deletedAt)))
    .orderBy(asc(workoutExercises.position))
    .all() as (typeof workoutExercises.$inferSelect)[];

  const ids = exRows.map((we) => we.id);
  // G-057: one inArray query for ALL sets of the tree, grouped in JS
  // (pattern of workoutCardPreviews) instead of one select per exercise.
  const setsByExercise = new Map<string, (typeof workoutSets.$inferSelect)[]>();
  if (ids.length > 0) {
    const allSets = db
      .select()
      .from(workoutSets)
      .where(and(inArray(workoutSets.workoutExerciseId, ids), isNull(workoutSets.deletedAt)))
      .orderBy(asc(workoutSets.position))
      .all() as (typeof workoutSets.$inferSelect)[];
    for (const s of allSets) {
      const list = setsByExercise.get(s.workoutExerciseId);
      if (list) list.push(s);
      else setsByExercise.set(s.workoutExerciseId, [s]);
    }
  }

  const exercises = exRows.map((we) => ({ ...we, sets: setsByExercise.get(we.id) ?? [] }));

  const photos = db
    .select()
    .from(workoutPhotos)
    .where(and(eq(workoutPhotos.workoutId, w.id), isNull(workoutPhotos.deletedAt)))
    .orderBy(asc(workoutPhotos.position))
    .all() as (typeof workoutPhotos.$inferSelect)[];

  return { ...w, exercises, photos };
}

function nonDeletedExercises(db: AppDb, workoutId: string) {
  return db
    .select()
    .from(workoutExercises)
    .where(and(eq(workoutExercises.workoutId, workoutId), isNull(workoutExercises.deletedAt)))
    .all() as (typeof workoutExercises.$inferSelect)[];
}

function nonDeletedSets(db: AppDb, workoutExerciseId: string) {
  return db
    .select()
    .from(workoutSets)
    .where(and(eq(workoutSets.workoutExerciseId, workoutExerciseId), isNull(workoutSets.deletedAt)))
    .orderBy(asc(workoutSets.position))
    .all() as (typeof workoutSets.$inferSelect)[];
}

// ── core ───────────────────────────────────────────────────────────────

export function startWorkout(
  db: AppDb,
  opts: { title: string; routineId?: string | null; startedAt?: number },
): typeof workouts.$inferSelect {
  const existing = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'active'), isNull(workouts.deletedAt)))
    .get();
  if (existing) throw new ActiveWorkoutExistsError();
  const id = newId();
  const t = opts.startedAt ?? now();
  const row = {
    id,
    title: opts.title,
    routineId: opts.routineId ?? null,
    startedAt: t,
    status: 'active' as const,
    ...stampCreate(),
  };
  db.insert(workouts).values(row as never).run();
  return db.select().from(workouts).where(eq(workouts.id, id)).get()! as typeof workouts.$inferSelect;
}

export function getActiveWorkout(db: AppDb): WorkoutTree | null {
  const w = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'active'), isNull(workouts.deletedAt)))
    .get() as typeof workouts.$inferSelect | undefined;
  if (!w) return null;
  return assembleTree(db, w);
}

export function getWorkout(db: AppDb, id: string): WorkoutTree | null {
  const w = db.select().from(workouts).where(eq(workouts.id, id)).get() as typeof workouts.$inferSelect | undefined;
  if (!w || w.deletedAt != null) return null;
  return assembleTree(db, w);
}

export function listWorkouts(
  db: AppDb,
  opts: { limit?: number; before?: number; routineId?: string; query?: string } = {},
): (typeof workouts.$inferSelect)[] {
  let rows = db
    .select()
    .from(workouts)
    .where(isNull(workouts.deletedAt))
    .orderBy(desc(workouts.startedAt))
    .all() as (typeof workouts.$inferSelect)[];

  if (opts.routineId) rows = rows.filter((r) => r.routineId === opts.routineId);
  if (opts.before != null) rows = rows.filter((r) => r.startedAt < opts.before!);
  if (opts.query) {
    const q = opts.query.toLowerCase();
    rows = rows.filter((r) => r.title.toLowerCase().includes(q) || (r.description?.toLowerCase().includes(q) ?? false));
  }
  if (opts.limit != null) rows = rows.slice(0, opts.limit);
  return rows;
}

export function lastCompletedWorkout(db: AppDb): WorkoutTree | null {
  const w = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt)))
    .orderBy(desc(workouts.startedAt))
    .get() as typeof workouts.$inferSelect | undefined;
  if (!w) return null;
  return assembleTree(db, w);
}

export function updateWorkout(db: AppDb, id: string, patch: Partial<{ title: string; description: string | null; startedAt: number; endedAt: number | null; visibility: import('@/domain/enums').Visibility; note: string }>) {
  const upd: Record<string, unknown> = { ...stampUpdate() };
  if (patch.title !== undefined) upd['title'] = patch.title;
  if (patch.description !== undefined) upd['description'] = patch.description;
  if (patch.startedAt !== undefined) upd['startedAt'] = patch.startedAt;
  if (patch.endedAt !== undefined) upd['endedAt'] = patch.endedAt;
  if (patch.visibility !== undefined) upd['visibility'] = patch.visibility;
  // note field not in schema, ignore if provided
  if (Object.keys(upd).length > 2) {
    db.update(workouts).set(upd as never).where(eq(workouts.id, id)).run();
  }
  // Editing the date of a completed workout moves it in history ("previous"
  // changes), so its exercises' records are recomputed (F-005 §5).
  if (patch.startedAt !== undefined) {
    const w = db.select().from(workouts).where(eq(workouts.id, id)).get() as typeof workouts.$inferSelect | undefined;
    if (w && w.deletedAt == null && w.status === 'completed') {
      const ids = [...new Set(nonDeletedExercises(db, id).map((e) => e.exerciseId))];
      if (ids.length > 0) recomputeRecords(db, ids);
    }
  }
}

// ── exercises within workout ───────────────────────────────────────────

export function addWorkoutExercise(
  db: AppDb,
  workoutId: string,
  exerciseId: string,
  opts: { position?: number; supersetGroup?: number | null; note?: string | null; restSeconds?: number | null } = {},
): typeof workoutExercises.$inferSelect {
  const existing = db
    .select()
    .from(workoutExercises)
    .where(and(eq(workoutExercises.workoutId, workoutId), isNull(workoutExercises.deletedAt)))
    .all() as (typeof workoutExercises.$inferSelect)[];
  const pos = opts.position ?? (existing.length > 0 ? Math.max(...existing.map((e) => e.position)) + 1 : 0);
  const id = newId();
  const row = {
    id,
    workoutId,
    exerciseId,
    position: pos,
    supersetGroup: opts.supersetGroup ?? null,
    note: opts.note ?? null,
    restSeconds: opts.restSeconds ?? null,
    ...stampCreate(),
  };
  db.insert(workoutExercises).values(row as never).run();
  return db.select().from(workoutExercises).where(eq(workoutExercises.id, id)).get()! as typeof workoutExercises.$inferSelect;
}

export function replaceWorkoutExercise(db: AppDb, workoutExerciseId: string, newExerciseId: string) {
  const we = db.select().from(workoutExercises).where(eq(workoutExercises.id, workoutExerciseId)).get() as typeof workoutExercises.$inferSelect | undefined;
  if (!we) return;
  // Update exerciseId, clear values on sets? Spec 03.3 says keep set targets, clear values. Workout sets have values weightKg etc.
  // We will clear weight/reps/duration/distance/rpe/completed on the sets but keep setType and position.
  db.update(workoutExercises)
    .set({ exerciseId: newExerciseId, ...stampUpdate() } as never)
    .where(eq(workoutExercises.id, workoutExerciseId))
    .run();
  const sets = db.select().from(workoutSets).where(and(eq(workoutSets.workoutExerciseId, workoutExerciseId), isNull(workoutSets.deletedAt))).all() as (typeof workoutSets.$inferSelect)[];
  for (const s of sets) {
    db.update(workoutSets)
      .set(
        {
          weightKg: null,
          reps: null,
          durationS: null,
          distanceM: null,
          rpe: null,
          completed: false,
          completedAt: null,
          prFlags: [],
          ...stampUpdate(),
        } as never,
      )
      .where(eq(workoutSets.id, s.id))
      .run();
  }
}

export function removeWorkoutExercise(db: AppDb, workoutExerciseId: string) {
  const del = stampDelete();
  db.update(workoutExercises).set(del as never).where(eq(workoutExercises.id, workoutExerciseId)).run();
  const sets = db.select().from(workoutSets).where(eq(workoutSets.workoutExerciseId, workoutExerciseId)).all() as (typeof workoutSets.$inferSelect)[];
  for (const s of sets) {
    if (s.deletedAt == null) {
      db.update(workoutSets).set(del as never).where(eq(workoutSets.id, s.id)).run();
    }
  }
}

export function restoreWorkoutExercise(db: AppDb, workoutExerciseId: string) {
  db.update(workoutExercises)
    .set({ deletedAt: null, ...stampUpdate() } as never)
    .where(eq(workoutExercises.id, workoutExerciseId))
    .run();
  const sets = db.select().from(workoutSets).where(eq(workoutSets.workoutExerciseId, workoutExerciseId)).all() as (typeof workoutSets.$inferSelect)[];
  for (const s of sets) {
    if (s.deletedAt != null) {
      db.update(workoutSets)
        .set({ deletedAt: null, ...stampUpdate() } as never)
        .where(eq(workoutSets.id, s.id))
        .run();
    }
  }
}

export function reorderWorkoutExercises(db: AppDb, workoutId: string, orderedIds: string[]) {
  orderedIds.forEach((id, idx) => {
    db.update(workoutExercises)
      .set({ position: idx, ...stampUpdate() } as never)
      .where(eq(workoutExercises.id, id))
      .run();
  });
}

export function setSuperset(db: AppDb, workoutExerciseIds: string[], group: number | null) {
  for (const id of workoutExerciseIds) {
    db.update(workoutExercises)
      .set({ supersetGroup: group, ...stampUpdate() } as never)
      .where(eq(workoutExercises.id, id))
      .run();
  }
}

export function setWorkoutExerciseNote(db: AppDb, workoutExerciseId: string, note: string | null) {
  db.update(workoutExercises)
    .set({ note, ...stampUpdate() } as never)
    .where(eq(workoutExercises.id, workoutExerciseId))
    .run();
}

// ── sets ─────────────────────────────────────────────────────────────────

export function addSet(
  db: AppDb,
  workoutExerciseId: string,
  partial?: Partial<typeof workoutSets.$inferInsert>,
): typeof workoutSets.$inferSelect {
  if (partial) {
    const id = newId();
    const existing = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, workoutExerciseId), isNull(workoutSets.deletedAt)))
      .all() as (typeof workoutSets.$inferSelect)[];
    const pos = partial.position ?? (existing.length > 0 ? Math.max(...existing.map((s) => s.position)) + 1 : 0);
    const row = {
      id,
      workoutExerciseId,
      position: pos,
      setType: (partial.setType as import('@/domain/enums').SetType) ?? 'N',
      weightKg: (partial.weightKg as number | null) ?? null,
      reps: (partial.reps as number | null) ?? null,
      durationS: (partial.durationS as number | null) ?? null,
      distanceM: (partial.distanceM as number | null) ?? null,
      rpe: (partial.rpe as number | null) ?? null,
      completed: (partial.completed as boolean) ?? false,
      completedAt: (partial.completedAt as number | null) ?? null,
      prFlags: (partial.prFlags as PrKind[] | undefined) ?? [],
      ...stampCreate(),
    };
    db.insert(workoutSets).values(row as never).run();
    return db.select().from(workoutSets).where(eq(workoutSets.id, id)).get()! as typeof workoutSets.$inferSelect;
  }

  // Without partial: copy from last non-deleted set
  const sets = db
    .select()
    .from(workoutSets)
    .where(and(eq(workoutSets.workoutExerciseId, workoutExerciseId), isNull(workoutSets.deletedAt)))
    .orderBy(asc(workoutSets.position))
    .all() as (typeof workoutSets.$inferSelect)[];
  const last = sets[sets.length - 1];
  const pos = last ? last.position + 1 : 0;
  const id = newId();
  let setType: import('@/domain/enums').SetType = 'N';
  let weightKg: number | null = null;
  let reps: number | null = null;
  let durationS: number | null = null;
  let distanceM: number | null = null;
  if (last) {
    setType = last.setType === 'W' ? 'N' : (last.setType as import('@/domain/enums').SetType);
    weightKg = last.weightKg;
    reps = last.reps;
    durationS = last.durationS;
    distanceM = last.distanceM;
  }
  const row = {
    id,
    workoutExerciseId,
    position: pos,
    setType,
    weightKg,
    reps,
    durationS,
    distanceM,
    completed: false,
    completedAt: null,
    prFlags: [],
    ...stampCreate(),
  };
  db.insert(workoutSets).values(row as never).run();
  return db.select().from(workoutSets).where(eq(workoutSets.id, id)).get()! as typeof workoutSets.$inferSelect;
}

export function updateSet(db: AppDb, setId: string, patch: Partial<{ weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null; setType: import('@/domain/enums').SetType }>) {
  const upd: Record<string, unknown> = { ...stampUpdate() };
  if (patch.weightKg !== undefined) upd['weightKg'] = patch.weightKg;
  if (patch.reps !== undefined) upd['reps'] = patch.reps;
  if (patch.durationS !== undefined) upd['durationS'] = patch.durationS;
  if (patch.distanceM !== undefined) upd['distanceM'] = patch.distanceM;
  if (patch.rpe !== undefined) upd['rpe'] = patch.rpe;
  if (patch.setType !== undefined) upd['setType'] = patch.setType;
  db.update(workoutSets).set(upd as never).where(eq(workoutSets.id, setId)).run();
}

export function completeSet(db: AppDb, setId: string, values?: Partial<{ weightKg: number | null; reps: number | null; durationS: number | null; distanceM: number | null; rpe: number | null; setType: import('@/domain/enums').SetType }>, completedAt?: number) {
  const patch: Record<string, unknown> = { completed: true, completedAt: completedAt ?? now(), prFlags: [], ...stampUpdate() };
  if (values?.weightKg !== undefined) patch['weightKg'] = values.weightKg;
  if (values?.reps !== undefined) patch['reps'] = values.reps;
  if (values?.durationS !== undefined) patch['durationS'] = values.durationS;
  if (values?.distanceM !== undefined) patch['distanceM'] = values.distanceM;
  if (values?.rpe !== undefined) patch['rpe'] = values.rpe;
  if (values?.setType !== undefined) patch['setType'] = values.setType;
  db.update(workoutSets).set(patch as never).where(eq(workoutSets.id, setId)).run();
}

export function uncompleteSet(db: AppDb, setId: string) {
  db.update(workoutSets)
    .set({ completed: false, completedAt: null, prFlags: [], ...stampUpdate() } as never)
    .where(eq(workoutSets.id, setId))
    .run();
}

export function deleteSet(db: AppDb, setId: string) {
  db.update(workoutSets).set(stampDelete() as never).where(eq(workoutSets.id, setId)).run();
}

export function restoreSet(db: AppDb, setId: string) {
  db.update(workoutSets)
    .set({ deletedAt: null, ...stampUpdate() } as never)
    .where(eq(workoutSets.id, setId))
    .run();
}

// ── previousPerformance ──────────────────────────────────────────────────

export function previousPerformance(
  db: AppDb,
  exerciseId: string,
  opts: { excludeWorkoutId?: string } = {},
): (typeof workoutSets.$inferSelect)[] {
  // One join for the whole history; the latest non-excluded workout wins.
  const rows = selectCompletedExerciseSets(db, [exerciseId]);
  let latestId: string | null = null;
  for (let i = rows.length - 1; i >= 0; i--) {
    const wid = rows[i]!.workout.id;
    if (opts.excludeWorkoutId && wid === opts.excludeWorkoutId) continue;
    latestId = wid;
    break;
  }
  if (latestId == null) return [];
  return rows.filter((r) => r.workout.id === latestId).map((r) => r.set);
}

// ── finishWorkout ────────────────────────────────────────────────────────

/**
 * "Validate all", for one unvalidated set: it takes its placeholder values
 * where it is empty. A set that is still empty is a blank row, not a
 * performance — it is removed (soft delete) instead of saved as completed.
 * Returns true when the set was completed.
 */
function completeOrDropSet(
  db: AppDb,
  s: typeof workoutSets.$inferSelect,
  measureType: import('@/domain/enums').MeasureType,
  fill: Partial<SetValues> = {},
): boolean {
  const filled = {
    weightKg: s.weightKg ?? fill.weightKg ?? null,
    reps: s.reps ?? fill.reps ?? null,
    durationS: s.durationS ?? fill.durationS ?? null,
    distanceM: s.distanceM ?? fill.distanceM ?? null,
  };
  if (hasLoggableValues(filled, measureType)) {
    completeSet(db, s.id, filled);
    return true;
  }
  deleteSet(db, s.id);
  return false;
}

/**
 * "Validate all" before the summary (spec 03 §3.10a): every unvalidated set of
 * the workout is completed with its placeholder values (`fill`, by set id) or,
 * when it has nothing to log, soft-deleted. The workout stays active.
 */
export function validateAllSets(db: AppDb, workoutId: string, fill: Record<string, Partial<SetValues>> = {}): { completed: number; removed: number } {
  return db.transaction((tx) => {
    let completed = 0;
    let removed = 0;
    for (const we of nonDeletedExercises(tx, workoutId)) {
      const measureType = measureTypeOf(tx, we.exerciseId);
      for (const s of nonDeletedSets(tx, we.id)) {
        if (s.completed) continue;
        if (completeOrDropSet(tx, s, measureType, fill[s.id])) completed += 1;
        else removed += 1;
      }
    }
    return { completed, removed };
  });
}

export function finishWorkout(
  db: AppDb,
  workoutId: string,
  opts: { endedAt: number; title?: string; description?: string | null; visibility?: import('@/domain/enums').Visibility; startedAt?: number; dropUncompleted?: boolean; completeAll?: boolean; fill?: Record<string, Partial<SetValues>> },
): { workout: typeof workouts.$inferSelect; records: (import('@/domain/records').RecordHit & { exerciseId: string })[] } {
  return db.transaction((tx) => {
    const w = tx.select().from(workouts).where(eq(workouts.id, workoutId)).get() as typeof workouts.$inferSelect | undefined;
    if (!w) throw new Error('Workout not found');
    if (w.deletedAt != null) throw new Error('Workout deleted');
    if (w.status !== 'active') throw new Error('Cannot finish a workout that is not active');
    const startedAt = opts.startedAt ?? w.startedAt;
    if (opts.endedAt < startedAt) throw new Error('endedAt is before startedAt');

    // Handle uncompleted sets
    const exRows = nonDeletedExercises(tx, workoutId);
    const exerciseIds = exRows.map((e) => e.exerciseId);

    for (const we of exRows) {
      const sets = nonDeletedSets(tx, we.id);
      for (const s of sets) {
        if (!s.completed) {
          if (opts.dropUncompleted) {
            deleteSet(tx, s.id);
          } else if (opts.completeAll) {
            completeOrDropSet(tx, s, measureTypeOf(tx, we.exerciseId), opts.fill?.[s.id]);
          }
        }
      }
    }

    // Re-fetch after potential deletions/completions
    const freshExRows = nonDeletedExercises(tx, workoutId);

    const allHits: (import('@/domain/records').RecordHit & { exerciseId: string })[] = [];

    // For each exercise compute detectRecords
    for (const we of freshExRows) {
      const sets = nonDeletedSets(tx, we.id);

      const mt = measureTypeOf(tx, we.exerciseId);
      const setLikes = sets.map((s) => ({
        setType: s.setType as import('@/domain/enums').SetType,
        completed: !!s.completed,
        weightKg: s.weightKg,
        reps: s.reps,
        durationS: s.durationS,
        distanceM: s.distanceM,
      }));

      const bests = getBests(tx, we.exerciseId, { excludeWorkoutId: workoutId });
      const hits = detectRecords(setLikes, mt, bests);
      // Write prFlags on sets
      const flagsByIdx = new Map<number, Set<PrKind>>();
      for (const h of hits) {
        if (h.setIndex == null) continue;
        if (!flagsByIdx.has(h.setIndex)) flagsByIdx.set(h.setIndex, new Set());
        flagsByIdx.get(h.setIndex)!.add(h.kind);
      }
      for (let i = 0; i < sets.length; i++) {
        const flags = flagsByIdx.get(i);
        const prFlags = flags ? [...flags] : [];
        tx.update(workoutSets)
          .set({ prFlags } as never)
          .where(eq(workoutSets.id, sets[i]!.id))
          .run();
      }

      for (const h of hits) {
        allHits.push({ ...h, exerciseId: we.exerciseId });
      }
    }

    // Compute aggregates
    let volumeKg = 0;
    let setCount = 0;
    for (const we of freshExRows) {
      const mt = measureTypeOf(tx, we.exerciseId);
      const sets = nonDeletedSets(tx, we.id);
      for (const s of sets) {
        const like = {
          setType: s.setType as import('@/domain/enums').SetType,
          completed: !!s.completed,
          weightKg: s.weightKg,
          reps: s.reps,
        };
        volumeKg += setVolumeKg(like as import('@/domain/calc').SetLike, mt);
        if (isWorkingSet(like as import('@/domain/calc').SetLike)) setCount++;
      }
    }
    const finals = finalRecords(allHits);
    const prCount = finals.length;

    const patch: Record<string, unknown> = {
      status: 'completed',
      endedAt: opts.endedAt,
      volumeKg,
      setCount,
      prCount,
      ...stampUpdate(),
    };
    if (opts.title !== undefined) patch['title'] = opts.title;
    if (opts.description !== undefined) patch['description'] = opts.description;
    if (opts.visibility !== undefined) patch['visibility'] = opts.visibility;
    if (opts.startedAt !== undefined) patch['startedAt'] = opts.startedAt;

    tx.update(workouts).set(patch as never).where(eq(workouts.id, workoutId)).run();

    // Recompute records for all involved exercises (ensures derived table consistent)
    const uniqExIds = [...new Set(exerciseIds)];
    if (uniqExIds.length > 0) recomputeRecords(tx, uniqExIds);

    const updated = tx.select().from(workouts).where(eq(workouts.id, workoutId)).get()! as typeof workouts.$inferSelect;
    return { workout: updated, records: finals as (import('@/domain/records').RecordHit & { exerciseId: string })[] };
  });
}

export function abandonWorkout(db: AppDb, workoutId: string) {
  return db.transaction((tx) => {
    const del = stampDelete();
    tx.update(workouts).set(del as never).where(eq(workouts.id, workoutId)).run();
    const exs = tx.select().from(workoutExercises).where(eq(workoutExercises.workoutId, workoutId)).all() as (typeof workoutExercises.$inferSelect)[];
    for (const we of exs) {
      if (we.deletedAt == null) tx.update(workoutExercises).set(del as never).where(eq(workoutExercises.id, we.id)).run();
      const sets = tx.select().from(workoutSets).where(eq(workoutSets.workoutExerciseId, we.id)).all() as (typeof workoutSets.$inferSelect)[];
      for (const s of sets) if (s.deletedAt == null) tx.update(workoutSets).set(del as never).where(eq(workoutSets.id, s.id)).run();
    }
    const photos = tx.select().from(workoutPhotos).where(eq(workoutPhotos.workoutId, workoutId)).all() as (typeof workoutPhotos.$inferSelect)[];
    for (const p of photos) if (p.deletedAt == null) tx.update(workoutPhotos).set(del as never).where(eq(workoutPhotos.id, p.id)).run();
  });
}

export function deleteWorkout(db: AppDb, workoutId: string): string[] {
  return db.transaction((tx) => {
    const tree = getWorkout(tx, workoutId);
    const exIds = tree ? tree.exercises.map((e) => e.exerciseId) : [];
    abandonWorkout(tx, workoutId);
    if (exIds.length > 0) {
      const uniq = [...new Set(exIds)];
      recomputeRecords(tx, uniq);
      return uniq;
    }
    return [];
  });
}

/**
 * Undo of a workout deletion (the toast on the history list): brings back the
 * workout and exactly what that deletion removed, then recomputes records.
 *
 * `abandonWorkout` stamps the workout and every child it deletes with one
 * timestamp. Only children carrying that same timestamp come back: a set or
 * an exercise the user had removed earlier (during the session, at finish, in
 * an edit) was not part of this deletion and stays removed.
 */
export function restoreWorkout(db: AppDb, workoutId: string) {
  return db.transaction((tx) => {
    const w = tx.select().from(workouts).where(eq(workouts.id, workoutId)).get() as typeof workouts.$inferSelect | undefined;
    if (!w || w.deletedAt == null) return;
    const deletedWithWorkout = (row: { deletedAt: number | null }) => row.deletedAt === w.deletedAt;
    const revive = () => ({ deletedAt: null, ...stampUpdate() }) as never;

    tx.update(workouts).set(revive()).where(eq(workouts.id, workoutId)).run();
    const exs = tx.select().from(workoutExercises).where(eq(workoutExercises.workoutId, workoutId)).all() as (typeof workoutExercises.$inferSelect)[];
    const exIds: string[] = [];
    for (const we of exs) {
      if (we.deletedAt != null && !deletedWithWorkout(we)) continue;
      if (we.deletedAt != null) tx.update(workoutExercises).set(revive()).where(eq(workoutExercises.id, we.id)).run();
      exIds.push(we.exerciseId);
      const sets = tx.select().from(workoutSets).where(eq(workoutSets.workoutExerciseId, we.id)).all() as (typeof workoutSets.$inferSelect)[];
      for (const s of sets) {
        if (deletedWithWorkout(s)) tx.update(workoutSets).set(revive()).where(eq(workoutSets.id, s.id)).run();
      }
    }
    const photos = tx.select().from(workoutPhotos).where(eq(workoutPhotos.workoutId, workoutId)).all() as (typeof workoutPhotos.$inferSelect)[];
    for (const p of photos) {
      if (deletedWithWorkout(p)) tx.update(workoutPhotos).set(revive()).where(eq(workoutPhotos.id, p.id)).run();
    }
    if (exIds.length > 0) recomputeRecords(tx, [...new Set(exIds)]);
  });
}

// ── Strava publish queue (spec 16.4, ticket T-101) ──────────────────────

/** Flag a workout for publication: attempts reset, due immediately. */
export function markStravaPending(db: AppDb, id: string) {
  db.update(workouts)
    .set({ stravaState: 'pending', stravaAttempts: 0, stravaNextAttemptAt: now(), ...stampUpdate() } as never)
    .where(eq(workouts.id, id))
    .run();
}

/** The activity is on Strava: never touch it again (spec 16.1, guard 2). */
export function markStravaSent(db: AppDb, id: string, activityId: number) {
  db.update(workouts)
    .set({ stravaState: 'sent', stravaActivityId: activityId, stravaNextAttemptAt: null, ...stampUpdate() } as never)
    .where(eq(workouts.id, id))
    .run();
}

/**
 * Record a failed publish attempt: the counter increments by one; `failed`
 * moves the row to `failed` (visible Retry in Réglages), otherwise it stays
 * `pending` with its next backoff slot.
 */
export function markStravaAttempt(db: AppDb, id: string, opts: { nextAttemptAt: number | null; failed: boolean }) {
  const row = db.select().from(workouts).where(eq(workouts.id, id)).get() as typeof workouts.$inferSelect | undefined;
  if (!row) return;
  db.update(workouts)
    .set(
      {
        stravaState: opts.failed ? 'failed' : 'pending',
        stravaAttempts: (row.stravaAttempts ?? 0) + 1,
        stravaNextAttemptAt: opts.nextAttemptAt,
        ...stampUpdate(),
      } as never,
    )
    .where(eq(workouts.id, id))
    .run();
}

/** HTTP 429 pushes the row to the next day WITHOUT counting as an attempt (spec 16.4). */
export function markStravaRateLimited(db: AppDb, id: string, nextAttemptAt: number) {
  db.update(workouts)
    .set({ stravaState: 'pending', stravaNextAttemptAt: nextAttemptAt, ...stampUpdate() } as never)
    .where(eq(workouts.id, id))
    .run();
}

/**
 * Rows this device may publish now: `pending`, slot reached, not deleted,
 * created by this device (spec 16.1, guard 1).
 */
export function listStravaDue(db: AppDb, nowMs: number): (typeof workouts.$inferSelect)[] {
  const me = deviceId();
  const rows = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.stravaState, 'pending'), isNull(workouts.deletedAt)))
    .all() as (typeof workouts.$inferSelect)[];
  return rows.filter((r) => r.deviceId === me && (r.stravaNextAttemptAt ?? 0) <= nowMs);
}

/**
 * Dedupe lookup for the Strava import (T-102): the workout already imported
 * from this activity id, if any (unique index `workouts_strava_idx`).
 */
export function workoutByStravaActivityId(db: AppDb, activityId: number): (typeof workouts.$inferSelect) | null {
  const row = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.stravaActivityId, activityId), isNull(workouts.deletedAt)))
    .get() as (typeof workouts.$inferSelect) | undefined;
  return row ?? null;
}

/** Abandoned rows after 5 attempts, newest first — the Réglages retry list. */
export function listStravaFailed(db: AppDb): (typeof workouts.$inferSelect)[] {
  const rows = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.stravaState, 'failed'), isNull(workouts.deletedAt)))
    .orderBy(desc(workouts.startedAt))
    .all() as (typeof workouts.$inferSelect)[];
  return rows;
}

// ── export (T-072) ───────────────────────────────────────────────────────

/**
 * One joined row per set for the CSV export (spec 09 › Données): a single
 * query over workouts ⋈ workout_exercises ⋈ workout_sets, soft-deleted rows
 * excluded, ordered by started_at then position (ticket T-072).
 */
export function exportRows(db: AppDb): ExportRow[] {
  return db
    .select({
      workoutTitle: workouts.title,
      startedAt: workouts.startedAt,
      endedAt: workouts.endedAt,
      workoutDescription: workouts.description,
      exerciseId: workoutExercises.exerciseId,
      supersetGroup: workoutExercises.supersetGroup,
      exerciseNote: workoutExercises.note,
      setIndex: workoutSets.position,
      setType: workoutSets.setType,
      weightKg: workoutSets.weightKg,
      reps: workoutSets.reps,
      distanceM: workoutSets.distanceM,
      durationS: workoutSets.durationS,
      rpe: workoutSets.rpe,
    })
    .from(workouts)
    .innerJoin(workoutExercises, eq(workoutExercises.workoutId, workouts.id))
    .innerJoin(workoutSets, eq(workoutSets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        isNull(workouts.deletedAt),
        isNull(workoutExercises.deletedAt),
        isNull(workoutSets.deletedAt),
      ),
    )
    .orderBy(asc(workouts.startedAt), asc(workoutExercises.position), asc(workoutSets.position))
    .all();
}

// ── home cards preview ────────────────────────────────────────────────

export interface WorkoutCardPreviewExercise {
  exerciseId: string;
  /** working set count (warm-ups excluded) */
  setCount: number;
}
export interface WorkoutCardPreview {
  workoutId: string;
  exercises: WorkoutCardPreviewExercise[];
  exerciseCount: number;
  photoUri: string | null;
}

/** One query per table for the home feed: exercise lines + working-set counts + first photo. */
export function workoutCardPreviews(db: AppDb, workoutIds: string[]): Record<string, WorkoutCardPreview> {
  const out: Record<string, WorkoutCardPreview> = {};
  if (workoutIds.length === 0) return out;
  for (const wid of workoutIds) out[wid] = { workoutId: wid, exercises: [], exerciseCount: 0, photoUri: null };

  const weRows = db
    .select()
    .from(workoutExercises)
    .where(and(inArray(workoutExercises.workoutId, workoutIds), isNull(workoutExercises.deletedAt)))
    .orderBy(asc(workoutExercises.position))
    .all() as (typeof workoutExercises.$inferSelect)[];
  const weIds = weRows.map((we) => we.id);
  const setCount = new Map<string, number>();
  if (weIds.length > 0) {
    const setRows = db
      .select()
      .from(workoutSets)
      .where(and(inArray(workoutSets.workoutExerciseId, weIds), isNull(workoutSets.deletedAt)))
      .all() as (typeof workoutSets.$inferSelect)[];
    for (const s of setRows) {
      if (!s.completed || s.setType === 'W') continue;
      setCount.set(s.workoutExerciseId, (setCount.get(s.workoutExerciseId) ?? 0) + 1);
    }
  }
  for (const we of weRows) {
    // G-071: skip exercises with no completed working sets (all dropped at
    // finish) so the home card never lists "0 × …"; exerciseCount counts
    // only exercises with at least one completed set.
    const completed = setCount.get(we.id) ?? 0;
    if (completed === 0) continue;
    out[we.workoutId]!.exercises.push({ exerciseId: we.exerciseId, setCount: completed });
  }
  const photoRows = db
    .select()
    .from(workoutPhotos)
    .where(and(inArray(workoutPhotos.workoutId, workoutIds), isNull(workoutPhotos.deletedAt)))
    .orderBy(asc(workoutPhotos.position))
    .all() as (typeof workoutPhotos.$inferSelect)[];
  for (const p of photoRows) {
    if (out[p.workoutId]!.photoUri == null) out[p.workoutId]!.photoUri = p.uri;
  }
  for (const wid of workoutIds) out[wid]!.exerciseCount = out[wid]!.exercises.length;
  return out;
}

// ── photos ───────────────────────────────────────────────────────────────

export function addWorkoutPhoto(db: AppDb, workoutId: string, uri: string) {
  const existing = db
    .select()
    .from(workoutPhotos)
    .where(and(eq(workoutPhotos.workoutId, workoutId), isNull(workoutPhotos.deletedAt)))
    .all() as (typeof workoutPhotos.$inferSelect)[];
  const pos = existing.length > 0 ? Math.max(...existing.map((p) => p.position)) + 1 : 0;
  const id = newId();
  const row = {
    id,
    workoutId,
    uri,
    position: pos,
    ...stampCreate(),
  };
  db.insert(workoutPhotos).values(row as never).run();
  return db.select().from(workoutPhotos).where(eq(workoutPhotos.id, id)).get()! as typeof workoutPhotos.$inferSelect;
}

export function removeWorkoutPhoto(db: AppDb, photoId: string) {
  db.update(workoutPhotos).set(stampDelete() as never).where(eq(workoutPhotos.id, photoId)).run();
}

/** One live workout photo row (for the lazy photo-binary sync, T-083). */
export function getWorkoutPhoto(db: AppDb, id: string): (typeof workoutPhotos.$inferSelect) | null {
  const row = db.select().from(workoutPhotos).where(eq(workoutPhotos.id, id)).get() as typeof workoutPhotos.$inferSelect | undefined;
  return row ?? null;
}

/**
 * Live workout photos whose JPEG was never uploaded (`driveFileId IS NULL`):
 * the upload queue of `syncPhotos` (T-083). At most the caller uploads 10
 * per sync run.
 */
export function listPhotosMissingDriveId(db: AppDb): (typeof workoutPhotos.$inferSelect)[] {
  return db
    .select()
    .from(workoutPhotos)
    .where(and(isNull(workoutPhotos.deletedAt), isNull(workoutPhotos.driveFileId)))
    .all() as (typeof workoutPhotos.$inferSelect)[];
}

/**
 * Live workout photos already backed up (`driveFileId NOT NULL`): candidates
 * for a lazy download. Whether the local file is actually missing is checked
 * by the caller with `File.exists` (T-083) — SQLite cannot know it.
 */
export function listPhotosMissingLocalFile(db: AppDb): (typeof workoutPhotos.$inferSelect)[] {
  return db
    .select()
    .from(workoutPhotos)
    .where(and(isNull(workoutPhotos.deletedAt), isNotNull(workoutPhotos.driveFileId)))
    .all() as (typeof workoutPhotos.$inferSelect)[];
}

/**
 * Soft-deleted workout photos whose Drive binary still exists: `syncPhotos`
 * deletes the Drive file, then clears `driveFileId` (T-083).
 */
export function listPhotosDeletedWithDriveId(db: AppDb): (typeof workoutPhotos.$inferSelect)[] {
  return db
    .select()
    .from(workoutPhotos)
    .where(and(isNotNull(workoutPhotos.deletedAt), isNotNull(workoutPhotos.driveFileId)))
    .all() as (typeof workoutPhotos.$inferSelect)[];
}

/** Store (or clear with `null`) the Drive file id of a workout photo row. */
export function setPhotoDriveId(
  db: AppDb,
  table: 'workout_photos' | 'progress_photos',
  id: string,
  driveFileId: string | null,
) {
  if (table !== 'workout_photos') return;
  db.update(workoutPhotos)
    .set({ driveFileId, ...stampUpdate() } as never)
    .where(eq(workoutPhotos.id, id))
    .run();
}

// ── history ──────────────────────────────────────────────────────────────

export function exerciseHistory(
  db: AppDb,
  exerciseId: string,
  opts: { limit?: number; before?: number } = {},
): { workout: typeof workouts.$inferSelect; sets: (typeof workoutSets.$inferSelect)[] }[] {
  // One join for the whole history, grouped per workout in JS (newest first).
  const rows = selectCompletedExerciseSets(db, [exerciseId]);
  const groups: { workout: typeof workouts.$inferSelect; sets: (typeof workoutSets.$inferSelect)[] }[] = [];
  const indexByWorkout = new Map<string, number>();
  for (const r of rows) {
    if (opts.before != null && r.workout.startedAt >= opts.before) continue;
    let idx = indexByWorkout.get(r.workout.id);
    if (idx == null) {
      idx = groups.length;
      indexByWorkout.set(r.workout.id, idx);
      groups.push({ workout: r.workout, sets: [] });
    }
    groups[idx]!.sets.push(r.set);
  }
  groups.reverse();
  if (opts.limit != null) return groups.slice(0, opts.limit);
  return groups;
}

// ── insertCompletedWorkout & helpers ───────────────────────────────────

export function insertCompletedWorkout(
  db: AppDb,
  tree: {
    workout: Partial<typeof workouts.$inferSelect> & { title: string; startedAt: number; endedAt?: number | null };
    exercises: {
      exerciseId: string;
      position: number;
      supersetGroup?: number | null;
      note?: string | null;
      sets: Partial<typeof workoutSets.$inferSelect>[];
    }[];
  },
  opts: { skipRecompute?: boolean } = {},
): typeof workouts.$inferSelect {
  return db.transaction((tx) => {
    const workoutId = (tree.workout as unknown as { id?: string }).id ?? newId();
    const nowMs = now();
    const endedAt = tree.workout.endedAt ?? nowMs;
    const wRow = {
      id: workoutId,
      title: tree.workout.title,
      description: (tree.workout as never)['description'] ?? null,
      startedAt: tree.workout.startedAt,
      endedAt,
      status: 'completed' as const,
      routineId: (tree.workout as never)['routineId'] ?? null,
      visibility: (tree.workout as never)['visibility'] ?? 'private',
      volumeKg: 0,
      setCount: 0,
      prCount: 0,
      importSource: (tree.workout as never)['importSource'] ?? null,
      stravaActivityId: (tree.workout as never)['stravaActivityId'] ?? null,
      stravaState: (tree.workout as never)['stravaState'] ?? 'none',
      ...stampCreate(),
      createdAt: nowMs,
      updatedAt: nowMs,
    };
    tx.insert(workouts).values(wRow as never).run();

    const exerciseIds: string[] = [];
    for (const ex of tree.exercises) {
      const weId = newId();
      tx.insert(workoutExercises)
        .values({
          id: weId,
          workoutId,
          exerciseId: ex.exerciseId,
          position: ex.position,
          supersetGroup: ex.supersetGroup ?? null,
          note: ex.note ?? null,
          ...stampCreate(),
        } as never)
        .run();
      exerciseIds.push(ex.exerciseId);
      for (let i = 0; i < ex.sets.length; i++) {
        const s = ex.sets[i]!;
        const setId = (s as unknown as { id?: string }).id ?? newId();
        tx.insert(workoutSets)
          .values({
            id: setId,
            workoutExerciseId: weId,
            position: (s as never)['position'] ?? i,
            setType: (s as never)['setType'] ?? 'N',
            weightKg: (s as never)['weightKg'] ?? null,
            reps: (s as never)['reps'] ?? null,
            durationS: (s as never)['durationS'] ?? null,
            distanceM: (s as never)['distanceM'] ?? null,
            rpe: (s as never)['rpe'] ?? null,
            completed: (s as never)['completed'] ?? true,
            completedAt: (s as never)['completedAt'] ?? endedAt,
            prFlags: (s as never)['prFlags'] ?? [],
            ...stampCreate(),
          } as never)
          .run();
      }
    }

    // Compute aggregates similar to finishWorkout
    let volumeKg = 0;
    let setCount = 0;
    const weRows = nonDeletedExercises(tx, workoutId);
    for (const we of weRows) {
      const mt = measureTypeOf(tx, we.exerciseId);
      const sets = nonDeletedSets(tx, we.id);
      for (const s of sets) {
        const like = { setType: s.setType as import('@/domain/enums').SetType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps };
        volumeKg += setVolumeKg(like as import('@/domain/calc').SetLike, mt);
        if (isWorkingSet(like as import('@/domain/calc').SetLike)) setCount++;
      }
    }
    tx.update(workouts).set({ volumeKg, setCount, ...stampUpdate() } as never).where(eq(workouts.id, workoutId)).run();

    if (!opts.skipRecompute && exerciseIds.length > 0) {
      recomputeRecords(tx, [...new Set(exerciseIds)]);
      // After recompute, update prCount from final records
      const finalsCount = tx
        .select()
        .from(personalRecords)
        .where(eq(personalRecords.workoutId, workoutId))
        .all().length;
      tx.update(workouts).set({ prCount: finalsCount, ...stampUpdate() } as never).where(eq(workouts.id, workoutId)).run();
    }

    return tx.select().from(workouts).where(eq(workouts.id, workoutId)).get()! as typeof workouts.$inferSelect;
  });
}

export function startWorkoutFromWorkout(db: AppDb, sourceWorkoutId: string): WorkoutTree {
  // Like repeatLast in the store, previous values travel as TARGETS, not as
  // real values: the new sets start empty (null) and uncompleted. The caller
  // (detail "Répéter") stores the source values as targets.
  return db.transaction((tx) => {
    const src = getWorkout(tx, sourceWorkoutId);
    if (!src) throw new Error('Source workout not found');
    const newW = startWorkout(tx, { title: src.title, routineId: src.routineId, startedAt: now() });
    for (const ex of src.exercises) {
      const newWe = addWorkoutExercise(tx, newW.id, ex.exerciseId, {
        supersetGroup: ex.supersetGroup,
        note: ex.note,
        restSeconds: ex.restSeconds,
      });
      // Copy sets as uncompleted placeholders (no values carried over)
      const sortedSets = [...ex.sets].sort((a, b) => a.position - b.position);
      for (const s of sortedSets) {
        if (s.deletedAt != null) continue;
        addSet(tx, newWe.id, {
          setType: s.setType as import('@/domain/enums').SetType,
          weightKg: null,
          reps: null,
          durationS: null,
          distanceM: null,
          rpe: null,
          completed: false,
        } as never);
      }
    }
    return getWorkout(tx, newW.id)!;
  });
}

/**
 * Start a workout from a routine: targets stay as placeholders (null values),
 * previous/rest context is returned for the store. One transaction (F-005 §3).
 */
export function startWorkoutFromRoutine(
  db: AppDb,
  routineId: string,
): { tree: WorkoutTree; targets: Record<string, WorkoutTargetSet[]>; restOverrides: Record<string, number> } {
  return db.transaction((tx) => {
    const active = tx
      .select()
      .from(workouts)
      .where(and(eq(workouts.status, 'active'), isNull(workouts.deletedAt)))
      .get();
    if (active) throw new ActiveWorkoutExistsError();
    const routine = getRoutine(tx, routineId);
    if (!routine) throw new Error('Routine not found');
    const w = startWorkout(tx, { title: routine.title, routineId });
    const targets: Record<string, WorkoutTargetSet[]> = {};
    const restOverrides: Record<string, number> = {};
    for (const re of routine.exercises) {
      const prefs = getExercisePrefs(tx, re.exerciseId);
      const note = re.note ?? prefs?.note ?? null;
      const restSeconds = re.restSeconds ?? prefs?.restSeconds ?? null;
      const we = addWorkoutExercise(tx, w.id, re.exerciseId, {
        supersetGroup: re.supersetGroup,
        note,
        restSeconds,
      });
      if (re.restSeconds != null) restOverrides[we.id] = re.restSeconds;
      const list: WorkoutTargetSet[] = [];
      for (const rs of re.sets) {
        const s = addSet(tx, we.id, {
          setType: rs.setType,
          weightKg: null,
          reps: null,
          durationS: null,
          distanceM: null,
          rpe: null,
          completed: false,
        } as unknown as Partial<import('@/db/schema').WorkoutSet>);
        list.push({
          setId: s.id,
          repsMin: rs.targetRepsMin,
          repsMax: rs.targetRepsMax,
          weightKg: rs.targetWeightKg,
          rpe: rs.targetRpe,
          durationS: rs.targetDurationS,
          distanceM: rs.targetDistanceM,
        });
      }
      targets[we.id] = list;
    }
    touchRoutineUsed(tx, routineId);
    const tree = getActiveWorkout(tx);
    if (!tree) throw new Error('Failed to start from routine');
    return { tree, targets, restOverrides };
  });
}

export function replaceWorkoutTree(
  db: AppDb,
  workoutId: string,
  tree: {
    title?: string;
    description?: string | null;
    startedAt?: number;
    endedAt?: number | null;
    visibility?: import('@/domain/enums').Visibility;
    exercises: {
      id?: string;
      exerciseId: string;
      position: number;
      supersetGroup?: number | null;
      note?: string | null;
      restSeconds?: number | null;
      sets: {
        id?: string;
        position: number;
        setType: import('@/domain/enums').SetType;
        weightKg?: number | null;
        reps?: number | null;
        durationS?: number | null;
        distanceM?: number | null;
        rpe?: number | null;
        completed?: boolean;
      }[];
    }[];
  },
) {
  return db.transaction((tx) => {
    const beforeIds = tx
      .select()
      .from(workoutExercises)
      .where(eq(workoutExercises.workoutId, workoutId))
      .all()
      .map((we) => (we as typeof workoutExercises.$inferSelect))
      .filter((we) => we.deletedAt == null)
      .map((we) => we.exerciseId);

    const existingWes = tx
      .select()
      .from(workoutExercises)
      .where(eq(workoutExercises.workoutId, workoutId))
      .all() as (typeof workoutExercises.$inferSelect)[];

    const inputWeIds = new Set(tree.exercises.filter((e) => e.id).map((e) => e.id!));
    // Soft-delete removed exercises (and their sets)
    for (const we of existingWes) {
      if (!inputWeIds.has(we.id) && we.deletedAt == null) {
        removeWorkoutExercise(tx, we.id);
      }
    }

    for (const ex of tree.exercises) {
      let weId = ex.id;
      if (weId && existingWes.some((we) => we.id === weId)) {
        // Update existing
        tx.update(workoutExercises)
          .set(
            {
              exerciseId: ex.exerciseId,
              position: ex.position,
              supersetGroup: ex.supersetGroup ?? null,
              note: ex.note ?? null,
              restSeconds: ex.restSeconds ?? null,
              deletedAt: null,
              ...stampUpdate(),
            } as never,
          )
          .where(eq(workoutExercises.id, weId))
          .run();
      } else {
        weId = ex.id ?? newId();
        tx.insert(workoutExercises)
          .values({
            id: weId,
            workoutId,
            exerciseId: ex.exerciseId,
            position: ex.position,
            supersetGroup: ex.supersetGroup ?? null,
            note: ex.note ?? null,
            restSeconds: ex.restSeconds ?? null,
            ...stampCreate(),
          } as never)
          .run();
      }

      const existingSets = tx
        .select()
        .from(workoutSets)
        .where(eq(workoutSets.workoutExerciseId, weId!))
        .all() as (typeof workoutSets.$inferSelect)[];
      const inputSetIds = new Set(ex.sets.filter((s) => s.id).map((s) => s.id!));
      for (const s of existingSets) {
        if (!inputSetIds.has(s.id) && s.deletedAt == null) {
          tx.update(workoutSets).set(stampDelete() as never).where(eq(workoutSets.id, s.id)).run();
        }
      }
      for (const s of ex.sets) {
        const setId = s.id ?? newId();
        const existing = existingSets.find((es) => es.id === setId);
        if (existing) {
          tx.update(workoutSets)
            .set(
              {
                position: s.position,
                setType: s.setType,
                weightKg: s.weightKg ?? null,
                reps: s.reps ?? null,
                durationS: s.durationS ?? null,
                distanceM: s.distanceM ?? null,
                rpe: s.rpe ?? null,
                completed: s.completed ?? false,
                deletedAt: null,
                ...stampUpdate(),
              } as never,
            )
            .where(eq(workoutSets.id, setId))
            .run();
        } else {
          tx.insert(workoutSets)
            .values({
              id: setId,
              workoutExerciseId: weId!,
              position: s.position,
              setType: s.setType,
              weightKg: s.weightKg ?? null,
              reps: s.reps ?? null,
              durationS: s.durationS ?? null,
              distanceM: s.distanceM ?? null,
              rpe: s.rpe ?? null,
              completed: s.completed ?? false,
              prFlags: [],
              ...stampCreate(),
            } as never)
            .run();
        }
      }
    }

    // Recompute cached aggregates (W sets excluded from volume, like finishWorkout).
    const w = tx.select().from(workouts).where(eq(workouts.id, workoutId)).get() as typeof workouts.$inferSelect | undefined;
    // Header fields edited through the summary screen (T-024 edit mode).
    const headerPatch: Record<string, unknown> = {};
    if (tree.title !== undefined) headerPatch['title'] = tree.title;
    if (tree.description !== undefined) headerPatch['description'] = tree.description;
    if (tree.startedAt !== undefined) headerPatch['startedAt'] = tree.startedAt;
    if (tree.endedAt !== undefined) headerPatch['endedAt'] = tree.endedAt;
    if (tree.visibility !== undefined) headerPatch['visibility'] = tree.visibility;
    const afterWes = nonDeletedExercises(tx, workoutId);
    let volumeKg = 0;
    let setCount = 0;
    for (const we of afterWes) {
      const mt = measureTypeOf(tx, we.exerciseId);
      const sets = nonDeletedSets(tx, we.id);
      for (const s of sets) {
        const like = {
          setType: s.setType as import('@/domain/enums').SetType,
          completed: !!s.completed,
          weightKg: s.weightKg,
          reps: s.reps,
        };
        volumeKg += setVolumeKg(like as import('@/domain/calc').SetLike, mt);
        if (isWorkingSet(like as import('@/domain/calc').SetLike)) setCount++;
      }
      // Completed workouts stamp completedAt on completed sets missing it.
      if (w?.status === 'completed') {
        const stamp = tree.endedAt ?? w.endedAt ?? now();
        for (const s of sets) {
          if (s.completed && s.completedAt == null) {
            tx.update(workoutSets)
              .set({ completedAt: stamp, ...stampUpdate() } as never)
              .where(eq(workoutSets.id, s.id))
              .run();
          }
        }
      }
    }
    tx.update(workouts).set({ volumeKg, setCount, ...headerPatch, ...stampUpdate() } as never).where(eq(workouts.id, workoutId)).run();

    // Records for the union of exercises before and after the edit.
    const afterIds = afterWes.map((we) => we.exerciseId);
    const union = [...new Set([...beforeIds, ...afterIds])];
    if (union.length > 0) recomputeRecords(tx, union);
  });
}
