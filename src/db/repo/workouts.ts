// Workouts repository — the heart of the logger.
// Every function takes db first. No RN imports. See docs/REPOSITORIES.md.

import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';

import { epley1RM, isWorkingSet, setVolumeKg } from '@/domain/calc';
import { buildBests, detectRecords, finalRecords, recordSetIndices, emptyBests, weightKey } from '@/domain/records';
import type { PrKind } from '@/domain/enums';
import {
  workouts,
  workoutExercises,
  workoutSets,
  workoutPhotos,
  personalRecords,
} from '@/db/schema';
import type { AppDb } from '@/db/types';
import { notDeleted, stampCreate, stampDelete, stampUpdate } from '@/db/repo/_util';
import { newId, now } from '@/lib/ids';
import { measureTypeOf } from '@/db/repo/exercises';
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

  const exercises = exRows.map((we) => {
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .orderBy(asc(workoutSets.position))
      .all() as (typeof workoutSets.$inferSelect)[];
    return { ...we, sets };
  });

  const photos = db
    .select()
    .from(workoutPhotos)
    .where(and(eq(workoutPhotos.workoutId, w.id), isNull(workoutPhotos.deletedAt)))
    .orderBy(asc(workoutPhotos.position))
    .all() as (typeof workoutPhotos.$inferSelect)[];

  return { ...w, exercises, photos };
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
  const workoutsOrdered = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt)))
    .orderBy(desc(workouts.startedAt))
    .all() as (typeof workouts.$inferSelect)[];

  for (const w of workoutsOrdered) {
    if (opts.excludeWorkoutId && w.id === opts.excludeWorkoutId) continue;
    const we = db
      .select()
      .from(workoutExercises)
      .where(and(eq(workoutExercises.workoutId, w.id), eq(workoutExercises.exerciseId, exerciseId), isNull(workoutExercises.deletedAt)))
      .get() as typeof workoutExercises.$inferSelect | undefined;
    if (!we) continue;
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .orderBy(asc(workoutSets.position))
      .all() as (typeof workoutSets.$inferSelect)[];
    // Return sets ordered by position, all set types
    return sets;
  }
  return [];
}

// ── finishWorkout ────────────────────────────────────────────────────────

