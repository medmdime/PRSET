import { describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';

import { createTestDb } from '@/db/test-db';
import { imports } from '@/db/schema';

import { getLastImport, recordImport } from './imports';

describe('getLastImport', () => {
  test('returns undefined when nothing was ever imported', () => {
    expect(getLastImport(createTestDb())).toBeUndefined();
  });

  test('returns the most recent non-deleted import', () => {
    const db = createTestDb();
    const first = recordImport(db, { source: 'hevy', workoutCount: 10, setCount: 50 });
    const second = recordImport(db, { source: 'strong', workoutCount: 214, setCount: 900 });
    // Pin the order: both rows could share the same importedAt millisecond.
    db.update(imports).set({ importedAt: 1000 }).where(eq(imports.id, first.id)).run();
    const last = getLastImport(db);
    expect(last?.id).toBe(second.id);
    expect(last?.source).toBe('strong');
    expect(last?.workoutCount).toBe(214);
  });
});
