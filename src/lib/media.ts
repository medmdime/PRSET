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

export function clearMediaCache(): Promise<void> {
  try {
    const { Image } = require('expo-image') as typeof import('expo-image')
    return Image.clearDiskCache().then(() => undefined)
  } catch {
    return Promise.resolve()
  }
}
