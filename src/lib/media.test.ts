import { describe, expect, test } from 'bun:test'
import { ensureCacheBudget, illustrationSlug, initials, mediaUrl, prefetchMediaKey } from './media'

describe('illustrationSlug', () => {
  test('wg: keys name a bundled illustration', () => {
    expect(illustrationSlug('wg:bench-press')).toBe('bench-press')
    expect(illustrationSlug('wg:t-bar-row')).toBe('t-bar-row')
  })
  test('null, blank and malformed keys name none', () => {
    expect(illustrationSlug(null)).toBeNull()
    expect(illustrationSlug('')).toBeNull()
    expect(illustrationSlug('wg:')).toBeNull()
    expect(illustrationSlug('wg:Bench Press')).toBeNull()
    expect(illustrationSlug('wg:../secret')).toBeNull()
    expect(illustrationSlug('bench-press')).toBeNull()
  })
  test('user photos and retired key families name none', () => {
    expect(illustrationSlug('file:///photo.jpg')).toBeNull()
    expect(illustrationSlug('gv:0128-RJa4tCo')).toBeNull()
    expect(illustrationSlug('fedb:Barbell_Squat')).toBeNull()
  })
})

describe('mediaUrl', () => {
  test('null and blank keys', () => {
    expect(mediaUrl(null)).toBeNull()
    expect(mediaUrl('')).toBeNull()
    expect(mediaUrl('   ')).toBeNull()
  })
  test('user photos pass through, whatever the kind', () => {
    expect(mediaUrl('file:///a.jpg')).toBe('file:///a.jpg')
    expect(mediaUrl('file:///a.jpg', 'thumb')).toBe('file:///a.jpg')
    expect(mediaUrl('https://a.com/b.jpg')).toBe('https://a.com/b.jpg')
    expect(mediaUrl('http://a.com/b.jpg', 'thumb')).toBe('http://a.com/b.jpg')
  })
  test('bundled illustrations are not URLs', () => {
    expect(mediaUrl('wg:bench-press')).toBeNull()
    expect(mediaUrl('wg:bench-press', 'thumb')).toBeNull()
  })
  test('no key ever resolves to a remote host of ours: retired and unknown families give null', () => {
    expect(mediaUrl('gv:0128-RJa4tCo', 'gif')).toBeNull()
    expect(mediaUrl('gv:0128-RJa4tCo', 'thumb')).toBeNull()
    expect(mediaUrl('fedb:Barbell_Squat')).toBeNull()
    expect(mediaUrl('xyz:123')).toBeNull()
    expect(mediaUrl('abc')).toBeNull()
  })
})

describe('prefetchMediaKey', () => {
  test('resolves without fetching for bundled, local and missing media', async () => {
    await expect(prefetchMediaKey('wg:bench-press', true)).resolves.toBeUndefined()
    await expect(prefetchMediaKey('file:///a.jpg')).resolves.toBeUndefined()
    await expect(prefetchMediaKey(null)).resolves.toBeUndefined()
  })
})

describe('initials', () => {
  test('dc', () => {
    expect(initials('Développé couché')).toBe('DC')
  })
  test('single', () => {
    expect(initials('Squat')).toBe('SQ')
  })
  test('empty', () => {
    expect(initials('')).toBe('?')
  })
})

describe('ensureCacheBudget', () => {
  const MB = 1024 * 1024
  test('keeps everything under budget', () => {
    const entries = [
      { name: 'a', size: 100 * MB, mtime: 1 },
      { name: 'b', size: 50 * MB, mtime: 2 },
    ]
    expect(ensureCacheBudget(entries, 200 * MB)).toEqual(entries)
  })
  test('evicts oldest first while over budget', () => {
    const entries = [
      { name: 'a', size: 120 * MB, mtime: 1 },
      { name: 'b', size: 80 * MB, mtime: 2 },
      { name: 'c', size: 60 * MB, mtime: 3 },
    ]
    const kept = ensureCacheBudget(entries, 150 * MB)
    expect(kept.map((e) => e.name)).toEqual(['b', 'c'])
    expect(kept.reduce((s, e) => s + e.size, 0)).toBeLessThanOrEqual(150 * MB)
  })
  test('evicts a single oversized entry', () => {
    const entries = [{ name: 'a', size: 300 * MB, mtime: 1 }]
    expect(ensureCacheBudget(entries, 200 * MB)).toEqual([])
  })
  test('does not mutate input', () => {
    const entries = [
      { name: 'a', size: 120 * MB, mtime: 1 },
      { name: 'b', size: 80 * MB, mtime: 2 },
    ]
    ensureCacheBudget(entries, 150 * MB)
    expect(entries).toHaveLength(2)
  })
})
