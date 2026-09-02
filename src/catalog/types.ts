// Exercise catalogue types (spec 15). The catalogue is a bundled JSON — never SQLite.

import { z } from 'zod';

import { EQUIPMENT, MEASURE_TYPES, MUSCLES } from '@/domain/enums';

/** Hand-written source row (src/catalog/source/*.json). Short keys on purpose (spec 15.2). */
export const CatalogSourceSchema = z.object({
  /** stable slug id, e.g. "developpe-couche-barre" — NEVER renamed once shipped */
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  /** French name, real gym vocabulary (spec 15.4) */
  fr: z.string().min(2),
  /** English name */
  en: z.string().min(2),
  /** aliases: abbreviations (dc, sdt, rdl), synonyms, frequent misspellings, Hevy/Strong export names */
  a: z.array(z.string()).default([]),
  /** primary muscle */
  m: z.enum(MUSCLES),
  /** secondary muscles */
  s: z.array(z.enum(MUSCLES)).default([]),
  /** equipment */
  e: z.enum(EQUIPMENT),
  /** measure type — decides the logger columns (spec 03.4) */
  t: z.enum(MEASURE_TYPES),
  /** default bar weight in kg (20 olympic, 15 women's, 10 EZ); null for non-bar */
  bar: z.number().nullable().default(null),
  /** suggested alternative exercise id */
  alt: z.string().nullable().default(null),
  /** numbered steps, FR / EN (spec 15.6: the ~150 core exercises ship with them) */
  steps: z.object({ fr: z.array(z.string()), en: z.array(z.string()) }).nullable().default(null),
  /** frequent mistakes, FR / EN */
  mistakes: z.object({ fr: z.array(z.string()), en: z.array(z.string()) }).nullable().default(null),
  /** media key (not a URL — spec 15.9); null until GIFs are licensed */
  media: z.string().nullable().default(null),
});
export type CatalogSource = z.infer<typeof CatalogSourceSchema>;

/** Built row = source + pre-computed search key. */
export interface CatalogExercise extends CatalogSource {
  /** normalised search key: fr + en + aliases, joined by ' ' (spec 15.3 a) */
  q: string;
  /** normalised exact-match variants joined by '|' (used by autoMap) */
  qx: string;
}

export interface Catalog {
  version: number;
  builtAt: string;
  count: number;
  exercises: CatalogExercise[];
}

/** Unified exercise view used by the UI: catalogue OR custom (spec 15.8). */
export interface ExerciseView {
  id: string;
  name: string;
  nameEn: string | null;
  measureType: CatalogSource['t'];
  primaryMuscle: CatalogSource['m'];
  secondaryMuscles: CatalogSource['m'][];
  equipment: CatalogSource['e'];
  barKg: number | null;
  isCustom: boolean;
  archived: boolean;
  media: string | null;
  q: string;
  qx: string;
}
