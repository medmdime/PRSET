import { useMemo } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { getLocales } from 'expo-localization';

import { db } from '@/db/client';
import { exercises, workouts } from '@/db/schema';
import { buildIndex, coerceCatalogLocale, type CatalogLocale } from '@/catalog/index';
import { usageStats } from '@/db/repo/exercises';
import { and, eq, isNull } from 'drizzle-orm';
import { useLocale } from '@/lib/locale';

/**
 * Device catalogue locale (H-011): the device language when it is one of the ten
 * catalogue languages (fr/en/es/it/tr/ru/zh/hi/pl/ko), else the app UI locale.
 * The UI strings stay FR/EN — only catalogue names/steps follow this locale.
 * (`useLocale()` re-renders with the UI language; the device locale itself never
 * changes at runtime.)
 */
export function useCatalogLocale(): CatalogLocale {
  const appLocale = useLocale();
  return useMemo(() => {
    let tag: string | null = null;
    try {
      tag = getLocales()?.[0]?.languageTag ?? getLocales()?.[0]?.languageCode ?? null;
    } catch {
      tag = null;
    }
    return coerceCatalogLocale(tag, appLocale);
  }, [appLocale]);
}

export function useExerciseIndex() {
  const locale = useCatalogLocale();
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