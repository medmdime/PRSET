/**
 * Toggle one block id in the in-place superset pick selection (spec 03 §3.9).
 */
export function toggleSupersetPick(selected: string[], id: string): string[] {
  return selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
}

export function nextGroup(blocks: { supersetGroup: number | null }[]): number {
  const max = Math.max(0, ...blocks.map((b) => b.supersetGroup ?? 0));
  return max + 1;
}

/**
 * Zero-based colour index for a superset group (F-005: domain stays pure, so
 * it returns an index — the component maps it onto the SUPERSET palette).
 */
export function groupColourIndex(group: number): number {
  return group - 1;
}

export function groupLabel(group: number): string {
  const idx = (group - 1) % 26;
  return String.fromCharCode(65 + idx);
}

export function normaliseGroups<T extends { supersetGroup: number | null }>(blocks: T[]): T[] {
  const order: number[] = [];
  for (const b of blocks) {
    if (b.supersetGroup != null && !order.includes(b.supersetGroup)) order.push(b.supersetGroup);
  }
  const map = new Map<number, number>();
  order.forEach((g, i) => map.set(g, i + 1));
  const counts = new Map<number, number>();
  for (const b of blocks) {
    if (b.supersetGroup != null) {
      const n = map.get(b.supersetGroup)!;
      counts.set(n, (counts.get(n) ?? 0) + 1);
    }
  }
  return blocks.map((b) => {
    if (b.supersetGroup == null) return b;
    const n = map.get(b.supersetGroup)!;
    if ((counts.get(n) ?? 0) < 2) return { ...b, supersetGroup: null };
    return { ...b, supersetGroup: n };
  });
}

export function isLastInGroup(blocks: { id: string; supersetGroup: number | null }[], blockId: string): boolean {
  const block = blocks.find((b) => b.id === blockId);
  if (!block || block.supersetGroup == null) return true;
  const groupMembers = blocks.filter((b) => b.supersetGroup === block.supersetGroup);
  const last = groupMembers[groupMembers.length - 1];
  return last?.id === blockId;
}

export function contiguousChunks<T extends { supersetGroup: number | null }>(blocks: T[]): T[][] {
  const chunks: T[][] = [];
  let current: T[] = [];
  let currentGroup: number | null = null;
  for (const b of blocks) {
    if (b.supersetGroup == null) {
      if (current.length) {
        chunks.push(current);
        current = [];
      }
      chunks.push([b]);
      currentGroup = null;
    } else if (b.supersetGroup === currentGroup) {
      current.push(b);
    } else {
      if (current.length) chunks.push(current);
      current = [b];
      currentGroup = b.supersetGroup;
    }
  }
  if (current.length) chunks.push(current);
  return chunks;
}