export function finishWorkout(
  db: AppDb,
  workoutId: string,
  opts: { endedAt: number; title?: string; description?: string | null; visibility?: import('@/domain/enums').Visibility; startedAt?: number; dropUncompleted?: boolean; completeAll?: boolean },
): { workout: typeof workouts.$inferSelect; records: (import('@/domain/records').RecordHit & { exerciseId: string })[] } {
  const w = db.select().from(workouts).where(eq(workouts.id, workoutId)).get() as typeof workouts.$inferSelect | undefined;
  if (!w) throw new Error('Workout not found');
  if (w.deletedAt != null) throw new Error('Workout deleted');

  // Handle uncompleted sets
  const exRows = db
    .select()
    .from(workoutExercises)
    .where(and(eq(workoutExercises.workoutId, workoutId), isNull(workoutExercises.deletedAt)))
    .all() as (typeof workoutExercises.$inferSelect)[];

  const exerciseIds = exRows.map((e) => e.exerciseId);

  for (const we of exRows) {
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .all() as (typeof workoutSets.$inferSelect)[];
    for (const s of sets) {
      if (!s.completed) {
        if (opts.dropUncompleted) {
          deleteSet(db, s.id);
        } else if (opts.completeAll) {
          completeSet(db, s.id);
        }
      }
    }
  }

  // Re-fetch after potential deletions/completions
  const freshExRows = db
    .select()
    .from(workoutExercises)
    .where(and(eq(workoutExercises.workoutId, workoutId), isNull(workoutExercises.deletedAt)))
    .all() as (typeof workoutExercises.$inferSelect)[];

  const allHits: (import('@/domain/records').RecordHit & { exerciseId: string })[] = [];

  // For each exercise compute detectRecords
  for (const we of freshExRows) {
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .orderBy(asc(workoutSets.position))
      .all() as (typeof workoutSets.$inferSelect)[];

    const mt = measureTypeOf(db, we.exerciseId);
    const setLikes = sets.map((s) => ({
      setType: s.setType as import('@/domain/enums').SetType,
      completed: !!s.completed,
      weightKg: s.weightKg,
      reps: s.reps,
      durationS: s.durationS,
      distanceM: s.distanceM,
    }));

    const bests = getBests(db, we.exerciseId, { excludeWorkoutId: workoutId });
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
      // Only update if changed? just set
      db.update(workoutSets)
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
    const mt = measureTypeOf(db, we.exerciseId);
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .all() as (typeof workoutSets.$inferSelect)[];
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

  db.update(workouts).set(patch as never).where(eq(workouts.id, workoutId)).run();

  // Recompute records for all involved exercises (ensures derived table consistent)
  const uniqExIds = [...new Set(exerciseIds)];
  if (uniqExIds.length > 0) recomputeRecords(db, uniqExIds);

  const updated = db.select().from(workouts).where(eq(workouts.id, workoutId)).get()! as typeof workouts.$inferSelect;
  return { workout: updated, records: finals as (import('@/domain/records').RecordHit & { exerciseId: string })[] };
}

export function abandonWorkout(db: AppDb, workoutId: string) {
  const del = stampDelete();
  db.update(workouts).set(del as never).where(eq(workouts.id, workoutId)).run();
  const exs = db.select().from(workoutExercises).where(eq(workoutExercises.workoutId, workoutId)).all() as (typeof workoutExercises.$inferSelect)[];
  for (const we of exs) {
    if (we.deletedAt == null) db.update(workoutExercises).set(del as never).where(eq(workoutExercises.id, we.id)).run();
    const sets = db.select().from(workoutSets).where(eq(workoutSets.workoutExerciseId, we.id)).all() as (typeof workoutSets.$inferSelect)[];
    for (const s of sets) if (s.deletedAt == null) db.update(workoutSets).set(del as never).where(eq(workoutSets.id, s.id)).run();
  }
  const photos = db.select().from(workoutPhotos).where(eq(workoutPhotos.workoutId, workoutId)).all() as (typeof workoutPhotos.$inferSelect)[];
  for (const p of photos) if (p.deletedAt == null) db.update(workoutPhotos).set(del as never).where(eq(workoutPhotos.id, p.id)).run();
}

export function deleteWorkout(db: AppDb, workoutId: string): string[] {
  const tree = getWorkout(db, workoutId);
  const exIds = tree ? tree.exercises.map((e) => e.exerciseId) : [];
  abandonWorkout(db, workoutId);
  // Soft delete already via abandon, but ensure workout also? abandon already does.
  if (exIds.length > 0) {
    const uniq = [...new Set(exIds)];
    recomputeRecords(db, uniq);
    return uniq;
  }
  return [];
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

// ── history ──────────────────────────────────────────────────────────────

export function exerciseHistory(
  db: AppDb,
  exerciseId: string,
  opts: { limit?: number; before?: number } = {},
): { workout: typeof workouts.$inferSelect; sets: (typeof workoutSets.$inferSelect)[] }[] {
  let wRows = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt)))
    .orderBy(desc(workouts.startedAt))
    .all() as (typeof workouts.$inferSelect)[];
  if (opts.before != null) wRows = wRows.filter((w) => w.startedAt < opts.before!);
  const result: { workout: typeof workouts.$inferSelect; sets: (typeof workoutSets.$inferSelect)[] }[] = [];
  for (const w of wRows) {
    const we = db
      .select()
      .from(workoutExercises)
      .where(and(eq(workoutExercises.workoutId, w.id), eq(workoutExercises.exerciseId, exerciseId), isNull(workoutExercises.deletedAt)))
      .get() as typeof workoutExercises.$inferSelect | undefined;
    if (!we) continue;
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .orderBy(asc(workoutSets.position))
      .all() as (typeof workoutSets.$inferSelect)[];
    result.push({ workout: w, sets });
    if (opts.limit != null && result.length >= opts.limit) break;
  }
  return result;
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
): typeof workouts.$inferSelect {
  const workoutId = (tree.workout as unknown as { id?: string }).id ?? newId();
  const nowMs = now();
  const wRow = {
    id: workoutId,
    title: tree.workout.title,
    description: (tree.workout as never)['description'] ?? null,
    startedAt: tree.workout.startedAt,
    endedAt: tree.workout.endedAt ?? nowMs,
    status: 'completed' as const,
    routineId: (tree.workout as never)['routineId'] ?? null,
    visibility: (tree.workout as never)['visibility'] ?? 'private',
    volumeKg: 0,
    setCount: 0,
    prCount: 0,
    importSource: (tree.workout as never)['importSource'] ?? null,
    ...stampCreate(),
    createdAt: nowMs,
    updatedAt: nowMs,
  };
  db.insert(workouts).values(wRow as never).run();

  const exerciseIds: string[] = [];
  for (const ex of tree.exercises) {
    const weId = newId();
    db.insert(workoutExercises)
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
      db.insert(workoutSets)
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
          completedAt: (s as never)['completedAt'] ?? nowMs,
          prFlags: (s as never)['prFlags'] ?? [],
          ...stampCreate(),
        } as never)
        .run();
    }
  }

  // Compute aggregates similar to finishWorkout
  let volumeKg = 0;
  let setCount = 0;
  const weRows = db
    .select()
    .from(workoutExercises)
    .where(and(eq(workoutExercises.workoutId, workoutId), isNull(workoutExercises.deletedAt)))
    .all() as (typeof workoutExercises.$inferSelect)[];
  for (const we of weRows) {
    const mt = measureTypeOf(db, we.exerciseId);
    const sets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .all() as (typeof workoutSets.$inferSelect)[];
    for (const s of sets) {
      const like = { setType: s.setType as import('@/domain/enums').SetType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps };
      volumeKg += setVolumeKg(like as import('@/domain/calc').SetLike, mt);
      if (isWorkingSet(like as import('@/domain/calc').SetLike)) setCount++;
    }
  }
  db.update(workouts).set({ volumeKg, setCount, ...stampUpdate() } as never).where(eq(workouts.id, workoutId)).run();

  if (exerciseIds.length > 0) recomputeRecords(db, [...new Set(exerciseIds)]);
  // After recompute, update prCount from final records
  const finalsCount = db
    .select()
    .from(personalRecords)
    .where(eq(personalRecords.workoutId, workoutId))
    .all().length;
  db.update(workouts).set({ prCount: finalsCount, ...stampUpdate() } as never).where(eq(workouts.id, workoutId)).run();

  return db.select().from(workouts).where(eq(workouts.id, workoutId)).get()! as typeof workouts.$inferSelect;
}

