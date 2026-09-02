// Stable per-installation device id, stamped on every row (sync quartet).
// Used by the Drive merge (which device wrote last) and by the Strava guard
// "only the device that CREATED the workout publishes it" (spec 16.1).

import { newId } from './ids';
import { kv } from './mmkv';

const KEY = 'device.id';

export function deviceId(): string {
  const existing = kv().getString(KEY);
  if (existing) return existing;
  const id = newId();
  kv().set(KEY, id);
  return id;
}
