// Routines repository — folders, routines, routine_exercises, routine_sets.
// Implements docs/REPOSITORIES.md contract.

import { and, asc, eq, isNull } from 'drizzle-orm';

import { folders, routines, routineExercises, routineSets, workouts, workoutExercises, workoutSets } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { stampCreate, stampDelete, stampUpdate } from '@/db/repo/_util';
import { newId, now } from '@/lib/ids';

export type RoutineTree = typeof routines.$inferSelect & {
  exercises: (typeof routineExercises.$inferSelect & { sets: (typeof routineSets.$inferSelect)[] })[];
};

export type RoutineExerciseInput = {
  id?: string;
  exerciseId: string;
  position: number;
  supersetGroup?: number | null;
  restSeconds?: number | null;
  note?: string | null;
  sets: {
    id?: string;
    position: number;
    setType: import('@/domain/enums').SetType;
    targetRepsMin?: number | null;
    targetRepsMax?: number | null;
    targetWeightKg?: number | null;
    targetRpe?: number | null;
    targetDurationS?: number | null;
    targetDistanceM?: number | null;
  }[];
};

// ── helpers ────────────────────────────────────────────────────────────

function getRoutineTree(db: AppDb, id: string): RoutineTree | null {
  const r = db.select().from(routines).where(eq(routines.id, id)).get() as typeof routines.$inferSelect | undefined;
  if (!r || r.deletedAt != null) return null;
  const exRows = db
    .select()
    .from(routineExercises)
    .where(and(eq(routineExercises.routineId, id), isNull(routineExercises.deletedAt)))
    .orderBy(asc(routineExercises.position))
    .all() as (typeof routineExercises.$inferSelect)[];
  const exercises = exRows.map((we) => {
    const sets = db
      .select()
      .from(routineSets)
      .where(and(eq(routineSets.routineExerciseId, we.id), isNull(routineSets.deletedAt)))
      .orderBy(asc(routineSets.position))
      .all() as (typeof routineSets.$inferSelect)[];
    return { ...we, sets };
  });
  return { ...r, exercises };
}

// ── routines ───────────────────────────────────────────────────────────

export function createRoutine(db: AppDb, input: { title: string; note?: string | null; folderId?: string | null }): typeof routines.$inferSelect {
  const id = newId();
  // Determine position as max+1 within folder
  const siblings = db
    .select()
    .from(routines)
    .where(isNull(routines.deletedAt))
    .all() as (typeof routines.$inferSelect)[];
  const inFolder = siblings.filter((r) => (r.folderId ?? null) === (input.folderId ?? null));
  const pos = inFolder.length > 0 ? Math.max(...inFolder.map((r) => r.position)) + 1 : 0;
  const row = {
    id,
    title: input.title,
    note: input.note ?? null,
    folderId: input.folderId ?? null,
    position: pos,
    ...stampCreate(),
  };
  db.insert(routines).values(row as never).run();
  return db.select().from(routines).where(eq(routines.id, id)).get()! as typeof routines.$inferSelect;
}

export function updateRoutine(db: AppDb, id: string, patch: Partial<{ title: string; note: string | null; folderId: string | null }>) {
  const upd: Record<string, unknown> = { ...stampUpdate() };
  if (patch.title !== undefined) upd['title'] = patch.title;
  if (patch.note !== undefined) upd['note'] = patch.note;
  if (patch.folderId !== undefined) upd['folderId'] = patch.folderId;
  db.update(routines).set(upd as never).where(eq(routines.id, id)).run();
}

export function getRoutine(db: AppDb, id: string): RoutineTree | null {
  return getRoutineTree(db, id);
}