export function startWorkoutFromWorkout(db: AppDb, sourceWorkoutId: string): WorkoutTree {
  const src = getWorkout(db, sourceWorkoutId);
  if (!src) throw new Error('Source workout not found');
  const newW = startWorkout(db, { title: src.title, routineId: src.routineId, startedAt: now() });
  for (const ex of src.exercises) {
    const newWe = addWorkoutExercise(db, newW.id, ex.exerciseId, {
      supersetGroup: ex.supersetGroup,
      note: ex.note,
      restSeconds: ex.restSeconds,
    });
    // Copy sets as uncompleted values
    const sortedSets = [...ex.sets].sort((a, b) => a.position - b.position);
    for (const s of sortedSets) {
      if (s.deletedAt != null) continue;
      addSet(db, newWe.id, {
        setType: s.setType as import('@/domain/enums').SetType,
        weightKg: s.weightKg,
        reps: s.reps,
        durationS: s.durationS,
        distanceM: s.distanceM,
        rpe: s.rpe,
        completed: false,
      } as never);
    }
  }
  return getWorkout(db, newW.id)!;
}

export function replaceWorkoutTree(
  db: AppDb,
  workoutId: string,
  tree: {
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
  const existingWes = db
    .select()
    .from(workoutExercises)
    .where(eq(workoutExercises.workoutId, workoutId))
    .all() as (typeof workoutExercises.$inferSelect)[];

  const inputWeIds = new Set(tree.exercises.filter((e) => e.id).map((e) => e.id!));
  // Soft-delete removed exercises (and their sets)
  for (const we of existingWes) {
    if (!inputWeIds.has(we.id) && we.deletedAt == null) {
      removeWorkoutExercise(db, we.id);
    }
  }

  for (const ex of tree.exercises) {
    let weId = ex.id;
    if (weId && existingWes.some((we) => we.id === weId)) {
      // Update existing
      db.update(workoutExercises)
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
      db.insert(workoutExercises)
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

    const existingSets = db
      .select()
      .from(workoutSets)
      .where(eq(workoutSets.workoutExerciseId, weId!))
      .all() as (typeof workoutSets.$inferSelect)[];
    const inputSetIds = new Set(ex.sets.filter((s) => s.id).map((s) => s.id!));
    for (const s of existingSets) {
      if (!inputSetIds.has(s.id) && s.deletedAt == null) {
        db.update(workoutSets).set(stampDelete() as never).where(eq(workoutSets.id, s.id)).run();
      }
    }
    for (const s of ex.sets) {
      const setId = s.id ?? newId();
      const existing = existingSets.find((es) => es.id === setId);
      if (existing) {
        db.update(workoutSets)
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
        db.insert(workoutSets)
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

  // Update workout updatedAt
  db.update(workouts).set(stampUpdate() as never).where(eq(workouts.id, workoutId)).run();
}
