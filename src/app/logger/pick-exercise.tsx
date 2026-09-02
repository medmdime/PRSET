import React from 'react';
import { useLocalSearchParams } from 'expo-router';

import { ExercisePicker } from '@/components/exercises/ExercisePicker';

export default function PickExercise() {
  const params = useLocalSearchParams<{ mode?: string; workoutExerciseId?: string }>();
  const mode = (params.mode as 'add' | 'replace' | 'return') ?? 'add';
  return <ExercisePicker mode={mode} workoutExerciseId={params.workoutExerciseId} />;
}
