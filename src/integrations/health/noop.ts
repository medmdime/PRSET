// Fallback adapter (ticket T-113): Expo Go, web, simulator without Health,
// or a build where the optional native module is missing. Everything
// resolves to "unavailable" so the UI falls back to the denied state and the
// app stays fully functional.

import type { HealthAdapter, HealthWeightPoint, HealthWorkoutInput } from './types';

export const noopAdapter: HealthAdapter = {
  isAvailable: async () => false,
  requestPermissions: async () => 'denied',
  writeWorkout: async (_w: HealthWorkoutInput) => null,
  readLatestWeight: async (): Promise<HealthWeightPoint | null> => null,
  writeWeight: async (_kg: number, _at: number) => {},
};
