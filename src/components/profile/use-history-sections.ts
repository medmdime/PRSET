import { useMemo, useState } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { and, desc, eq, isNull } from 'drizzle-orm';

import { db } from '@/db/client';
import { workouts, type Workout } from '@/db/schema';
import { historyByMonth } from '@/db/repo/stats';
import { listWorkouts } from '@/db/repo/workouts';
import { normalize } from '@/domain/search';

export type RoutineFilter = { kind: 'all' } | { kind: 'none' } | { kind: 'one'; id: string };

export interface HistorySection {
  key: string;
  month: string;
  count: number;
  volumeKg: number;
  data: Workout[];
}

const MONTH_PAGE = 6;
const FLAT_PAGE = 20;

/**
 * History sections (T-055): month pages from `historyByMonth`, or flat
 * `listWorkouts` results grouped client-side when a query/filter is set.
 * Search matches with `normalize` so it is case/accent-insensitive.
 */
export function useHistorySections(query: string, filter: RoutineFilter) {
  const [monthLimit, setMonthLimit] = useState(MONTH_PAGE);
  const [flatLimit, setFlatLimit] = useState(FLAT_PAGE);
  const { data } = useLiveQuery(
    db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))).orderBy(desc(workouts.startedAt)).limit(1),
  );

  const sections = useMemo<HistorySection[]>(() => {
    // `data` is the live-query subscription: referencing it re-runs the repo
    // reads below whenever SQLite changes.
    if (data === undefined) return [];
    const q = normalize(query).trim();
    const isFiltering = q.length > 0 || filter.kind !== 'all';
    if (!isFiltering) {
      return historyByMonth(db, { limit: monthLimit }).map((m) => ({
        key: m.month,
        month: m.month,
        count: m.sessions,
        volumeKg: m.volumeKg,
        data: m.workouts,
      }));
    }
    const routineId = filter.kind === 'one' ? filter.id : undefined;
    let rows = listWorkouts(db, { limit: flatLimit + 1, routineId });
    rows = rows.filter((w) => w.status === 'completed');
    if (filter.kind === 'none') rows = rows.filter((w) => w.routineId == null);
    if (q) rows = rows.filter((w) => normalize(w.title).includes(q));
    rows = rows.slice(0, flatLimit);
    const groups = new Map<string, Workout[]>();
    for (const w of rows) {
      const d = new Date(w.startedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const list = groups.get(key);
      if (list) list.push(w as Workout);
      else groups.set(key, [w as Workout]);
    }
    return [...groups.entries()].map(([month, list]) => ({
      key: month,
      month,
      count: list.length,
      volumeKg: list.reduce((acc, w) => acc + (w.volumeKg ?? 0), 0),
      data: list,
    }));
  }, [data, query, filter, monthLimit, flatLimit]);

  return {
    sections,
    isReady: data !== undefined,
    isFiltering: normalize(query).trim().length > 0 || filter.kind !== 'all',
    loadMore: () => {
      if (normalize(query).trim().length > 0 || filter.kind !== 'all') setFlatLimit((n) => n + FLAT_PAGE);
      else setMonthLimit((n) => n + MONTH_PAGE);
    },
    resetPaging: () => {
      setMonthLimit(MONTH_PAGE);
      setFlatLimit(FLAT_PAGE);
    },
  };
}
