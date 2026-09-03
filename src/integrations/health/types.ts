// Health integration seam (spec 09 › Intégrations, ticket T-113).
//
// The app code talks ONLY to `HealthAdapter`. The native SDK can change
// (HealthKit on iOS — currently stubbed as unsupported, T-113 blocked;
// `react-native-health-connect` on Android) without touching anything else.

export interface HealthWorkoutInput {
  startedAt: number;
  endedAt: number;
  kcal: number | null;
  title: string;
}

export interface HealthWeightPoint {
  kg: number;
  at: number;
}

export type HealthPermissionResult = 'granted' | 'denied';

export interface HealthAdapter {
  isAvailable(): Promise<boolean>;
  requestPermissions(): Promise<HealthPermissionResult>;
  /** Returns the external id of the created session, or null when skipped. */
  writeWorkout(w: HealthWorkoutInput): Promise<string | null>;
  readLatestWeight(): Promise<HealthWeightPoint | null>;
  writeWeight(kg: number, at: number): Promise<void>;
}