export function listRoutines(db: AppDb, opts: { includeArchived?: boolean } = {}): RoutineTree[] {
  let rows = db.select().from(routines).where(isNull(routines.deletedAt)).orderBy(asc(routines.position)).all() as (typeof routines.$inferSelect)[];
  if (!opts.includeArchived) rows = rows.filter((r) => r.archivedAt == null);
  // Order by folder then position: folders ordered by position, then routines
  const folderOrder = new Map<string | null, number>();
  const folderRows = db.select().from(folders).where(isNull(folders.deletedAt)).orderBy(asc(folders.position)).all() as (typeof folders.$inferSelect)[];
  folderRows.forEach((f, idx) => folderOrder.set(f.id, idx));
  // null folder (root) first? spec says ordered by folder then position — we put null as -1
  rows.sort((a, b) => {
    const fa = a.folderId == null ? -1 : folderOrder.get(a.folderId) ?? 999;
    const fb = b.folderId == null ? -1 : folderOrder.get(b.folderId) ?? 999;
    if (fa !== fb) return fa - fb;
    return a.position - b.position;
  });
  return rows.map((r) => getRoutineTree(db, r.id)!).filter(Boolean);
}

export function duplicateRoutine(db: AppDb, id: string): typeof routines.$inferSelect {
  return db.transaction((tx) => {
    const src = getRoutineTree(tx, id);
    if (!src) throw new Error('Routine not found');
    const newR = createRoutine(tx, { title: `${src.title} (copie)`, note: src.note, folderId: src.folderId });
    const inputs: RoutineExerciseInput[] = src.exercises.map((ex) => ({
      exerciseId: ex.exerciseId,
      position: ex.position,
      supersetGroup: ex.supersetGroup,
      restSeconds: ex.restSeconds,
      note: ex.note,
      sets: ex.sets.map((s) => ({
        position: s.position,
        setType: s.setType as import('@/domain/enums').SetType,
        targetRepsMin: s.targetRepsMin,
        targetRepsMax: s.targetRepsMax,
        targetWeightKg: s.targetWeightKg,
        targetRpe: s.targetRpe,
        targetDurationS: s.targetDurationS,
        targetDistanceM: s.targetDistanceM,
      })),
    }));
    setRoutineExercises(tx, newR.id, inputs);
    return tx.select().from(routines).where(eq(routines.id, newR.id)).get()! as typeof routines.$inferSelect;
  });
}

export function archiveRoutine(db: AppDb, id: string) {
  db.update(routines).set({ archivedAt: now(), ...stampUpdate() } as never).where(eq(routines.id, id)).run();
}
export function unarchiveRoutine(db: AppDb, id: string) {
  db.update(routines).set({ archivedAt: null, ...stampUpdate() } as never).where(eq(routines.id, id)).run();
}
export function deleteRoutine(db: AppDb, id: string) {
  const del = stampDelete();
  db.update(routines).set(del as never).where(eq(routines.id, id)).run();
  const exs = db.select().from(routineExercises).where(eq(routineExercises.routineId, id)).all() as (typeof routineExercises.$inferSelect)[];
  for (const we of exs) if (we.deletedAt == null) db.update(routineExercises).set(del as never).where(eq(routineExercises.id, we.id)).run();
  for (const we of exs) {
    const sets = db.select().from(routineSets).where(eq(routineSets.routineExerciseId, we.id)).all() as (typeof routineSets.$inferSelect)[];
    for (const s of sets) if (s.deletedAt == null) db.update(routineSets).set(del as never).where(eq(routineSets.id, s.id)).run();
  }
}
export function moveRoutine(db: AppDb, id: string, folderId: string | null) {
  db.update(routines).set({ folderId, ...stampUpdate() } as never).where(eq(routines.id, id)).run();
}
export function reorderRoutines(db: AppDb, folderId: string | null, orderedIds: string[]) {
  orderedIds.forEach((id, idx) => {
    db.update(routines).set({ position: idx, ...stampUpdate() } as never).where(eq(routines.id, id)).run();
  });
}
export function touchRoutineUsed(db: AppDb, id: string) {
  db.update(routines).set({ lastUsedAt: now(), ...stampUpdate() } as never).where(eq(routines.id, id)).run();
}

// ── routine exercises ──────────────────────────────────────────────────

