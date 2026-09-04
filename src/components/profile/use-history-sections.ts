import { useMemo, useState } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { db } from '@/db/client';
import { workouts, type Workout } from '@/db/schema';
import { historyByMonth } from '@/db/repo/stats';
import { listWorkouts } from '@/db/repo/workouts';
import { formatWeight, type WeightUnit } from '@/domain/calc';
import type { AppLocale } from '@/lib/locale';
import { normalize } from '@/domain/search';

export type RoutineFilter = { kind: 'all' } | { kind: 'none' } | { kind: 'one'; id: string };

export interface HistorySection {
  key: string;
  month: string;
  /** Capitalized `MMMM yyyy` label, computed once per section (not per render). */
  monthLabel: string;
  count: number;
  volumeKg: number;
  /** Formatted volume label, computed once per section (not per render). */
  volumeLabel: string;
  data: Workout[];
}

const MONTH_PAGE = 6;
const FLAT_PAGE = 20;

function capitalize(s: string): string {
  return s.length > 0 ? s[0]!.toUpperCase() + s.slice(1) : s;
}

/**
 * History sections (T-055): month pages from `historyByMonth`, or flat
 * `listWorkouts` results grouped client-side when a query/filter is set.
 * Search matches with `normalize` so it is case/accent-insensitive.
 * `monthLabel` / `volumeLabel` are precomputed here so section headers
 * never re-run date/weight formatting on every render.
 */
export function useHistorySections(query: string, filter: RoutineFilter, opts?: { locale?: AppLocale; weightUnit?: WeightUnit }) {
  const locale = opts?.locale ?? 'fr';
  const weightUnit = opts?.weightUnit ?? 'kg';
  const dateLocale = locale === 'en' ? enUS : fr;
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
        monthLabel: capitalize(format(new Date(`${m.month}-02T12:00:00`), 'MMMM yyyy', { locale: dateLocale })),
        count: m.sessions,
        volumeKg: m.volumeKg,
        volumeLabel: formatWeight(m.volumeKg, weightUnit, { tonnes: true, locale }),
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
    const volumeByMonth = new Map<string, number>();
    for (const w of rows) {
      const d = new Date(w.startedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const list = groups.get(key);
      if (list) list.push(w as Workout);
      else groups.set(key, [w as Workout]);
      volumeByMonth.set(key, (volumeByMonth.get(key) ?? 0) + ((w as Workout).volumeKg ?? 0));
    }
    return [...groups.entries()].map(([month, list]) => {
      const volumeKg = volumeByMonth.get(month) ?? 0;
      return {
        key: month,
        month,
        monthLabel: capitalize(format(new Date(`${month}-02T12:00:00`), 'MMMM yyyy', { locale: dateLocale })),
        count: list.length,
        volumeKg,
        volumeLabel: formatWeight(volumeKg, weightUnit, { tonnes: true, locale }),
        data: list,
      };
    });
  }, [data, query, filter, monthLimit, flatLimit, dateLocale, locale, weightUnit]);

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
