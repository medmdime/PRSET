import { describe, expect, test } from 'bun:test';

import { formatCacheSize } from './cache-size';

describe('formatCacheSize', () => {
  test('formats bytes for the data page cache row (spec 08 S8)', () => {
    expect(formatCacheSize(0)).toBe('0 o');
    expect(formatCacheSize(512)).toBe('512 o');
    expect(formatCacheSize(1536)).toBe('1,5 ko');
    expect(formatCacheSize(42 * 1024 * 1024)).toBe('42 Mo');
    expect(formatCacheSize(2 * 1024 * 1024 * 1024)).toBe('2 Go');
  });
});
