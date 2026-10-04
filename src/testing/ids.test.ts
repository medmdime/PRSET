import { describe, expect, test } from 'bun:test';

import { ids, subId } from './ids';

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Every string reachable from the registry; builders are called with sample positions. */
function collect(node: unknown, out: string[] = []): string[] {
  if (typeof node === 'string') out.push(node);
  else if (typeof node === 'function') collect((node as (...a: number[]) => unknown)(0, 1), out);
  else if (node && typeof node === 'object') for (const v of Object.values(node)) collect(v, out);
  return out;
}

describe('test id registry', () => {
  const all = collect(ids);

  test('is not empty', () => {
    expect(all.length).toBeGreaterThan(20);
  });

  test('every id is kebab-case', () => {
    expect(all.filter((id) => !KEBAB.test(id))).toEqual([]);
  });

  test('every id is unique', () => {
    const seen = new Set<string>();
    const dup = all.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
    expect(dup).toEqual([]);
  });

  test('builders give distinct ids per position', () => {
    expect(ids.setRow(0, 0).check).not.toBe(ids.setRow(0, 1).check);
    expect(ids.setRow(1, 0).check).not.toBe(ids.setRow(0, 1).check);
    expect(ids.block(0).menu).not.toBe(ids.block(1).menu);
  });

  test('subId suffixes a base and stays undefined without one', () => {
    expect(subId('rest-step', 'plus')).toBe('rest-step-plus');
    expect(subId(undefined, 'plus')).toBeUndefined();
  });
});
