// PRSET — local SQLite schema (Drizzle ORM, expo-sqlite).
//
// The phone is the source of truth. Google Drive holds a backup/sync copy
// (docs/ARCHITECTURE.md §Sync). Every table carries the sync quartet:
//   created_at · updated_at · deleted_at (soft delete) · device_id
// Conflict resolution on restore/merge = row-level last-write-wins on
// updated_at. Soft delete is mandatory: without deleted_at, a deletion made
// offline would be resurrected by the next merge.
//
// Times are epoch MILLISECONDS (integer). Weights are stored in KG, distances
// in METRES, lengths in CM, regardless of the display unit.
//
// After editing this file run:  bun run db:generate   (creates a migration)

import { sql } from 'drizzle-orm';
import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import type {
  Equipment,
  ImportSource,
  MeasureType,
  MeasurementKind,
  Muscle,
  PhotoPose,
  PrKind,
  SetType,
  StravaState,
  Visibility,
  WorkoutStatus,
} from '@/domain/enums';

/** Sync quartet shared by every user-data table. */
const syncColumns = {
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  deletedAt: integer('deleted_at'),
  deviceId: text('device_id').notNull(),
};

// ── Exercises ────────────────────────────────────────────────────────
// The ~400 catalogue exercises live in src/catalog/catalog.json (bundled),
// NOT in SQLite (spec 15.2). This table only holds the user's custom
// exercises. Catalogue ids and custom ids share one namespace; workout rows
// reference either by `exercise_id`.

export const exercises = sqliteTable('exercises', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameEn: text('name_en'),
  measureType: text('measure_type').$type<MeasureType>().notNull(),
  primaryMuscle: text('primary_muscle').$type<Muscle>().notNull(),
  secondaryMuscles: text('secondary_muscles', { mode: 'json' }).$type<Muscle[]>().notNull().default(sql`'[]'`),
  equipment: text('equipment').$type<Equipment>().notNull(),
  barKg: real('bar_kg'),
  mediaUri: text('media_uri'),
  /** Custom exercises are never hard-deleted while history exists: archive them (spec 05.3). */
  archivedAt: integer('archived_at'),
  ...syncColumns,
});

/** Per-exercise user preferences: persistent note, rest override, bar weight (spec 03.3). */
export const exercisePrefs = sqliteTable('exercise_prefs', {
  exerciseId: text('exercise_id').primaryKey(),
  note: text('note'),
  restSeconds: integer('rest_seconds'),
  barKg: real('bar_kg'),
  ...syncColumns,
});

// ── Routines ─────────────────────────────────────────────────────────

export const folders = sqliteTable('folders', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  position: integer('position').notNull().default(0),
  ...syncColumns,
});

export const routines = sqliteTable(
  'routines',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    note: text('note'),
    folderId: text('folder_id'),
    position: integer('position').notNull().default(0),
    lastUsedAt: integer('last_used_at'),
    archivedAt: integer('archived_at'),
    /** Program template id this routine was copied from (spec 04.4), if any. */
    sourceProgramId: text('source_program_id'),
    ...syncColumns,
  },
  (t) => [index('routines_folder_idx').on(t.folderId)],
);

export const routineExercises = sqliteTable(
  'routine_exercises',
  {
    id: text('id').primaryKey(),
    routineId: text('routine_id').notNull(),
    exerciseId: text('exercise_id').notNull(),
    position: integer('position').notNull(),
    supersetGroup: integer('superset_group'),
    restSeconds: integer('rest_seconds'),
    note: text('note'),
    ...syncColumns,
  },
  (t) => [index('routine_exercises_routine_idx').on(t.routineId)],
);

export const routineSets = sqliteTable(
  'routine_sets',
  {
    id: text('id').primaryKey(),
    routineExerciseId: text('routine_exercise_id').notNull(),
    position: integer('position').notNull(),
    setType: text('set_type').$type<SetType>().notNull().default('N'),
    /** Target: fixed reps => min = max; range => min < max (spec 04.2). */
    targetRepsMin: integer('target_reps_min'),
    targetRepsMax: integer('target_reps_max'),
    targetWeightKg: real('target_weight_kg'),
    targetRpe: real('target_rpe'),
    targetDurationS: integer('target_duration_s'),
    targetDistanceM: real('target_distance_m'),
    ...syncColumns,
  },
  (t) => [index('routine_sets_re_idx').on(t.routineExerciseId)],
);

