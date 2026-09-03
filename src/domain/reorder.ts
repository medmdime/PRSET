/**
 * Chunk-aware reorder (spec 03 §3.8): exercises linked in a superset move as
 * one block. Pure — the UI (`DragList`) and the screen own the gesture.
 */

/** Split items into contiguous chunks: adjacent items with the same `chunkOf` key stay together. */
export function chunksOf<T>(items: T[], chunkOf: (item: T) => string): T[][] {
  const chunks: T[][] = [];
  let current: T[] = [];
  let currentKey: string | null = null;
  for (const item of items) {
    const key = chunkOf(item);
    if (current.length === 0 || key === currentKey) {
      current.push(item);
      currentKey = key;
    } else {
      chunks.push(current);
      current = [item];
      currentKey = key;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

function clampIndex(i: number, n: number): number {
  return Math.max(0, Math.min(n - 1, i));
}

function chunkIndexAt<T>(chunks: T[][], index: number): number {
  let acc = 0;
  for (let i = 0; i < chunks.length; i++) {
    const len = chunks[i]!.length;
    if (index >= acc && index < acc + len) return i;
    acc += len;
  }
  return chunks.length - 1;
}

/**
 * Move the whole chunk containing `fromIndex` onto the chunk containing
 * `toIndex` (before it when moving up, after it when moving down).
 * Out-of-range indexes clamp to the ends. Never mutates the input.
 */
export function moveChunk<T>(items: T[], chunkOf: (item: T) => string, fromIndex: number, toIndex: number): T[] {
  const n = items.length;
  if (n === 0) return [];
  const chunks = chunksOf(items, chunkOf);
  if (chunks.length <= 1) return [...items];
  const src = chunkIndexAt(chunks, clampIndex(fromIndex, n));
  const dst = chunkIndexAt(chunks, clampIndex(toIndex, n));
  if (src === dst) return [...items];
  const next = chunks.slice();
  const moving = next.splice(src, 1)[0]!;
  // After removing `src`, the target chunk sits at `dst` whether we move up
  // (insert before) or down (insert after the shifted chunk).
  next.splice(dst, 0, moving);
  return next.flat();
}
