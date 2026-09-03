// Dashboard data hook (T-054). `computeDashboardData` does the work (pure, tested);
// this hook memoises it per period and refreshes on focus + on any db change.

import { useFocusEffect } from 'expo-router';
import { isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import React from 'react';

import { db } from '@/db/client';
import { bodyMeasurements, workouts } from '@/db/schema';
import { useSettings } from '@/store/settings';
import type { DashboardPeriod } from '@/store/settings';

import { computeDashboardData, type DashboardData } from './dashboard-data';

export function useDashboardData(period: DashboardPeriod): DashboardData {
  const weekStart = useSettings((s) => s.weekStart);
  // Subscriptions only — their rows retrigger the memo below.
  const { data: workoutRows } = useLiveQuery(db.select({ id: workouts.id }).from(workouts).where(isNull(workouts.deletedAt)));
  const { data: measureRows } = useLiveQuery(
    db.select({ id: bodyMeasurements.id }).from(bodyMeasurements).where(isNull(bodyMeasurements.deletedAt)),
  );
  const [now, setNow] = React.useState(() => Date.now());
  useFocusEffect(
    React.useCallback(() => {
      setNow(Date.now());
      return undefined;
    }, []),
  );
  return React.useMemo(
    () => computeDashboardData(db, { period, weekStart, now }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [period, weekStart, now, workoutRows, measureRows],
  );
}
