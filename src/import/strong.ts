// Strong `strong.csv` parser (ticket T-071 §2). Pure: papaparse + date-fns.
// Header-name based, case-insensitive, tolerant to `,` or `;` delimiters
// and decimal commas. `Set Order` rows marked `Rest Timer` are skipped;
// `W`/`D`-prefixed orders map to warm-up / drop set. Weights convert from
// lb via `domain/calc`; distances from km/mi to metres. Newer exports carry
// `Weight Unit` / `Distance Unit` columns, which win over the arguments.
// Unparsable rows become warnings, never a throw.

import { isValid, parse } from 'date-fns';
import Papa from 'papaparse';

import { KM_PER_MILE, lbToKg, type DistanceUnit, type WeightUnit } from '@/domain/calc';
import type { SetType } from '@/domain/enums';

import { normalizeHeader } from './detect';
import { parseIntOrNull, parseNumber } from './numbers';
import type { ImportedExercise, ImportedSet, ImportedWorkout, ParseResult } from './types';

const STRONG_DATE_FORMATS = ['yyyy-MM-dd HH:mm:ss', "yyyy-MM-dd'T'HH:mm:ss", 'yyyy-MM-dd HH:mm', 'MM/dd/yyyy HH:mm:ss'];

export function parseStrongDate(raw: unknown): number | null {
  const s = String(raw ?? '').trim();
  if (s === '') return null;
  for (const fmt of STRONG_DATE_FORMATS) {
    const d = parse(s, fmt, new Date());
    if (isValid(d)) return d.getTime();
  }
  const t = Date.parse(s.replace(' ', 'T'));
  if (Number.isNaN(t)) return null;
  return t;
}

/** `1h 12m` / `45m` / `1h` / `90s` → seconds. Empty or unreadable → null. */
export function parseStrongDuration(raw: unknown): number | null {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === '') return null;
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(Number(s));
  const m = s.match(/^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+(?:\.\d+)?)\s*m)?\s*(?:(\d+(?:\.\d+)?)\s*s)?$/);
  if (!m || (m[1] == null && m[2] == null && m[3] == null)) return null;
  const h = m[1] == null ? 0 : Number(m[1]);
  const min = m[2] == null ? 0 : Number(m[2]);
  const sec = m[3] == null ? 0 : Number(m[3]);
  const total = Math.round(h * 3600 + min * 60 + sec);
  return total > 0 ? total : null;
}

function resolveWeightUnit(raw: string, fallback: WeightUnit): WeightUnit {
  const s = raw.trim().toLowerCase();
  if (s === '') return fallback;
  if (/^(lb|lbs|pound|pounds)$/.test(s)) return 'lb';
  if (/^(kg|kgs|kilogram|kilograms)$/.test(s)) return 'kg';
  return fallback;
}

function resolveDistanceUnit(raw: string, fallback: DistanceUnit): DistanceUnit {
  const s = raw.trim().toLowerCase();
  if (s === '') return fallback;
  if (/^(mi|mile|miles)$/.test(s)) return 'mi';
  if (/^(km|kms|kilometer|kilometers|kilometre|kilometres)$/.test(s)) return 'km';
  return fallback;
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

interface ExerciseBuilder {
  note: string | null;
  sets: ImportedSet[];
}

/**
 * Parse a Strong export. `weightUnit` / `distanceUnit` are the user's
 * settings, used only when the file has no `Weight Unit` / `Distance Unit`
 * column (older exports).
 */
export function parseStrong(csvText: string, weightUnit: WeightUnit = 'kg', distanceUnit: DistanceUnit = 'km'): ParseResult {
  const warnings: string[] = [];
  const parsed = Papa.parse<CsvRow>(csvText, { header: true, skipEmptyLines: true, delimiter: '' });
  const col = columnGetter(parsed.meta.fields ?? []);
  const foreignNames: string[] = [];
  const seenNames = new Set<string>();

  // Group rows by (Workout Name, Date), preserving file order.
  const groups = new Map<string, { title: string; dateRaw: string; durationRaw: string; rows: CsvRow[] }>();
  let badDates = 0;
  let restRows = 0;
  for (const row of parsed.data) {
    const order = col(row, 'set order').trim();
    if (order.toLowerCase() === 'rest timer') {
      restRows++;
      continue;
    }
    const name = col(row, 'exercise name').trim();
    if (name === '') continue;
    const title = col(row, 'workout name').trim();
    const dateRaw = col(row, 'date').trim();
    if (parseStrongDate(dateRaw) == null) {
      badDates++;
      continue;
    }
    const key = `${title}\n${dateRaw}`;
    const g = groups.get(key);
    if (g) {
      g.rows.push(row);
      if (g.durationRaw === '') g.durationRaw = col(row, 'duration').trim();
    } else {
      groups.set(key, { title, dateRaw, durationRaw: col(row, 'duration').trim(), rows: [row] });
    }
  }
  if (badDates > 0) warnings.push(`strong: skipped ${badDates} row(s) with an unreadable Date`);
  if (restRows > 0) warnings.push(`strong: skipped ${restRows} Rest Timer row(s)`);
  if (parsed.data.length === 0) warnings.push('strong: no data rows found');

  const workouts: ImportedWorkout[] = [];
  for (const g of groups.values()) {
    const startedAt = parseStrongDate(g.dateRaw) ?? 0;
    const durationS = parseStrongDuration(g.durationRaw);
    const exercises = new Map<string, ExerciseBuilder>();
    let description: string | null = null;
    for (const row of g.rows) {
      const name = col(row, 'exercise name').trim();
      if (!seenNames.has(name)) {
        seenNames.add(name);
        foreignNames.push(name);
      }
      const order = col(row, 'set order').trim().toLowerCase();
      const setType: SetType = order.startsWith('w') ? 'W' : order.startsWith('d') ? 'D' : 'N';
      const unit = resolveWeightUnit(col(row, 'weight unit'), weightUnit);
      const rawWeight = parseNumber(col(row, 'weight'));
      const weightKg = rawWeight == null || rawWeight === 0 ? null : unit === 'lb' ? lbToKg(rawWeight) : rawWeight;
      const distUnit = resolveDistanceUnit(col(row, 'distance unit'), distanceUnit);
      const rawDist = parseNumber(col(row, 'distance'));
      const distanceM = rawDist == null ? null : Math.round(rawDist * (distUnit === 'mi' ? KM_PER_MILE * 1000 : 1000));
      const set: ImportedSet = {
        setType,
        weightKg,
        reps: parseIntOrNull(col(row, 'reps')),
        durationS: parseIntOrNull(col(row, 'seconds')),
        distanceM,
        rpe: parseNumber(col(row, 'rpe')),
      };
      let ex = exercises.get(name);
      if (!ex) {
        ex = { note: null, sets: [] };
        exercises.set(name, ex);
      }
      const note = col(row, 'notes').trim();
      if (ex.note == null && note !== '') ex.note = note;
      const workoutNote = col(row, 'workout notes').trim();
      if (description == null && workoutNote !== '') description = workoutNote;
      ex.sets.push(set);
    }
    const built: ImportedExercise[] = [...exercises.entries()].map(([foreignName, ex]) => ({
      foreignName,
      note: ex.note,
      supersetGroup: null,
      sets: ex.sets,
    }));
    workouts.push({
      title: g.title === '' ? 'Imported workout' : g.title,
      description,
      startedAt,
      endedAt: durationS == null ? null : startedAt + durationS * 1000,
      exercises: built,
    });
  }

  return { source: 'strong', workouts, foreignNames, warnings };
}