export function setRoutineExercises(db: AppDb, routineId: string, inputs: RoutineExerciseInput[]) {
  return db.transaction((tx) => {
    const existingEx = tx
      .select()
      .from(routineExercises)
      .where(eq(routineExercises.routineId, routineId))
      .all() as (typeof routineExercises.$inferSelect)[];
    const inputIds = new Set(inputs.filter((i) => i.id).map((i) => i.id!));
    // Soft-delete rows whose id is absent
    for (const ex of existingEx) {
      if (!inputIds.has(ex.id) && ex.deletedAt == null) {
        tx.update(routineExercises).set(stampDelete() as never).where(eq(routineExercises.id, ex.id)).run();
        const sets = tx.select().from(routineSets).where(eq(routineSets.routineExerciseId, ex.id)).all() as (typeof routineSets.$inferSelect)[];
        for (const s of sets) if (s.deletedAt == null) tx.update(routineSets).set(stampDelete() as never).where(eq(routineSets.id, s.id)).run();
      }
    }
    for (const input of inputs) {
      let exId = input.id;
      const exists = exId ? existingEx.find((e) => e.id === exId) : undefined;
      if (exists) {
        tx.update(routineExercises)
          .set(
            {
              exerciseId: input.exerciseId,
              position: input.position,
              supersetGroup: input.supersetGroup ?? null,
              restSeconds: input.restSeconds ?? null,
              note: input.note ?? null,
              deletedAt: null,
              ...stampUpdate(),
            } as never,
          )
          .where(eq(routineExercises.id, exId!))
          .run();
      } else {
        exId = input.id ?? newId();
        tx.insert(routineExercises)
          .values({
            id: exId,
            routineId,
            exerciseId: input.exerciseId,
            position: input.position,
            supersetGroup: input.supersetGroup ?? null,
            restSeconds: input.restSeconds ?? null,
            note: input.note ?? null,
            ...stampCreate(),
          } as never)
          .run();
      }
      // Handle sets for this exercise
      const existingSets = tx
        .select()
        .from(routineSets)
        .where(eq(routineSets.routineExerciseId, exId!))
        .all() as (typeof routineSets.$inferSelect)[];
      const inputSetIds = new Set(input.sets.filter((s) => s.id).map((s) => s.id!));
      for (const s of existingSets) {
        if (!inputSetIds.has(s.id) && s.deletedAt == null) {
          tx.update(routineSets).set(stampDelete() as never).where(eq(routineSets.id, s.id)).run();
        }
      }
      for (const s of input.sets) {
        let setId = s.id;
        const existsSet = setId ? existingSets.find((es) => es.id === setId) : undefined;
        if (existsSet) {
          tx.update(routineSets)
            .set(
              {
                position: s.position,
                setType: s.setType,
                targetRepsMin: s.targetRepsMin ?? null,
                targetRepsMax: s.targetRepsMax ?? null,
                targetWeightKg: s.targetWeightKg ?? null,
                targetRpe: s.targetRpe ?? null,
                targetDurationS: s.targetDurationS ?? null,
                targetDistanceM: s.targetDistanceM ?? null,
                deletedAt: null,
                ...stampUpdate(),
              } as never,
            )
            .where(eq(routineSets.id, setId!))
            .run();
        } else {
          setId = s.id ?? newId();
          tx.insert(routineSets)
            .values({
              id: setId,
              routineExerciseId: exId!,
              position: s.position,
              setType: s.setType,
              targetRepsMin: s.targetRepsMin ?? null,
              targetRepsMax: s.targetRepsMax ?? null,
              targetWeightKg: s.targetWeightKg ?? null,
              targetRpe: s.targetRpe ?? null,
              targetDurationS: s.targetDurationS ?? null,
              targetDistanceM: s.targetDistanceM ?? null,
              ...stampCreate(),
            } as never)
            .run();
        }
      }
    }
  });
}

// ── folders ────────────────────────────────────────────────────────────

export function listFolders(db: AppDb): (typeof folders.$inferSelect)[] {
  return db.select().from(folders).where(isNull(folders.deletedAt)).orderBy(asc(folders.position)).all() as (typeof folders.$inferSelect)[];
}

