// Imports audit trail — tiny helpers used by CSV import (T-071).

import { and, eq, isNull } from 'drizzle-orm';

import { imports, workouts } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { stampCreate } from '@/db/repo/_util';
import { newId, now } from '@/lib/ids';
import type { ImportSource } from '@/domain/enums';

export function recordImport(
  db: AppDb,
  input: { source: ImportSource; fileName?: string | null; workoutCount: number; setCount: number; mappings?: Record<string, string> },
): typeof imports.$inferSelect {
  const id = newId();
  const row = {
    id,
    source: input.source,
    fileName: input.fileName ?? null,
    workoutCount: input.workoutCount,
    setCount: input.setCount,
    mappings: input.mappings ?? {},
    importedAt: now(),
    ...stampCreate(),
  };
  db.insert(imports).values(row as never).run();
  return db.select().from(imports).where(eq(imports.id, id)).get()! as typeof imports.$inferSelect;
}

export function importedWorkoutExists(db: AppDb, source: ImportSource, startedAt: number, title: string): boolean {
  const row = db
    .select()
    .from(workouts)
    .where(and(eq(workouts.importSource, source), eq(workouts.startedAt, startedAt), eq(workouts.title, title), isNull(workouts.deletedAt)))
    .get();
  return !!row;
}
