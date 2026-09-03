import { useMemo } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useTranslation } from 'react-i18next';

import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { buildIndex } from '@/catalog/index';
import { usageStats } from '@/db/repo/exercises';
import { isNull } from 'drizzle-orm';

export function useExerciseIndex() {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en' : 'fr';
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const index = useMemo(() => buildIndex((custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale as 'fr' | 'en'), [custom, locale]);
  return index;
}

export function useUsageStats() {
  const { data: workoutsCount } = useLiveQuery(db.select().from(exercises));
  return useMemo(() => {
    void workoutsCount; // usage stats mirror the workouts table: recompute when it changes
    try {
      return usageStats(db as unknown as import('@/db/types').AppDb);
    } catch {
      return { frequency: {}, recency: {} } as { frequency: Record<string, number>; recency: Record<string, number> };
    }
  }, [workoutsCount]);
}
