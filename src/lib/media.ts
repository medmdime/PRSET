/** Default origin of the free-exercise-db photos (H-005, Unlicense). */
export const FEDB_RAW_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main';

/** Base URL for `fedb:` keys — override with a CDN mirror when licensed media exists. */
export function fedbBaseUrl(): string {
  return process.env.EXPO_PUBLIC_MEDIA_BASE_URL ?? FEDB_RAW_BASE;
}

/** True when the catalogue media key points at a free-exercise-db exercise. */
export function isFedbKey(key: string | null): key is `fedb:${string}` {
  return key != null && key.startsWith('fedb:');
}

/**
 * Resolve a `fedb:<id>` key to its two frames (spec 15.9, H-005):
 * start position (`<id>/0.jpg`) and end position (`<id>/1.jpg`).
 * Returns null for null keys and for non-fedb keys (legacy single-URL path).
 */
export function mediaFrames(key: string | null): [string, string] | null {
  if (!isFedbKey(key)) return null;
  const id = encodeURIComponent(key.slice('fedb:'.length));
  if (!id) return null;
  const base = fedbBaseUrl();
  return [`${base}/exercises/${id}/0.jpg`, `${base}/exercises/${id}/1.jpg`];
}

export function mediaUrl(key: string | null, kind: 'thumb' | 'gif' = 'gif'): string | null {
  if (!key) return null
  if (key.startsWith('file://') || key.startsWith('http://') || key.startsWith('https://')) return key
  const frames = mediaFrames(key);
  if (frames) return kind === 'thumb' ? frames[0] : frames[1];
  const base = process.env.EXPO_PUBLIC_MEDIA_BASE_URL ?? 'https://media.prset.app/exercises'
  return `${base}/${key}${kind === 'thumb' ? '-thumb.jpg' : '.gif'}`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[1]![0]!).toUpperCase()
}

export const MEDIA_CACHE_BUDGET = 200 * 1024 * 1024

export type MediaCacheEntry = { name: string; size: number; mtime: number }

export function ensureCacheBudget(entries: MediaCacheEntry[], budget: number = MEDIA_CACHE_BUDGET): MediaCacheEntry[] {
  const sorted = [...entries].sort((a, b) => a.mtime - b.mtime)
  let total = entries.reduce((sum, e) => sum + e.size, 0)
  const kept: MediaCacheEntry[] = []
  for (const e of sorted) {
    if (total > budget) {
      total -= e.size
      continue
    }
    kept.push(e)
  }
  return kept
}

export async function clearMediaCache(): Promise<void> {
  try {
    const { Image } = await import('expo-image')
    await Image.clearDiskCache()
  } catch {
    return
  }
}

/**
 * Warm the disk cache for one exercise (H-005 §5). Frame 0 always, frame 1
 * when `both` (exercise page). Fire-and-forget at the call site — failures
 * are silent (placeholder) and the promise never rejects.
 */
export async function prefetchMediaKey(key: string | null, both = false): Promise<void> {
  try {
    const frames = mediaFrames(key);
    const urls = frames ? (both ? [...frames] : [frames[0]!]) : mediaUrl(key, 'thumb') ? [mediaUrl(key, 'thumb')!] : [];
    if (urls.length === 0) return;
    const { Image } = await import('expo-image');
    await Image.prefetch(urls, 'disk');
  } catch {
    return;
  }
}
