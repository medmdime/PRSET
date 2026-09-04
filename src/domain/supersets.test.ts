import { describe, expect, test } from 'bun:test';

import { contiguousChunks, groupColourIndex, groupLabel, isLastInGroup, nextGroup, normaliseGroups, toggleSupersetPick } from './supersets';

describe('supersets', () => {
  test('nextGroup', () => {
    expect(nextGroup([{ supersetGroup: null }, { supersetGroup: 2 }])).toBe(3);
    expect(nextGroup([])).toBe(1);
  });
  test('groupColourIndex is a zero-based palette index', () => {
    expect(groupColourIndex(1)).toBe(0);
    expect(groupColourIndex(2)).toBe(1);
  });
  test('groupLabel', () => {
    expect(groupLabel(1)).toBe('A');
    expect(groupLabel(2)).toBe('B');
  });
  test('normaliseGroups removes singles', () => {
    const blocks = [{ supersetGroup: 5 }, { supersetGroup: 5 }, { supersetGroup: 9 }];
    const n = normaliseGroups(blocks as never);
    expect(n[0]!.supersetGroup).toBe(1);
    expect(n[1]!.supersetGroup).toBe(1);
    expect(n[2]!.supersetGroup).toBe(null);
  });
  test('isLastInGroup', () => {
    const blocks = [{ id: 'a', supersetGroup: 1 }, { id: 'b', supersetGroup: 1 }, { id: 'c', supersetGroup: null }];
    expect(isLastInGroup(blocks, 'a')).toBe(false);
    expect(isLastInGroup(blocks, 'b')).toBe(true);
    expect(isLastInGroup(blocks, 'c')).toBe(true);
  });
  test('contiguousChunks', () => {
    const blocks = [{ supersetGroup: 1 }, { supersetGroup: 1 }, { supersetGroup: null }, { supersetGroup: 2 }];
    const chunks = contiguousChunks(blocks as never);
    expect(chunks.length).toBe(3);
    expect(chunks[0]!.length).toBe(2);
  });
});

// In-place superset pick selection (G-020, spec 03 §3.9).
describe('toggleSupersetPick', () => {
  test('adds an id that is not selected', () => {
    expect(toggleSupersetPick([], 'a')).toEqual(['a']);
    expect(toggleSupersetPick(['a'], 'b')).toEqual(['a', 'b']);
  });

  test('removes an id that is already selected', () => {
    expect(toggleSupersetPick(['a', 'b'], 'a')).toEqual(['b']);
  });

  test('toggling twice restores the list', () => {
    expect(toggleSupersetPick(toggleSupersetPick(['a'], 'b'), 'b')).toEqual(['a']);
  });
});
