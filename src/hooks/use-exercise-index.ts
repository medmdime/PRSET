import { useMemo } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/db/client';
import { exercises, workouts } from '@/db/schema';
import { buildIndex } from '@/catalog/index';
import { usageStats } from '@/db/repo/exercises';
import { and, eq, isNull } from 'drizzle-orm';
import { useLocale } from '@/lib/locale';

export function useExerciseIndex() {
  const locale = useLocale();
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const isReady = custom !== undefined;
  const index = useMemo(() => buildIndex((custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale), [custom, locale]);
  return { index, isReady };
}

export function useUsageStats() {
  const { data: workoutRows } = useLiveQuery(db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))));
  return useMemo(() => {
    void workoutRows; // usage stats mirror the completed workouts: recompute when they change
    try {
      return usageStats(db as unknown as import('@/db/types').AppDb);
    } catch {
      return { frequency: {}, recency: {} } as { frequency: Record<string, number>; recency: Record<string, number> };
    }
  }, [workoutRows]);
}