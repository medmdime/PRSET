// Exercise catalogue types (spec 15). The catalogue is a bundled JSON — never SQLite.

import { z } from 'zod';

import { EQUIPMENT, MEASURE_TYPES, MUSCLES } from '@/domain/enums';

/** Locales of the `i18n` block (exercises-dataset text, H-011): es/it/tr/ru/zh/hi/pl/ko. */
export const DATASET_LOCALES = ['es', 'it', 'tr', 'ru', 'zh', 'hi', 'pl', 'ko'] as const;
export type DatasetLocale = (typeof DATASET_LOCALES)[number];

/** Localised catalogue text from the exercises-dataset (H-011). */
export const DatasetI18nSchema = z.object({
  /** Dataset names per language — empty: the dataset names are English-only. */
  names: z
    .object({
      es: z.string().optional(),
      it: z.string().optional(),
      tr: z.string().optional(),
      ru: z.string().optional(),
      zh: z.string().optional(),
      hi: z.string().optional(),
      pl: z.string().optional(),
      ko: z.string().optional(),
    })
    .default({}),
  /** Localised instruction steps (`instruction_steps`) per language. */
  steps: z
    .object({
      es: z.array(z.string()).optional(),
      it: z.array(z.string()).optional(),
      tr: z.array(z.string()).optional(),
      ru: z.array(z.string()).optional(),
      zh: z.array(z.string()).optional(),
      hi: z.array(z.string()).optional(),
      pl: z.array(z.string()).optional(),
      ko: z.array(z.string()).optional(),
    })
    .default({}),
});
export type DatasetI18n = z.infer<typeof DatasetI18nSchema>;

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
  /** media key, never a URL (spec 15.9): `wg:<slug>` = bundled illustration, set by the build; null = no picture */
  media: z.string().nullable().default(null),
  /** exercises-dataset text, merged by build-catalog from `source/i18n-steps.json` (H-011) */
  i18n: DatasetI18nSchema.default({ names: {}, steps: {} }),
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
  /** exercises-dataset text (H-011); empty for custom exercises and rows without translated steps */
  i18n: DatasetI18n;
  q: string;
  qx: string;
}
