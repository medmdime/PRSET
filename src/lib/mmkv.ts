// Tiny key/value store for settings, device id and sync metadata (react-native-mmkv v4).
// Never store workout data here: SQLite (src/db) is the source of truth.

import type { MMKV } from 'react-native-mmkv';

import { reportMissingNativeModule } from './native-modules';

let instance: MMKV | null = null;

// In-memory fallback for bun tests (react-native-mmkv is native-only).
const memStore = new Map<string, string | number | boolean | Uint8Array>();
let useMemory = false;

// Bun test environment cannot parse react-native Flow syntax; force memory fallback.
const isBunTestEnv = typeof process !== 'undefined' && !!(process as unknown as { versions?: { bun?: string } }).versions?.bun;
if (isBunTestEnv) useMemory = true;

let cachedCreateMMKV: ((opts: { id: string }) => MMKV) | null = null;
let warnedMmkvFallback = false;

// Outside bun tests the in-memory map forgets everything on relaunch, so a
// missing native store is worth one warning plus a line in the dev banner.
function warnMmkvFallback(): void {
  if (warnedMmkvFallback || isBunTestEnv) return;
  warnedMmkvFallback = true;
  console.warn(
    '[prset] react-native-mmkv is missing from this dev client — settings will not persist. Rebuild with `bunx expo run:ios --device`.',
  );
  reportMissingNativeModule('react-native-mmkv');
}
function getCreateMMKV(): ((opts: { id: string }) => MMKV) | null {
  if (cachedCreateMMKV) return cachedCreateMMKV;
  if (useMemory) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-mmkv') as { createMMKV: (opts: { id: string }) => MMKV };
    cachedCreateMMKV = mod.createMMKV;
    return cachedCreateMMKV;
  } catch {
    useMemory = true;
    warnMmkvFallback();
    return null;
  }
}

function memMmkv(): MMKV {
  return {
    getString: (k: string) => {
      const v = memStore.get(k);
      return typeof v === 'string' ? v : undefined;
    },
    set: (k: string, v: string | number | boolean | Uint8Array) => {
      memStore.set(k, v);
    },
    delete: (k: string) => {
      memStore.delete(k);
    },
    remove: (k: string) => {
      memStore.delete(k);
    },
    getNumber: (k: string) => {
      const v = memStore.get(k);
      return typeof v === 'number' ? v : undefined;
    },
    getBoolean: (k: string) => {
      const v = memStore.get(k);
      return typeof v === 'boolean' ? v : undefined;
    },
    getBuffer: (k: string) => {
      const v = memStore.get(k);
      return v instanceof Uint8Array ? v : undefined;
    },
    contains: (k: string) => memStore.has(k),
    getAllKeys: () => [...memStore.keys()],
    clearAll: () => memStore.clear(),
    recrypt: () => {},
  } as unknown as MMKV;
}

export function kv(): MMKV {
  if (instance) return instance;
  if (useMemory) {
    instance = memMmkv();
    return instance;
  }
  const createMMKV = getCreateMMKV();
  if (createMMKV) {
    try {
      instance = createMMKV({ id: 'prset' });
      return instance;
    } catch {
      useMemory = true;
      warnMmkvFallback();
    }
  }
  instance = memMmkv();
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
