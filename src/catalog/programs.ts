// Bundled program templates (spec 04.4). Validated once at load with zod; a
// bad programs.json fails `bun test src/catalog`, never the user.
//
// Levels and goals mirror `Experience` / `Goal` in src/store/settings.ts
// (declared here again so this module stays free of React Native imports).

import { z } from 'zod';

import { EQUIPMENT, SET_TYPES } from '@/domain/enums';

import programsJson from './programs.json';

export const PROGRAM_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type ProgramLevel = (typeof PROGRAM_LEVELS)[number];

export const PROGRAM_GOALS = ['muscle', 'strength', 'fat_loss', 'fitness'] as const;
export type ProgramGoal = (typeof PROGRAM_GOALS)[number];

const I18nText = z.object({ fr: z.string().min(1), en: z.string().min(1) });

export const ProgramSetSchema = z.object({
  setType: z.enum(SET_TYPES).default('N'),
  targetRepsMin: z.number().int().positive().nullable().default(null),
  targetRepsMax: z.number().int().positive().nullable().default(null),
  targetRpe: z.number().min(6).max(10).nullable().default(null),
  targetDurationS: z.number().int().positive().nullable().default(null),
  targetWeightKg: z.number().positive().nullable().default(null),
  targetDistanceM: z.number().positive().nullable().default(null),
});

export const ProgramExerciseSchema = z.object({
  /** catalogue id — must resolve via getCatalogExercise */
  exerciseId: z.string().min(1),
  restSeconds: z.number().int().min(0).nullable().default(null),
  supersetGroup: z.number().int().positive().nullable().default(null),
  note: z.string().nullable().default(null),
  sets: z.array(ProgramSetSchema).min(1),
});

export const ProgramRoutineSchema = z.object({
  title: z.string().min(1),
  note: z.string().nullable().default(null),
  exercises: z.array(ProgramExerciseSchema).min(1),
});

export const ProgramSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: I18nText,
  level: z.enum(PROGRAM_LEVELS),
  goals: z.array(z.enum(PROGRAM_GOALS)).min(1),
  daysPerWeek: z.number().int().min(1).max(7),
  equipment: z.array(z.enum(EQUIPMENT)).min(1),
  durationMin: z.number().int().positive(),
  description: I18nText,
  routines: z.array(ProgramRoutineSchema).min(1),
});

export const ProgramsFileSchema = z.object({
  version: z.number().int().positive(),
  programs: z.array(ProgramSchema).min(1),
});

export type ProgramSet = z.infer<typeof ProgramSetSchema>;
export type ProgramExercise = z.infer<typeof ProgramExerciseSchema>;
export type ProgramRoutine = z.infer<typeof ProgramRoutineSchema>;
export type Program = z.infer<typeof ProgramSchema>;
export type ProgramsFile = z.infer<typeof ProgramsFileSchema>;

/** The parsed, validated program library. */
export const programs: Program[] = ProgramsFileSchema.parse(programsJson).programs;

export const getProgram = (id: string): Program | undefined => programs.find((p) => p.id === id);

/**
 * Pre-filter for "Explorer les programmes" from the onboarding answers
 * (spec 04.4): matching level first, then the rest. Never hides anything.
 */
export function suggestPrograms(opts: { level?: ProgramLevel | null; goals?: ProgramGoal[]; daysPerWeek?: number | null }): Program[] {
  const score = (p: Program) => {
    let s = 0;
    if (opts.level && p.level === opts.level) s += 3;
    if (opts.goals?.length) {
      const matching = p.goals.filter((g) => opts.goals!.includes(g)).length;
      s += (matching / p.goals.length) * 3;
    }
    if (opts.daysPerWeek && p.daysPerWeek === opts.daysPerWeek) s += 2;
    return s;
  };
  return [...programs].sort((a, b) => score(b) - score(a));
}

export function filterPrograms(all: Program[], f: { level?: ProgramLevel | null; goals?: ProgramGoal[]; equipment?: string[] }): Program[] {
  return all.filter((p) => {
    if (f.level && p.level !== f.level) return false;
    if (f.goals?.length && !f.goals.some((g) => p.goals.includes(g as ProgramGoal))) return false;
    if (f.equipment?.length && !f.equipment.every((e) => p.equipment.includes(e as never))) return false;
    return true;
  });
}

export function programCounts(p: Program): { routines: number; sets: number; exercises: number } {
  const routines = p.routines.length;
  let sets = 0;
  let exercises = 0;
  for (const r of p.routines) {
    exercises += r.exercises.length;
    for (const ex of r.exercises) sets += ex.sets.length;
  }
  return { routines, sets, exercises };
}
