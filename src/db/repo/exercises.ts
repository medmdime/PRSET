// Exercises repository — custom exercises, prefs, usage stats, measureTypeOf.
// No RN imports; every function takes db first. See docs/REPOSITORIES.md.

import { and, desc, eq, isNull, sql } from 'drizzle-orm';

import { getCatalogExercise } from '@/catalog/index';
import type { Equipment, MeasureType, Muscle } from '@/domain/enums';
import { exercises, exercisePrefs, workoutExercises, workouts, workoutSets } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { notDeleted, stampCreate, stampDelete, stampUpdate } from '@/db/repo/_util';
import { newId, now } from '@/lib/ids';

export function measureTypeOf(db: AppDb, id: string): MeasureType {
  const cat = getCatalogExercise(id);
  if (cat) return cat.t as MeasureType;
  const row = db.select().from(exercises).where(and(eq(exercises.id, id), isNull(exercises.deletedAt))).get() as
    | { measureType: MeasureType }
    | undefined;
  if (row) return row.measureType;
  // Archived or deleted custom exercises still resolve for history; try without deleted filter
  const anyRow = db.select().from(exercises).where(eq(exercises.id, id)).get() as
    | { measureType: MeasureType }
    | undefined;
  if (anyRow) return anyRow.measureType;
  return 'weight_reps';
}

// ── Custom exercises ───────────────────────────────────────────────────

export type CreateCustomExerciseInput = {
  id?: string;
  name: string;
  nameEn?: string | null;
  measureType: MeasureType;
  primaryMuscle: Muscle;
  secondaryMuscles?: Muscle[];
  equipment: Equipment;
  barKg?: number | null;
  mediaUri?: string | null;
};

export function createCustomExercise(db: AppDb, input: CreateCustomExerciseInput) {
  const id = input.id ?? newId();
  const row = {
    id,
    name: input.name,
    nameEn: input.nameEn ?? null,
    measureType: input.measureType,
    primaryMuscle: input.primaryMuscle,
    secondaryMuscles: input.secondaryMuscles ?? [],
    equipment: input.equipment,
    barKg: input.barKg ?? null,
    mediaUri: input.mediaUri ?? null,
    ...stampCreate(),
  };
  db.insert(exercises).values(row).run();
  return db.select().from(exercises).where(eq(exercises.id, id)).get()!;
}

export function updateCustomExercise(db: AppDb, id: string, patch: Partial<CreateCustomExerciseInput>) {
  const sets: Record<string, unknown> = { ...stampUpdate() };
  if (patch.name !== undefined) sets['name'] = patch.name;
  if (patch.nameEn !== undefined) sets['nameEn'] = patch.nameEn;
  if (patch.measureType !== undefined) sets['measureType'] = patch.measureType;
  if (patch.primaryMuscle !== undefined) sets['primaryMuscle'] = patch.primaryMuscle;
  if (patch.secondaryMuscles !== undefined) sets['secondaryMuscles'] = patch.secondaryMuscles;
  if (patch.equipment !== undefined) sets['equipment'] = patch.equipment;
  if (patch.barKg !== undefined) sets['barKg'] = patch.barKg;
  if (patch.mediaUri !== undefined) sets['mediaUri'] = patch.mediaUri;
  db.update(exercises).set(sets as never).where(eq(exercises.id, id)).run();
  return db.select().from(exercises).where(eq(exercises.id, id)).get()!;
}

export function archiveCustomExercise(db: AppDb, id: string) {
  db.update(exercises)
    .set({ archivedAt: now(), ...stampUpdate() } as never)
    .where(eq(exercises.id, id))
    .run();
}

export function unarchiveCustomExercise(db: AppDb, id: string) {
  db.update(exercises)
    .set({ archivedAt: null, ...stampUpdate() } as never)
    .where(eq(exercises.id, id))
    .run();
}

export function listCustomExercises(db: AppDb, opts: { includeArchived?: boolean } = {}) {
  const rows = db.select().from(exercises).where(isNull(exercises.deletedAt)).all() as (typeof exercises.$inferSelect)[];
  if (opts.includeArchived) return rows;
  return rows.filter((r) => r.archivedAt == null);
}

// ── Prefs ──────────────────────────────────────────────────────────────

export function getExercisePrefs(db: AppDb, exerciseId: string) {
  return (
    db
      .select()
      .from(exercisePrefs)
      .where(and(eq(exercisePrefs.exerciseId, exerciseId), isNull(exercisePrefs.deletedAt)))
      .get() ?? null
  );
}

export function setExercisePrefs(
  db: AppDb,
  exerciseId: string,
  patch: { note?: string | null; restSeconds?: number | null; barKg?: number | null },
) {
  const existing = db.select().from(exercisePrefs).where(eq(exercisePrefs.exerciseId, exerciseId)).get();
  if (existing) {
    const upd: Record<string, unknown> = { ...stampUpdate() };
    if (patch.note !== undefined) upd['note'] = patch.note;
    if (patch.restSeconds !== undefined) upd['restSeconds'] = patch.restSeconds;
    if (patch.barKg !== undefined) upd['barKg'] = patch.barKg;
    // resurrect if soft-deleted
    if ((existing as unknown as { deletedAt: number | null }).deletedAt != null) upd['deletedAt'] = null;
    db.update(exercisePrefs)
      .set(upd as never)
      .where(eq(exercisePrefs.exerciseId, exerciseId))
      .run();
  } else {
    db.insert(exercisePrefs)
      .values({
        exerciseId,
        note: patch.note ?? null,
        restSeconds: patch.restSeconds ?? null,
        barKg: patch.barKg ?? null,
        ...stampCreate(),
      } as never)
      .run();
  }
  return getExercisePrefs(db, exerciseId)!;
}

// ── Usage stats (Fréquents / Récents) ─────────────────────────────────
// frequency = number of completed workouts containing the exercise (last 180 days)
// recency = max startedAt

export function usageStats(db: AppDb): { frequency: Record<string, number>; recency: Record<string, number> } {
  const frequency: Record<string, number> = {};
  const recency: Record<string, number> = {};
  const cutoff = now() - 180 * 86_400_000;

  // Completed workouts in last 180 days (and not deleted)
  const completed = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt)))
    .all() as (typeof workouts.$inferSelect)[];

  const recentWorkouts = completed.filter((w) => w.startedAt >= cutoff);

  for (const w of recentWorkouts) {
    const exRows = db
      .select()
      .from(workoutExercises)
      .where(and(eq(workoutExercises.workoutId, w.id), isNull(workoutExercises.deletedAt)))
      .all() as (typeof workoutExercises.$inferSelect)[];
    const seen = new Set<string>();
    for (const ex of exRows) {
      if (seen.has(ex.exerciseId)) continue;
      seen.add(ex.exerciseId);
      frequency[ex.exerciseId] = (frequency[ex.exerciseId] ?? 0) + 1;
      recency[ex.exerciseId] = Math.max(recency[ex.exerciseId] ?? 0, w.startedAt);
    }
  }

  // For recency, also consider older workouts beyond 180d (for "Récents" sort)
  // If an exercise was only used older than 180d, it still has a recency but frequency 0.
  // So compute recency over all completed workouts.
  for (const w of completed) {
    const exRows = db
      .select()
      .from(workoutExercises)
      .where(and(eq(workoutExercises.workoutId, w.id), isNull(workoutExercises.deletedAt)))
      .all() as (typeof workoutExercises.$inferSelect)[];
    for (const ex of exRows) {
      recency[ex.exerciseId] = Math.max(recency[ex.exerciseId] ?? 0, w.startedAt);
    }
  }

  return { frequency, recency };
}
