import { describe, expect, test } from 'bun:test';

import { avatarVeil, isValidProfileLink, normalizeUsername, profileInitials, validateUsername } from './profile';

describe('validateUsername', () => {
  test('"Tom" lower-cases to "tom" and is accepted', () => {
    expect(normalizeUsername('Tom')).toBe('tom');
    expect(validateUsername('Tom')).toBe(true);
  });
  test('"ab" is rejected (too short)', () => {
    expect(validateUsername('ab')).toBe(false);
  });
  test('"jean-paul" is rejected (hyphen)', () => {
    expect(validateUsername('jean-paul')).toBe(false);
  });
  test('"jean_paul" is accepted', () => {
    expect(validateUsername('jean_paul')).toBe(true);
  });
  test('rejects spaces, accents, empties and > 20 chars', () => {
    expect(validateUsername('')).toBe(false);
    expect(validateUsername('thomas r')).toBe(false);
    expect(validateUsername('thomäs')).toBe(false);
    expect(validateUsername('a'.repeat(21))).toBe(false);
    expect(validateUsername('abc')).toBe(true);
    expect(validateUsername('a'.repeat(20))).toBe(true);
  });
});

describe('isValidProfileLink', () => {
  test('empty is valid (field optional)', () => {
    expect(isValidProfileLink('')).toBe(true);
    expect(isValidProfileLink('   ')).toBe(true);
  });
  test('accepts bare domains and full URLs', () => {
    expect(isValidProfileLink('lien.fr')).toBe(true);
    expect(isValidProfileLink('https://lien.fr')).toBe(true);
    expect(isValidProfileLink('http://blog.lien.fr/a/b?x=1')).toBe(true);
  });
  test('rejects spaces and bare words', () => {
    expect(isValidProfileLink('not a link')).toBe(false);
    expect(isValidProfileLink('justaword')).toBe(false);
    expect(isValidProfileLink('https://')).toBe(false);
  });
});
describe('profileInitials', () => {
  test('two segments give two initials', () => {
    expect(profileInitials('jean_paul')).toBe('JP');
    expect(profileInitials('Thomas R.')).toBe('TR');
  });
  test('single name gives its first two letters', () => {
    expect(profileInitials('tom')).toBe('TO');
    expect(profileInitials('a')).toBe('A');
  });
  test('empty gives a placeholder', () => {
    expect(profileInitials('')).toBe('?');
    expect(profileInitials('   ')).toBe('?');
  });
});

describe('avatarVeil', () => {
  test('deterministic rgba veil at 24 % opacity', () => {
    const a = avatarVeil('thomas_r');
    expect(avatarVeil('thomas_r')).toBe(a);
    expect(a).toMatch(/^rgba\(\d+,\d+,\d+,0\.24\)$/);
  });
  test('case-insensitive (usernames are lower-cased)', () => {
    expect(avatarVeil('Tom')).toBe(avatarVeil('tom'));
  });
});
