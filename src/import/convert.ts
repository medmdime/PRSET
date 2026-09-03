// Convert parsed import rows into trees shaped for `insertCompletedWorkout`
// (ticket T-071 §4). Pure: ids and value mapping only — the repository owns
// aggregates, stamps and records (which the runner recomputes once at the
// end, not per workout).
//
// Every imported workout is completed, private and attributed to its source.
// Set positions run 1..n within each exercise; superset groups are kept.
// Exercises without a resolved catalogue id (still manual, or a pending
// "create as custom") are skipped; workouts left with no exercise are
// skipped too — the mapping screen only enables the import when everything
// is resolved, so this is a backstop, not a silent default.

import type { SetType } from '@/domain/enums';

import type { MappingDecisions, ParseResult } from './types';

export interface ImportTreeSet {
  position: number;
  setType: SetType;
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  distanceM: number | null;
  rpe: number | null;
  completed: true;
}

export interface ImportTreeExercise {
  exerciseId: string;
  position: number;
  supersetGroup: number | null;
  note: string | null;
  sets: ImportTreeSet[];
}

export interface ImportTree {
  workout: {
    title: string;
    description: string | null;
    startedAt: number;
    endedAt: number | null;
    importSource: ParseResult['source'];
    visibility: 'private';
  };
  exercises: ImportTreeExercise[];
}

/** Resolve parsed workouts against the user's mapping decisions. */
export function toWorkoutTrees(parsed: ParseResult, mappings: MappingDecisions): ImportTree[] {
  const trees: ImportTree[] = [];
  for (const w of parsed.workouts) {
    const exercises: ImportTreeExercise[] = [];
    w.exercises.forEach((ex, exIdx) => {
      const decision = mappings[ex.foreignName];
      if (typeof decision !== 'string') return;
      exercises.push({
        exerciseId: decision,
        position: exIdx,
        supersetGroup: ex.supersetGroup,
        note: ex.note,
        sets: ex.sets.map((s, setIdx) => ({
          position: setIdx,
          setType: s.setType,
          weightKg: s.weightKg,
          reps: s.reps,
          durationS: s.durationS,
          distanceM: s.distanceM,
          rpe: s.rpe,
          completed: true as const,
        })),
      });
    });
    if (exercises.length === 0) continue;
    trees.push({
      workout: {
        title: w.title,
        description: w.description,
        startedAt: w.startedAt,
        endedAt: w.endedAt,
        importSource: parsed.source,
        visibility: 'private',
      },
      exercises,
    });
  }
  return trees;
}