export function createFolder(db: AppDb, name: string): typeof folders.$inferSelect {
  const id = newId();
  const existing = db.select().from(folders).where(isNull(folders.deletedAt)).all() as (typeof folders.$inferSelect)[];
  const pos = existing.length > 0 ? Math.max(...existing.map((f) => f.position)) + 1 : 0;
  const row = { id, name, position: pos, ...stampCreate() };
  db.insert(folders).values(row as never).run();
  return db.select().from(folders).where(eq(folders.id, id)).get()! as typeof folders.$inferSelect;
}
export function renameFolder(db: AppDb, id: string, name: string) {
  db.update(folders).set({ name, ...stampUpdate() } as never).where(eq(folders.id, id)).run();
}
export function deleteFolder(db: AppDb, id: string) {
  db.update(folders).set(stampDelete() as never).where(eq(folders.id, id)).run();
  // routines move to root
  const routinesInFolder = db.select().from(routines).where(eq(routines.folderId, id)).all() as (typeof routines.$inferSelect)[];
  for (const r of routinesInFolder) {
    if (r.deletedAt == null) db.update(routines).set({ folderId: null, ...stampUpdate() } as never).where(eq(routines.id, r.id)).run();
  }
}
export function reorderFolders(db: AppDb, orderedIds: string[]) {
  orderedIds.forEach((id, idx) => {
    db.update(folders).set({ position: idx, ...stampUpdate() } as never).where(eq(folders.id, id)).run();
  });
}

// ── routineFromWorkout etc ─────────────────────────────────────────────

export function routineFromWorkout(db: AppDb, workoutId: string, title?: string): typeof routines.$inferSelect {
  return db.transaction((tx) => {
    // Fetch workout tree-like
    const w = tx.select().from(workouts).where(eq(workouts.id, workoutId)).get() as typeof workouts.$inferSelect | undefined;
    if (!w) throw new Error('Workout not found');
    const routineTitle = title ?? w.title;
    const routine = createRoutine(tx, { title: routineTitle });
    const wExs = tx
      .select()
      .from(workoutExercises)
      .where(and(eq(workoutExercises.workoutId, workoutId), isNull(workoutExercises.deletedAt)))
      .orderBy(asc(workoutExercises.position))
      .all() as (typeof workoutExercises.$inferSelect)[];
    const inputs: RoutineExerciseInput[] = wExs.map((we) => {
      const sets = tx
        .select()
        .from(workoutSets)
        .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
        .orderBy(asc(workoutSets.position))
        .all() as (typeof workoutSets.$inferSelect)[];
      return {
        exerciseId: we.exerciseId,
        position: we.position,
        supersetGroup: we.supersetGroup,
        note: we.note,
        restSeconds: we.restSeconds,
        sets: sets.map((s) => ({
          position: s.position,
          setType: s.setType as import('@/domain/enums').SetType,
          targetRepsMin: s.reps,
          targetRepsMax: s.reps,
          targetWeightKg: s.weightKg,
          targetRpe: s.rpe,
          targetDurationS: s.durationS,
          targetDistanceM: s.distanceM,
        })),
      };
    });
    setRoutineExercises(tx, routine.id, inputs);
    return tx.select().from(routines).where(eq(routines.id, routine.id)).get()! as typeof routines.$inferSelect;
  });
}

