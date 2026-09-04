// Media cache size for Réglages › Données › Stockage (spec 08 S8, G-049 §3).
// The expo-image disk cache lives in the app cache directory, so its size is
// the cache directory size (expo-file-system 57 new API: `Directory.size`).
// The native import stays inside the async function so bun tests can import
// this module without the native layer.

const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

function trim(value: number): string {
  const rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  return String(rounded).replace('.', ',');
}

/** Format a byte count for the cache row value ("42 Mo"). Pure. */
export function formatCacheSize(bytes: number): string {
  const safe = Number.isFinite(bytes) ? Math.max(0, bytes) : 0;
  if (safe >= GB) return `${trim(safe / GB)} Go`;
  if (safe >= MB) return `${trim(safe / MB)} Mo`;
  if (safe >= KB) return `${trim(safe / KB)} ko`;
  return `${Math.round(safe)} o`;
}

/** Total size of the app cache directory in bytes; 0 when unreadable. */
export async function getMediaCacheSize(): Promise<number> {
  try {
    const { Directory, Paths } = await import('expo-file-system');
    const dir = new Directory(Paths.cache);
    return dir.size ?? 0;
  } catch {
    return 0;
  }
}
