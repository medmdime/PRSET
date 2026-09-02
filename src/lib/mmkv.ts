// Tiny key/value store for settings, device id and sync metadata (react-native-mmkv v4).
// Never store workout data here: SQLite (src/db) is the source of truth.

import { createMMKV, type MMKV } from 'react-native-mmkv';

let instance: MMKV | null = null;

export function kv(): MMKV {
  if (!instance) instance = createMMKV({ id: 'prset' });
  return instance;
}

export const kvGetJSON = <T>(key: string, fallback: T): T => {
  const raw = kv().getString(key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

export const kvSetJSON = (key: string, value: unknown) => kv().set(key, JSON.stringify(value));