export function routineTargetsDiff(
  db: AppDb,
  routineId: string,
  workoutId: string,
): { exerciseId: string; setIndex: number; from: { weightKg?: number | null; repsMin?: number | null; repsMax?: number | null }; to: { weightKg: number | null; reps: number | null } }[] {
  const routine = getRoutineTree(db, routineId);
  if (!routine) throw new Error('Routine not found');
  const workoutExs = db
    .select()
    .from(workoutExercises)
    .where(and(eq(workoutExercises.workoutId, workoutId), isNull(workoutExercises.deletedAt)))
    .all() as (typeof workoutExercises.$inferSelect)[];
  const diffs: ReturnType<typeof routineTargetsDiff> = [];

  for (const re of routine.exercises) {
    const we = workoutExs.find((w) => w.exerciseId === re.exerciseId);
    if (!we) continue;
    const wSets = db
      .select()
      .from(workoutSets)
      .where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt)))
      .orderBy(asc(workoutSets.position))
      .all() as (typeof workoutSets.$inferSelect)[];
    // Filter completed working sets only
    const working = wSets.filter((s) => s.completed && s.setType !== 'W');
    for (let i = 0; i < re.sets.length; i++) {
      const rs = re.sets[i]!;
      const ws = working[i];
      if (!ws) continue;
      const fromWeight = rs.targetWeightKg;
      const toWeight = ws.weightKg;
      const fromRepsMin = rs.targetRepsMin;
      const fromRepsMax = rs.targetRepsMax;
      const toReps = ws.reps;

      let weightChanged = false;
      if (fromWeight != null && toWeight != null && fromWeight !== toWeight) weightChanged = true;
      // Also if routine has weight but workout has different, consider changed. If routine weight null but workout has weight, maybe not? spec says compare targetWeight vs weight
      // We'll consider any difference when toWeight not null
      if (fromWeight == null && toWeight != null) weightChanged = true;

      let repsChanged = false;
      if (fromRepsMin != null && fromRepsMax != null && fromRepsMin === fromRepsMax) {
        if (toReps != null && fromRepsMin !== toReps) repsChanged = true;
      }

      if (weightChanged || repsChanged) {
        diffs.push({
          exerciseId: re.exerciseId,
          setIndex: i,
          from: { weightKg: fromWeight, repsMin: fromRepsMin, repsMax: fromRepsMax },
          to: { weightKg: toWeight, reps: toReps },
        });
      }
    }
  }
  return diffs;
}

export function applyWorkoutToRoutine(db: AppDb, routineId: string, workoutId: string) {
  return db.transaction((tx) => {
    const diffs = routineTargetsDiff(tx, routineId, workoutId);
    if (diffs.length === 0) return;
    const routine = getRoutineTree(tx, routineId);
    if (!routine) return;
    for (const d of diffs) {
      const re = routine.exercises.find((e) => e.exerciseId === d.exerciseId);
      if (!re) continue;
      const rs = re.sets[d.setIndex];
      if (!rs) continue;
      const patch: Record<string, unknown> = { ...stampUpdate() };
      if (d.to.weightKg != null) patch['targetWeightKg'] = d.to.weightKg;
      if (d.to.reps != null) {
        const isFixed = rs.targetRepsMin != null && rs.targetRepsMax != null && rs.targetRepsMin === rs.targetRepsMax;
        if (isFixed) {
          patch['targetRepsMin'] = d.to.reps;
          patch['targetRepsMax'] = d.to.reps;
        }
      }
      if (Object.keys(patch).length > 2) {
        tx.update(routineSets).set(patch as never).where(eq(routineSets.id, rs.id)).run();
      }
    }
  });
}

/**
 * Copy a bundled program into the user's routines: one folder plus one
 * routine per program entry, in a single transaction (F-005 §3).
 */
export function createRoutinesFromProgram(
  db: AppDb,
  program: import('@/catalog/programs').Program,
  folderName: string,
): { folder: typeof folders.$inferSelect; routineIds: string[] } {
  return db.transaction((tx) => {
    const folder = createFolder(tx, folderName);
    const routineIds: string[] = [];
    for (const routine of program.routines) {
      const r = createRoutine(tx, { title: routine.title, note: routine.note ?? null, folderId: folder.id });
      const inputs: RoutineExerciseInput[] = routine.exercises.map((ex, idx) => ({
        exerciseId: ex.exerciseId,
        position: idx,
        supersetGroup: ex.supersetGroup ?? null,
        restSeconds: ex.restSeconds ?? null,
        note: ex.note ?? null,
        sets: ex.sets.map((s, sIdx) => ({
          position: sIdx,
          setType: s.setType as import('@/domain/enums').SetType,
          targetRepsMin: s.targetRepsMin ?? null,
          targetRepsMax: s.targetRepsMax ?? null,
          targetWeightKg: s.targetWeightKg ?? null,
          targetRpe: s.targetRpe ?? null,
          targetDurationS: s.targetDurationS ?? null,
          targetDistanceM: s.targetDistanceM ?? null,
        })),
      }));
      setRoutineExercises(tx, r.id, inputs);
      routineIds.push(r.id);
    }
    return { folder, routineIds };
  });
}
