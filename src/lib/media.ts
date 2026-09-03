export function mediaUrl(key: string | null, kind: 'thumb' | 'gif' = 'gif'): string | null {
  if (!key) return null
  if (key.startsWith('file://') || key.startsWith('http://') || key.startsWith('https://')) return key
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
