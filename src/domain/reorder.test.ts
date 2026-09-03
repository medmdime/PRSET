import { describe, expect, test } from 'bun:test';

import { chunksOf, moveChunk } from './reorder';

type Block = { id: string; supersetGroup: number | null };

const chunkOf = (b: Block): string => (b.supersetGroup != null ? `g${b.supersetGroup}` : b.id);
const ids = (blocks: Block[]): string[] => blocks.map((b) => b.id);

const list: Block[] = [
  { id: 'A', supersetGroup: null },
  { id: 'B', supersetGroup: 1 },
  { id: 'C', supersetGroup: 1 },
  { id: 'D', supersetGroup: null },
];

describe('chunksOf', () => {
  test('groups adjacent same-group items, singles stay alone', () => {
    expect(chunksOf(list, chunkOf).map(ids)).toEqual([['A'], ['B', 'C'], ['D']]);
  });
});

describe('moveChunk', () => {
  test('moving one item of a superset moves the whole chunk down', () => {
    expect(ids(moveChunk(list, chunkOf, 1, 3))).toEqual(['A', 'D', 'B', 'C']);
  });

  test('moving one item of a superset moves the whole chunk up', () => {
    expect(ids(moveChunk(list, chunkOf, 2, 0))).toEqual(['B', 'C', 'A', 'D']);
  });

  test('moving inside the same chunk is a no-op', () => {
    expect(ids(moveChunk(list, chunkOf, 1, 2))).toEqual(['A', 'B', 'C', 'D']);
  });

  test('a lone item moves past a chunk as one step', () => {
    expect(ids(moveChunk(list, chunkOf, 3, 0))).toEqual(['D', 'A', 'B', 'C']);
  });

  test('out-of-range targets clamp to the ends', () => {
    expect(ids(moveChunk(list, chunkOf, 0, 99))).toEqual(['B', 'C', 'D', 'A']);
    expect(ids(moveChunk(list, chunkOf, 3, -5))).toEqual(['D', 'A', 'B', 'C']);
  });

  test('does not mutate the input', () => {
    const before = ids(list);
    moveChunk(list, chunkOf, 1, 3);
    expect(ids(list)).toEqual(before);
  });
});
