import { useMemo } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { db } from '@/db/client';
import { folders, routines } from '@/db/schema';
import type { RoutineTree } from '@/db/repo/routines';
import { getRoutine } from '@/db/repo/routines';

export function useRoutines(): { routines: RoutineTree[]; folders: typeof folders.$inferSelect[]; loading: boolean } {
  const { data: folderRows } = useLiveQuery(db.select().from(folders).where(isNull(folders.deletedAt)));
  const { data: routineRows } = useLiveQuery(db.select().from(routines).where(isNull(routines.deletedAt)));
  const routinesTree = useMemo(() => {
    const rows = (routineRows as unknown as typeof routines.$inferSelect[]) ?? [];
    return rows
      .filter((r) => r.archivedAt == null)
      .map((r) => getRoutine(db as unknown as import('@/db/types').AppDb, r.id))
      .filter((r): r is RoutineTree => r != null);
  }, [routineRows]);
  return { routines: routinesTree, folders: (folderRows as unknown as typeof folders.$inferSelect[]) ?? [], loading: !folderRows || !routineRows };
}
