/**
 * Resolve an exercise media key to a URL (spec 15.9, H-011).
 * - `gv:<id>-<media_id>` → exercises-dataset file on GitHub raw: the animated
 *   GIF (`videos/…gif`) or its JPG still (`images/…jpg`). Media © Gym visual.
 * - legacy keys (H-005 era) keep the old CDN layout.
 * - `EXPO_PUBLIC_MEDIA_BASE_URL` overrides the GymVisual base (self-hosted mirror).
 */
export function mediaUrl(key: string | null, kind: 'thumb' | 'gif' = 'gif'): string | null {
  if (!key) return null
  if (key.startsWith('file://') || key.startsWith('http://') || key.startsWith('https://')) return key
  if (key.startsWith('gv:')) {
    const id = key.slice(3)
    if (!id) return null
    const base = process.env.EXPO_PUBLIC_MEDIA_BASE_URL ?? 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main'
    return kind === 'thumb' ? `${base}/images/${id}.jpg` : `${base}/videos/${id}.gif`
  }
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
 * Warm the disk cache for one media key (H-011): the page header prefetches the
 * GIF so it loops immediately. Never throws — prefetch is best-effort.
 */
export async function prefetchMedia(key: string | null, kind: 'thumb' | 'gif' = 'gif'): Promise<void> {
  const uri = mediaUrl(key, kind)
  if (!uri || uri.startsWith('file://')) return
  try {
    const { Image } = await import('expo-image')
    await Image.prefetch(uri, { cachePolicy: 'disk' })
  } catch {
    return
  }
}
