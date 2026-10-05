// Exercise media keys (spec 15.9). A key is never a URL of ours:
// - `wg:<slug>` names an illustration bundled in the app (bryllim/workout-guide,
//   CC BY-SA 4.0 — see assets/exercises/ATTRIBUTION.md). Nothing is downloaded.
// - `file://…` / `http(s)://…` is the photo a user attached to a custom exercise.
// - anything else (null, blank, an unknown or retired prefix such as the old
//   `gv:` / `fedb:` families) has no picture: the caller shows the silhouette
//   or the initials.

/** Prefix of the keys that name a bundled illustration. */
export const ILLUSTRATION_PREFIX = 'wg:';

/** Slug of the bundled illustration a media key names, or null. */
export function illustrationSlug(key: string | null): string | null {
  if (key == null || !key.startsWith(ILLUSTRATION_PREFIX)) return null;
  const slug = key.slice(ILLUSTRATION_PREFIX.length);
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? slug : null;
}

/**
 * URI of a user photo, or null. Only `file://` and `http(s)://` keys are URIs;
 * the app never builds a URL from a catalogue key (no media CDN, no hot-link).
 * `kind` is kept for callers written against the former signature.
 */
export function mediaUrl(key: string | null, kind: 'thumb' | 'gif' = 'gif'): string | null {
  void kind;
  if (!key) return null;
  if (key.startsWith('file://') || key.startsWith('http://') || key.startsWith('https://')) return key;
  return null;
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
 * Warm the disk cache for a remote user photo. Bundled illustrations and local
 * files need nothing, so this is a no-op for them. Fire-and-forget at the call
 * site: failures are silent and the promise never rejects. `both` is kept for
 * callers written against the former signature.
 */
export async function prefetchMediaKey(key: string | null, both = false): Promise<void> {
  void both;
  const uri = mediaUrl(key);
  if (uri == null || uri.startsWith('file://')) return;
  try {
    const { Image } = await import('expo-image');
    await Image.prefetch(uri, 'disk');
  } catch {
    return;
  }
}
