/** Default origin of the free-exercise-db photos (H-005, Unlicense). */
export const FEDB_RAW_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main';

/** Default origin of the exercises-dataset files (H-011, MIT data, GymVisual media). */
export const GV_RAW_BASE = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main';

/** Base URL for `fedb:` keys — override with a CDN mirror when licensed media exists. */
export function fedbBaseUrl(): string {
  return process.env.EXPO_PUBLIC_MEDIA_BASE_URL ?? FEDB_RAW_BASE;
}

/** Base URL for `gv:` keys — override with a CDN mirror when licensed media exists. */
export function gvBaseUrl(): string {
  return process.env.EXPO_PUBLIC_MEDIA_BASE_URL ?? GV_RAW_BASE;
}

/** True when the catalogue media key points at a free-exercise-db exercise. */
export function isFedbKey(key: string | null): key is `fedb:${string}` {
  return key != null && key.startsWith('fedb:');
}

/** True when the catalogue media key points at an exercises-dataset entry (H-011). */
export function isGvKey(key: string | null): key is `gv:${string}` {
  return key != null && key.startsWith('gv:');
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

/**
 * Resolve an exercise media key to a URL (spec 15.9, H-005 + H-011).
 * - `fedb:<id>` → free-exercise-db frame 0 (`thumb`) or frame 1 (`gif`).
 * - `gv:<id>-<media_id>` → exercises-dataset file on GitHub raw: the animated
 *   GIF (`videos/…gif`) or its JPG still (`images/…jpg`). Media © Gym visual.
 *   The id is percent-encoded so keys with spaces still produce a valid URL
 *   (GitHub paths are case-sensitive — uppercase is preserved).
 * - legacy keys keep the old CDN layout.
 * - unknown `scheme:` prefixes and blank keys → null (initials tile).
 * - `EXPO_PUBLIC_MEDIA_BASE_URL` overrides the remote base (self-hosted mirror).
 */
export function mediaUrl(key: string | null, kind: 'thumb' | 'gif' = 'gif'): string | null {
  if (!key) return null
  if (key.startsWith('file://') || key.startsWith('http://') || key.startsWith('https://')) return key
  const frames = mediaFrames(key);
  if (frames) return kind === 'thumb' ? frames[0] : frames[1];
  if (key.startsWith('gv:')) {
    const id = key.slice(3)
    if (!id.trim()) return null
    const base = gvBaseUrl()
    const enc = encodeURIComponent(id)
    return kind === 'thumb' ? `${base}/images/${enc}.jpg` : `${base}/videos/${enc}.gif`
  }
  // Unknown `scheme:` prefix (typo, future key family): no URL to try, so the
  // caller renders the initials tile instead of a broken CDN request (I-007).
  if (key.includes(':')) return null
  if (!key.trim()) return null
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
 * when `both` (exercise page); `gv:` keys warm the JPG still, plus the GIF
 * when `both`. Fire-and-forget at the call site — failures are silent
 * (placeholder) and the promise never rejects.
 */
export async function prefetchMediaKey(key: string | null, both = false): Promise<void> {
  try {
    const frames = mediaFrames(key);
    const urls: (string | null)[] = frames
      ? (both ? [...frames] : [frames[0]!])
      : both && isGvKey(key)
        ? [mediaUrl(key, 'thumb'), mediaUrl(key, 'gif')]
        : [mediaUrl(key, 'thumb')];
    // Drop nulls (unknown keys, I-007) and local files (nothing to fetch).
    const valid = urls.filter((u): u is string => u != null && !u.startsWith('file://'));
    if (valid.length === 0) return;
    const { Image } = await import('expo-image');
    await Image.prefetch(valid, 'disk');
  } catch {
    return;
  }
}

/**
 * Warm the disk cache for one media key (H-011): the page header prefetches the
 * GIF so it loops immediately. `fedb:` keys warm both frames when `gif` is
 * asked (the header loops them). Never throws — prefetch is best-effort.
 */
export async function prefetchMedia(key: string | null, kind: 'thumb' | 'gif' = 'gif'): Promise<void> {
  if (isFedbKey(key)) {
    await prefetchMediaKey(key, kind === 'gif')
    return
  }
  const uri = mediaUrl(key, kind)
  if (!uri || uri.startsWith('file://')) return
  try {
    const { Image } = await import('expo-image')
    await Image.prefetch(uri, { cachePolicy: 'disk' })
  } catch {
    return
  }
}
