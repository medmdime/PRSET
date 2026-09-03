// Android adapter over `react-native-health-connect` 4.1.3 (Health Connect).
// Shapes verified in node_modules/react-native-health-connect: promise
// style, `initialize()`, `getSdkStatus()` (3 = SDK_AVAILABLE),
// `requestPermission([{ accessType, recordType }])`, `readRecords('Weight')`,
// `insertRecords([{ recordType: 'Weight' | 'ExerciseSession', … }])` with
// mass `{ value, unit: 'kilograms' }` and strength sessions
// `exerciseType: 70` (STRENGTH_TRAINING).
//
// Health Connect sessions carry no energy field, so `kcal` is intentionally
// not written on Android (the iOS criterion covers duration + energy; the
// Android criterion covers the strength-training session).
// Lazy import: without the native module every method throws and the sync
// layer treats the store as unavailable.

import type { HealthAdapter, HealthPermissionResult, HealthWeightPoint, HealthWorkoutInput } from './types';

const SDK_AVAILABLE = 3;
const STRENGTH_TRAINING = 70;

interface GrantedPermission {
  accessType?: unknown;
  recordType?: unknown;
}

interface HealthConnectModule {
  initialize(provider?: string): Promise<boolean>;
  getSdkStatus(provider?: string): Promise<number>;
  requestPermission(permissions: { accessType: string; recordType: string }[]): Promise<unknown>;
  getGrantedPermissions(): Promise<unknown>;
  readRecords(recordType: string, options: unknown): Promise<unknown>;
  insertRecords(records: unknown[]): Promise<unknown>;
}

async function loadModule(): Promise<HealthConnectModule> {
  // Literal dynamic import: Metro can bundle the (installed) package while
  // bun tests / Expo Go never execute this path (fake or noop adapter).
  const mod = (await import('react-native-health-connect')) as unknown as Partial<HealthConnectModule>;
  if (typeof mod.initialize !== 'function' || typeof mod.insertRecords !== 'function') {
    throw new Error('Health Connect module missing');
  }
  return mod as HealthConnectModule;
}

const NEEDED = [
  { accessType: 'read', recordType: 'Weight' },
  { accessType: 'write', recordType: 'Weight' },
  { accessType: 'write', recordType: 'ExerciseSession' },
];

function grantedList(raw: unknown): GrantedPermission[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((e): e is GrantedPermission => !!e && typeof e === 'object');
}

function hasAll(granted: GrantedPermission[]): boolean {
  return NEEDED.every((n) => granted.some((g) => g.accessType === n.accessType && g.recordType === n.recordType));
}

function asWeightPoint(raw: unknown): HealthWeightPoint | null {
  if (!raw || typeof raw !== 'object') return null;
  const container = raw as { records?: unknown; result?: unknown };
  const list = Array.isArray(container.records) ? container.records : Array.isArray(container.result) ? container.result : null;
  if (!list || list.length === 0) return null;
  let best: HealthWeightPoint | null = null;
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as { weight?: { inKilograms?: unknown; value?: unknown; unit?: unknown }; time?: unknown };
    let kg: number | null = null;
    if (rec.weight && typeof rec.weight === 'object') {
      if (typeof rec.weight.inKilograms === 'number') kg = rec.weight.inKilograms;
      else if (typeof rec.weight.value === 'number') {
        kg = rec.weight.unit === 'grams' ? rec.weight.value / 1000 : rec.weight.value;
      }
    }
    const at = typeof rec.time === 'string' ? Date.parse(rec.time) : NaN;
    if (kg == null || !(kg > 0) || Number.isNaN(at)) continue;
    if (!best || at > best.at) best = { kg, at };
  }
  return best;
}

export const androidAdapter: HealthAdapter = {
  isAvailable: async () => {
    try {
      const hc = await loadModule();
      const ok = await hc.initialize();
      if (!ok) return false;
      return (await hc.getSdkStatus()) === SDK_AVAILABLE;
    } catch {
      return false;
    }
  },

  requestPermissions: async (): Promise<HealthPermissionResult> => {
    try {
      const hc = await loadModule();
      const ok = await hc.initialize();
      if (!ok) return 'denied';
      await hc.requestPermission(NEEDED);
      const granted = grantedList(await hc.getGrantedPermissions());
      return hasAll(granted) ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  },

  writeWorkout: async (w: HealthWorkoutInput) => {
    const hc = await loadModule();
    await hc.initialize();
    const ids = (await hc.insertRecords([
      {
        recordType: 'ExerciseSession',
        exerciseType: STRENGTH_TRAINING,
        startTime: new Date(w.startedAt).toISOString(),
        endTime: new Date(Math.max(w.endedAt, w.startedAt + 1000)).toISOString(),
        title: w.title,
      },
    ])) as unknown;
    return Array.isArray(ids) && typeof ids[0] === 'string' ? (ids[0] as string) : null;
  },

  readLatestWeight: async () => {
    const hc = await loadModule();
    await hc.initialize();
    const end = new Date();
    const start = new Date(end.getTime() - 90 * 24 * 3600 * 1000);
    const raw = await hc.readRecords('Weight', {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
    });
    return asWeightPoint(raw);
  },

  writeWeight: async (kg: number, at: number) => {
    const hc = await loadModule();
    await hc.initialize();
    await hc.insertRecords([
      {
        recordType: 'Weight',
        weight: { value: kg, unit: 'kilograms' },
        time: new Date(at).toISOString(),
      },
    ]);
  },
};
