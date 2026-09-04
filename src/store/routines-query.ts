import { useMemo } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';

import { db } from '@/db/client';
import { folders, routineExercises, routineSets, routines } from '@/db/schema';
import type { RoutineTree } from '@/db/repo/routines';

// F-010 §1: load routines, their exercises and sets in three batched queries
// (routines → routine_exercises where routine_id in (…) → routine_sets where
// routine_exercise_id in (…)) instead of one `getRoutine` query per routine.
export function useRoutines(): { routines: RoutineTree[]; folders: typeof folders.$inferSelect[]; loading: boolean } {
  const { data: folderRows } = useLiveQuery(db.select().from(folders).where(isNull(folders.deletedAt)).orderBy(asc(folders.position)));
  const { data: routineRows } = useLiveQuery(db.select().from(routines).where(isNull(routines.deletedAt)).orderBy(asc(routines.position)));
  const activeIds = ((routineRows as unknown as typeof routines.$inferSelect[] | undefined) ?? []).filter((r) => r.archivedAt == null).map((r) => r.id);
  const { data: exerciseRows } = useLiveQuery(
    activeIds.length > 0
      ? db.select().from(routineExercises).where(and(inArray(routineExercises.routineId, activeIds), isNull(routineExercises.deletedAt)))
      : db.select().from(routineExercises).where(eq(routineExercises.routineId, '')),
    [activeIds.join(',')],
  );
  const exerciseIds = ((exerciseRows as unknown as typeof routineExercises.$inferSelect[] | undefined) ?? []).map((e) => e.id);
  const { data: setRows } = useLiveQuery(
    exerciseIds.length > 0
      ? db.select().from(routineSets).where(and(inArray(routineSets.routineExerciseId, exerciseIds), isNull(routineSets.deletedAt)))
      : db.select().from(routineSets).where(eq(routineSets.routineExerciseId, '')),
    [exerciseIds.join(',')],
  );
  const routinesTree = useMemo(() => {
    const rRows = (routineRows as unknown as typeof routines.$inferSelect[] | undefined) ?? [];
    const exRows = (exerciseRows as unknown as typeof routineExercises.$inferSelect[] | undefined) ?? [];
    const sRows = (setRows as unknown as typeof routineSets.$inferSelect[] | undefined) ?? [];
    const setsByEx = new Map<string, typeof routineSets.$inferSelect[]>();
    for (const s of sRows) {
      const list = setsByEx.get(s.routineExerciseId) ?? [];
      list.push(s);
      setsByEx.set(s.routineExerciseId, list);
    }
    const byRoutine = new Map<string, RoutineTree['exercises']>();
    for (const ex of exRows) {
      const row = { ...ex, sets: (setsByEx.get(ex.id) ?? []).sort((a, b) => a.position - b.position) };
      const list = byRoutine.get(ex.routineId) ?? [];
      list.push(row);
      byRoutine.set(ex.routineId, list);
    }
    return rRows
      .filter((r) => r.archivedAt == null)
      .map((r) => ({ ...r, exercises: (byRoutine.get(r.id) ?? []).sort((a, b) => a.position - b.position) }));
  }, [routineRows, exerciseRows, setRows]);
  // G-071: loading covers the exercise + set rows too, so cards never
  // render a "0 exercices" flash before their rows arrive.
  const loading = !folderRows || !routineRows || !exerciseRows || !setRows;
  return { routines: routinesTree, folders: (folderRows as unknown as typeof folders.$inferSelect[]) ?? [], loading };
}