// Closed vocabularies (spec 15.5). These are LOCKED: the anatomical silhouette,
// the filter chips and the logger columns all key off these exact strings.
// Never accept free text for any of them.

export const MUSCLES = [
  'pectoraux',
  'dos',
  'trapezes',
  'lombaires',
  'epaules',
  'biceps',
  'triceps',
  'avant_bras',
  'abdominaux',
  'quadriceps',
  'ischio_jambiers',
  'fessiers',
  'mollets',
  'adducteurs_abducteurs',
  'cardio',
  'corps_entier',
] as const;
export type Muscle = (typeof MUSCLES)[number];

/** Readable grouping used by the donut chart (spec 06.3 §5). */
export const MUSCLE_GROUPS: Record<Muscle, 'pectoraux' | 'dos' | 'epaules' | 'bras' | 'jambes' | 'abdos' | 'autre'> = {
  pectoraux: 'pectoraux',
  dos: 'dos',
  trapezes: 'dos',
  lombaires: 'dos',
  epaules: 'epaules',
  biceps: 'bras',
  triceps: 'bras',
  avant_bras: 'bras',
  abdominaux: 'abdos',
  quadriceps: 'jambes',
  ischio_jambiers: 'jambes',
  fessiers: 'jambes',
  mollets: 'jambes',
  adducteurs_abducteurs: 'jambes',
  cardio: 'autre',
  corps_entier: 'autre',
};

export const EQUIPMENT = [
  'barre',
  'halteres',
  'machine',
  'poulie',
  'poids_du_corps',
  'kettlebell',
  'elastique',
  'smith',
  'autre',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

/** Decides the logger columns (spec 03.4). The most important field after the name. */
export const MEASURE_TYPES = ['weight_reps', 'reps', 'assisted', 'duration', 'cardio'] as const;
export type MeasureType = (typeof MEASURE_TYPES)[number];

/** W = warm-up (excluded from volume & PRs) · N = normal · F = failure · D = drop set */
export const SET_TYPES = ['W', 'N', 'F', 'D'] as const;
export type SetType = (typeof SET_TYPES)[number];

export const PR_KINDS = ['max_weight', 'e1rm', 'session_volume', 'reps_at_weight'] as const;
export type PrKind = (typeof PR_KINDS)[number];

export const VISIBILITIES = ['public', 'followers', 'private'] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const MEASUREMENT_KINDS = [
  'weight',
  'bodyfat',
  'neck',
  'shoulders',
  'chest',
  'biceps_l',
  'biceps_r',
  'forearm_l',
  'forearm_r',
  'waist',
  'hips',
  'thigh_l',
  'thigh_r',
  'calf_l',
  'calf_r',
] as const;
export type MeasurementKind = (typeof MEASUREMENT_KINDS)[number];

export const PHOTO_POSES = ['front', 'side', 'back'] as const;
export type PhotoPose = (typeof PHOTO_POSES)[number];

export const STRAVA_STATES = ['none', 'pending', 'sent', 'failed'] as const;
export type StravaState = (typeof STRAVA_STATES)[number];

export const WORKOUT_STATUSES = ['active', 'completed'] as const;
export type WorkoutStatus = (typeof WORKOUT_STATUSES)[number];

export const IMPORT_SOURCES = ['hevy', 'strong', 'prset', 'strava'] as const;
export type ImportSource = (typeof IMPORT_SOURCES)[number];
