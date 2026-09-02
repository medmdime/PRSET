export function resolveRestDuration(
  oneOff: number | null | undefined,
  workoutExerciseRest: number | null | undefined,
  exercisePref: number | null | undefined,
  globalDefault: number,
): number {
  if (oneOff != null) return oneOff;
  if (workoutExerciseRest != null) return workoutExerciseRest;
  if (exercisePref != null) return exercisePref;
  return globalDefault;
}