// ── Workouts ─────────────────────────────────────────────────────────

export const workouts = sqliteTable(
  'workouts',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description'),
    startedAt: integer('started_at').notNull(),
    endedAt: integer('ended_at'),
    /** 'active' = in progress (exactly one at a time, enforced by the unique partial index). */
    status: text('status').$type<WorkoutStatus>().notNull().default('active'),
    routineId: text('routine_id'),
    visibility: text('visibility').$type<Visibility>().notNull().default('private'),
    /** Cached aggregates, recomputed on save (spec 03.13). */
    volumeKg: real('volume_kg').notNull().default(0),
    setCount: integer('set_count').notNull().default(0),
    prCount: integer('pr_count').notNull().default(0),
    /** Strava publication state (spec 16.4). */
    stravaActivityId: integer('strava_activity_id'),
    stravaState: text('strava_state').$type<StravaState>().notNull().default('none'),
    stravaAttempts: integer('strava_attempts').notNull().default(0),
    stravaNextAttemptAt: integer('strava_next_attempt_at'),
    /** Set when the workout came from a CSV import (spec 01 §0.10). */
    importSource: text('import_source').$type<ImportSource>(),
    ...syncColumns,
  },
  (t) => [
    index('workouts_started_idx').on(t.startedAt),
    uniqueIndex('workouts_one_active_idx')
      .on(t.status)
      .where(sql`status = 'active' AND deleted_at IS NULL`),
    uniqueIndex('workouts_strava_idx').on(t.stravaActivityId).where(sql`strava_activity_id IS NOT NULL`),
  ],
);

export const workoutExercises = sqliteTable(
  'workout_exercises',
  {
    id: text('id').primaryKey(),
    workoutId: text('workout_id').notNull(),
    exerciseId: text('exercise_id').notNull(),
    position: integer('position').notNull(),
    supersetGroup: integer('superset_group'),
    note: text('note'),
    /** Exercise-level rest override for this workout only. */
    restSeconds: integer('rest_seconds'),
    ...syncColumns,
  },
  (t) => [index('workout_exercises_workout_idx').on(t.workoutId), index('workout_exercises_exercise_idx').on(t.exerciseId)],
);

export const workoutSets = sqliteTable(
  'workout_sets',
  {
    id: text('id').primaryKey(),
    workoutExerciseId: text('workout_exercise_id').notNull(),
    position: integer('position').notNull(),
    setType: text('set_type').$type<SetType>().notNull().default('N'),
    /** weight_reps: load · reps: added weight (+kg) · assisted: assistance (−kg, stored positive) */
    weightKg: real('weight_kg'),
    reps: integer('reps'),
    durationS: integer('duration_s'),
    distanceM: real('distance_m'),
    rpe: real('rpe'),
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    completedAt: integer('completed_at'),
    /** PR kinds this set achieved at save time, e.g. ["max_weight","e1rm"]. */
    prFlags: text('pr_flags', { mode: 'json' }).$type<PrKind[]>().notNull().default(sql`'[]'`),
    ...syncColumns,
  },
  (t) => [index('workout_sets_we_idx').on(t.workoutExerciseId)],
);

export const workoutPhotos = sqliteTable(
  'workout_photos',
  {
    id: text('id').primaryKey(),
    workoutId: text('workout_id').notNull(),
    /** Local file URI (app documents dir). */
    uri: text('uri').notNull(),
    /** Google Drive file id once backed up. */
    driveFileId: text('drive_file_id'),
    position: integer('position').notNull().default(0),
    ...syncColumns,
  },
  (t) => [index('workout_photos_workout_idx').on(t.workoutId)],
);

// ── Personal records — DERIVED data, recomputed, never merged ────────

