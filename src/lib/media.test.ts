import { describe, expect, test } from 'bun:test'
import { initials, mediaUrl } from './media'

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
