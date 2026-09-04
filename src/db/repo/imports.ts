// Imports audit trail — tiny helpers used by CSV import (T-071).

import { and, desc, eq, isNull } from 'drizzle-orm';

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

/**
 * Most recent non-deleted import (spec 08 S8 caption "Dernier import",
 * G-049 §2). Undefined when nothing was ever imported.
 */
export function getLastImport(db: AppDb): typeof imports.$inferSelect | undefined {
  return db
    .select()
    .from(imports)
    .where(isNull(imports.deletedAt))
    .orderBy(desc(imports.importedAt))
    .limit(1)
    .get() as typeof imports.$inferSelect | undefined;
}

/**
 * Every manual exercise mapping ever decided, oldest first so newer imports
 * win: "chaque exercice résolu à la main est un alias candidat" (spec 15.3
 * d, ticket T-071 §3). Feeds `proposeMappings` as its first lookup.
 */
export function listImportMappings(db: AppDb): Record<string, string> {
  const rows = db.select().from(imports).where(isNull(imports.deletedAt)).all();
  const out: Record<string, string> = {};
  for (const row of rows) {
    const mappings = (row.mappings ?? {}) as Record<string, string>;
    for (const [name, id] of Object.entries(mappings)) {
      if (typeof id === 'string' && id !== '') out[name] = id;
    }
  }
  return out;
}