export const personalRecords = sqliteTable(
  'personal_records',
  {
    id: text('id').primaryKey(),
    exerciseId: text('exercise_id').notNull(),
    kind: text('kind').$type<PrKind>().notNull(),
    /** For reps_at_weight: the weight tier this record is for (kg). */
    weightKg: real('weight_kg'),
    /** The record value: kg for max_weight/e1rm/session_volume, reps for reps_at_weight. */
    value: real('value').notNull(),
    /** Previous best, to display the delta ("+2,5 kg"). */
    previousValue: real('previous_value'),
    workoutId: text('workout_id').notNull(),
    workoutSetId: text('workout_set_id'),
    achievedAt: integer('achieved_at').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('pr_exercise_idx').on(t.exerciseId, t.kind), index('pr_achieved_idx').on(t.achievedAt)],
);

// ── Body ─────────────────────────────────────────────────────────────

export const bodyMeasurements = sqliteTable(
  'body_measurements',
  {
    id: text('id').primaryKey(),
    kind: text('kind').$type<MeasurementKind>().notNull(),
    /** kg for weight, % for bodyfat, cm for everything else. */
    value: real('value').notNull(),
    measuredAt: integer('measured_at').notNull(),
    note: text('note'),
    photoUri: text('photo_uri'),
    ...syncColumns,
  },
  (t) => [index('measurements_kind_date_idx').on(t.kind, t.measuredAt)],
);

export const progressPhotos = sqliteTable(
  'progress_photos',
  {
    id: text('id').primaryKey(),
    uri: text('uri').notNull(),
    driveFileId: text('drive_file_id'),
    takenAt: integer('taken_at').notNull(),
    pose: text('pose').$type<PhotoPose>().notNull(),
    /** Weight of the day, linked automatically when a weigh-in exists (spec 07.4). */
    weightKg: real('weight_kg'),
    ...syncColumns,
  },
  (t) => [index('progress_photos_date_idx').on(t.takenAt)],
);

// ── Imports (audit trail) ────────────────────────────────────────────

export const imports = sqliteTable('imports', {
  id: text('id').primaryKey(),
  source: text('source').$type<ImportSource>().notNull(),
  fileName: text('file_name'),
  workoutCount: integer('workout_count').notNull().default(0),
  setCount: integer('set_count').notNull().default(0),
  /** Manual exercise mappings decided by the user: { "Bench Press (Barbell)": "developpe-couche-barre" } */
  mappings: text('mappings', { mode: 'json' }).$type<Record<string, string>>().notNull().default(sql`'{}'`),
  importedAt: integer('imported_at').notNull(),
  ...syncColumns,
});

// ── Convenience types ────────────────────────────────────────────────

export type Exercise = typeof exercises.$inferSelect;
export type NewExercise = typeof exercises.$inferInsert;
export type ExercisePref = typeof exercisePrefs.$inferSelect;
export type Folder = typeof folders.$inferSelect;
export type Routine = typeof routines.$inferSelect;
export type RoutineExercise = typeof routineExercises.$inferSelect;
export type RoutineSet = typeof routineSets.$inferSelect;
export type Workout = typeof workouts.$inferSelect;
export type NewWorkout = typeof workouts.$inferInsert;
export type WorkoutExercise = typeof workoutExercises.$inferSelect;
export type WorkoutSet = typeof workoutSets.$inferSelect;
export type NewWorkoutSet = typeof workoutSets.$inferInsert;
export type WorkoutPhoto = typeof workoutPhotos.$inferSelect;
export type PersonalRecord = typeof personalRecords.$inferSelect;
export type BodyMeasurement = typeof bodyMeasurements.$inferSelect;
export type ProgressPhoto = typeof progressPhotos.$inferSelect;
export type ImportRecord = typeof imports.$inferSelect;

/** All user-data tables that take part in backup / merge, in dependency order. */
export const SYNCED_TABLES = {
  exercises,
  exercise_prefs: exercisePrefs,
  folders,
  routines,
  routine_exercises: routineExercises,
  routine_sets: routineSets,
  workouts,
  workout_exercises: workoutExercises,
  workout_sets: workoutSets,
  workout_photos: workoutPhotos,
  body_measurements: bodyMeasurements,
  progress_photos: progressPhotos,
  imports,
} as const;
export type SyncedTableName = keyof typeof SYNCED_TABLES;
