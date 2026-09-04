import { describe, expect, test } from 'bun:test'
import { ensureCacheBudget, fedbBaseUrl, initials, isFedbKey, mediaFrames, mediaUrl } from './media'

describe('mediaUrl', () => {
  test('null key', () => {
    expect(mediaUrl(null)).toBeNull()
  })
  test('local uri passthrough', () => {
    expect(mediaUrl('file:///a.jpg')).toBe('file:///a.jpg')
    expect(mediaUrl('https://a.com/b.jpg')).toBe('https://a.com/b.jpg')
  })
  test('thumb vs gif', () => {
    expect(mediaUrl('abc', 'thumb')).toBe('https://media.prset.app/exercises/abc-thumb.jpg')
    expect(mediaUrl('abc', 'gif')).toBe('https://media.prset.app/exercises/abc.gif')
  })
  test('gv: keys resolve to the exercises-dataset raw files', () => {
    expect(mediaUrl('gv:0128-RJa4tCo', 'gif')).toBe(
      'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0128-RJa4tCo.gif',
    )
    expect(mediaUrl('gv:0128-RJa4tCo', 'thumb')).toBe(
      'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0128-RJa4tCo.jpg',
    )
  })
  test('gv: with an empty id', () => {
    expect(mediaUrl('gv:')).toBeNull()
  })
})

describe('mediaUrl robustness (I-007)', () => {
  test('gv:0001-abcd resolves to the exact raw GitHub files', () => {
    expect(mediaUrl('gv:0001-abcd', 'gif')).toBe(
      'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0001-abcd.gif',
    )
    expect(mediaUrl('gv:0001-abcd', 'thumb')).toBe(
      'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0001-abcd.jpg',
    )
  })
  test('unknown keys resolve to null', () => {
    expect(mediaUrl('xyz:123')).toBeNull()
    expect(mediaUrl('gv:')).toBeNull()
    expect(mediaUrl('   ')).toBeNull()
    expect(mediaUrl('')).toBeNull()
  })
  test('gv: keys with spaces are percent-encoded, case is preserved', () => {
    expect(mediaUrl('gv:Ab C-12', 'gif')).toBe(
      'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/Ab%20C-12.gif',
    )
    expect(mediaUrl('gv:Ab C-12', 'thumb')).toBe(
      'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/Ab%20C-12.jpg',
    )
  })
})

describe('fedb keys (H-005)', () => {
  test('isFedbKey', () => {
    expect(isFedbKey('fedb:Barbell_Squat')).toBe(true)
    expect(isFedbKey('abc')).toBe(false)
    expect(isFedbKey(null)).toBe(false)
  })
  test('mediaFrames resolves the two frame URLs', () => {
    expect(mediaFrames('fedb:Barbell_Squat')).toEqual([
      `${fedbBaseUrl()}/exercises/Barbell_Squat/0.jpg`,
      `${fedbBaseUrl()}/exercises/Barbell_Squat/1.jpg`,
    ])
  })
  test('mediaFrames null for non-fedb keys', () => {
    expect(mediaFrames(null)).toBeNull()
    expect(mediaFrames('abc')).toBeNull()
    expect(mediaFrames('fedb:')).toBeNull()
  })
  test('mediaUrl maps thumb/gif to frame 0/1', () => {
    expect(mediaUrl('fedb:Barbell_Squat', 'thumb')).toBe(`${fedbBaseUrl()}/exercises/Barbell_Squat/0.jpg`)
    expect(mediaUrl('fedb:Barbell_Squat', 'gif')).toBe(`${fedbBaseUrl()}/exercises/Barbell_Squat/1.jpg`)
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
