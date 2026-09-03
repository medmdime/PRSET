import { useMemo } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useTranslation } from 'react-i18next';

import { db } from '@/db/client';
import { exercises, workouts } from '@/db/schema';
import { buildIndex } from '@/catalog/index';
import { usageStats } from '@/db/repo/exercises';
import { and, eq, isNull } from 'drizzle-orm';

export function useExerciseIndex() {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en' : 'fr';
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const isReady = custom !== undefined;
  const index = useMemo(() => buildIndex((custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale as 'fr' | 'en'), [custom, locale]);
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