// Hevy `workouts.csv` parser (ticket T-071 §2). Pure: papaparse + date-fns.
// Header-name based, case-insensitive, tolerant to `,` or `;` delimiters
// and decimal commas. Unparsable rows become warnings, never a throw.

import { isValid, parse } from 'date-fns';
import { enUS } from 'date-fns/locale';
import Papa from 'papaparse';

import type { SetType } from '@/domain/enums';

import { normalizeHeader } from './detect';
import { parseIntOrNull, parseNumber } from './numbers';
import type { ImportedExercise, ImportedSet, ImportedWorkout, ParseResult } from './types';

const HEVY_SET_TYPES: Record<string, SetType> = {
  normal: 'N',
  warmup: 'W',
  failure: 'F',
  dropset: 'D',
};

/** `10 Aug 2026, 18:32` (Hevy) plus ISO (PRSET's own export round-trips here). */
const HEVY_DATE_FORMATS = ['d MMM yyyy, HH:mm', 'd MMM yyyy, H:mm', "yyyy-MM-dd'T'HH:mm:ss", 'yyyy-MM-dd HH:mm:ss'];

export function parseHevyDate(raw: unknown): number | null {
  const s = String(raw ?? '').trim();
  if (s === '') return null;
  for (const fmt of HEVY_DATE_FORMATS) {
    const d = parse(s, fmt, new Date(), { locale: enUS });
    if (isValid(d)) return d.getTime();
  }
  const t = Date.parse(s.replace(/,/g, ''));
  if (Number.isNaN(t)) return null;
  return t;
}

type CsvRow = Record<string, string>;

function columnGetter(fields: string[]): (row: CsvRow, ...names: string[]) => string {
  const lookup = new Map<string, string>();
  for (const f of fields) {
    const norm = normalizeHeader(f);
    if (!lookup.has(norm)) lookup.set(norm, f);
  }
  return (row, ...names) => {
    for (const name of names) {
      const raw = lookup.get(name);
      if (raw == null) continue;
      const v = row[raw];
      if (v != null && String(v).trim() !== '') return String(v);
    }
    return '';
  };
}

interface SetBuilder {
  set: ImportedSet;
  order: number;
}

interface ExerciseBuilder {
  note: string | null;
  supersetGroup: number | null;
  sets: SetBuilder[];
}

/** Parse a Hevy export (`title,start_time,end_time,…,exercise_title,…,set_type,…`). */
export function parseHevy(csvText: string): ParseResult {
  const warnings: string[] = [];
  const parsed = Papa.parse<CsvRow>(csvText, { header: true, skipEmptyLines: true, delimiter: '' });
  const col = columnGetter(parsed.meta.fields ?? []);
  const foreignNames: string[] = [];
  const seenNames = new Set<string>();

  // Group rows by (title, start_time), preserving file order.
  const groups = new Map<string, { title: string; startRaw: string; rows: CsvRow[] }>();
  let badDates = 0;
  for (const row of parsed.data) {
    const title = col(row, 'title').trim();
    const startRaw = col(row, 'start_time').trim();
    if (parseHevyDate(startRaw) == null) {
      badDates++;
      continue;
    }
    const key = `${title}\n${startRaw}`;
    const g = groups.get(key);
    if (g) g.rows.push(row);
    else groups.set(key, { title, startRaw, rows: [row] });
  }
  if (badDates > 0) warnings.push(`hevy: skipped ${badDates} row(s) with an unreadable start_time`);
  if (parsed.data.length === 0) warnings.push('hevy: no data rows found');

  const workouts: ImportedWorkout[] = [];
  let unnamed = 0;
  let unknownSetTypes = 0;
  for (const g of groups.values()) {
    const startedAt = parseHevyDate(g.startRaw) ?? 0;
    const first = g.rows[0]!;
    const endRaw = col(first, 'end_time').trim();
    const exercises = new Map<string, ExerciseBuilder>();
    for (const row of g.rows) {
      const name = col(row, 'exercise_title').trim();
      if (name === '') {
        unnamed++;
        continue;
      }
      if (!seenNames.has(name)) {
        seenNames.add(name);
        foreignNames.push(name);
      }
      const rawType = col(row, 'set_type').trim().toLowerCase();
      let setType = HEVY_SET_TYPES[rawType];
      if (!setType) {
        setType = 'N';
        if (rawType !== '') unknownSetTypes++;
      }
      const distanceKm = parseNumber(col(row, 'distance_km'));
      const set: ImportedSet = {
        setType,
        weightKg: parseNumber(col(row, 'weight_kg')),
        reps: parseIntOrNull(col(row, 'reps')),
        durationS: parseIntOrNull(col(row, 'duration_seconds')),
        distanceM: distanceKm == null ? null : Math.round(distanceKm * 1000),
        rpe: parseNumber(col(row, 'rpe')),
      };
      let ex = exercises.get(name);
      if (!ex) {
        ex = { note: null, supersetGroup: null, sets: [] };
        exercises.set(name, ex);
      }
      const note = col(row, 'exercise_notes').trim();
      if (ex.note == null && note !== '') ex.note = note;
      const superset = parseIntOrNull(col(row, 'superset_id'));
      if (ex.supersetGroup == null && superset != null) ex.supersetGroup = superset;
      ex.sets.push({ set, order: parseIntOrNull(col(row, 'set_index')) ?? ex.sets.length });
    }
    if (unnamed > 0) warnings.push(`hevy: skipped ${unnamed} row(s) without an exercise_title`);
    if (unknownSetTypes > 0) warnings.push(`hevy: ${unknownSetTypes} set(s) with an unknown set_type read as normal`);
    const description = col(first, 'description').trim();
    const endedAt = endRaw === '' ? null : parseHevyDate(endRaw);
    const built: ImportedExercise[] = [...exercises.entries()].map(([foreignName, ex]) => ({
      foreignName,
      note: ex.note,
      supersetGroup: ex.supersetGroup,
      sets: ex.sets
        .sort((a, b) => a.order - b.order)
        .map((s) => s.set),
    }));
    workouts.push({
      title: g.title === '' ? 'Imported workout' : g.title,
      description: description === '' ? null : description,
      startedAt,
      endedAt,
      exercises: built,
    });
  }

  return { source: 'hevy', workouts, foreignNames, warnings };
}
