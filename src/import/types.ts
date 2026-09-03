// CSV import shared types (ticket T-071, spec 01 §0.10).
// Pure: no React Native imports, safe for bun tests.

import type { ImportSource, SetType } from '@/domain/enums';

/** One imported set, canonical units (kg, metres, seconds) like the SQLite rows. */
export interface ImportedSet {
  setType: SetType;
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
  rpe: number | null;
}

export interface ImportedExercise {
  foreignName: string;
  note: string | null;
  supersetGroup: number | null;
  sets: ImportedSet[];
}

export interface ImportedWorkout {
  title: string;
  description: string | null;
  startedAt: number;
  endedAt: number | null;
  exercises: ImportedExercise[];
}

export interface ParseResult {
  source: ImportSource;
  workouts: ImportedWorkout[];
  /** Unique foreign exercise names in order of appearance. */
  foreignNames: string[];
  /** Non-fatal problems: unparsable rows are skipped, never thrown. */
  warnings: string[];
}

/**
 * The user's manual decision for one foreign name: a catalogue/custom
 * exercise id, or a flag to create it as a custom exercise (resolved to an
 * id by the mapping screen before conversion).
 */
export type MappingDecision = string | { createCustom: true };
export type MappingDecisions = Record<string, MappingDecision>;
