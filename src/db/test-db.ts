// In-memory database for bun tests. Runs the SAME migrations as the app.
//
//   import { createTestDb } from '@/db/test-db';
//   const db = createTestDb();
//   db.insert(workouts).values({...}).run();
//
// Only import this from *.test.ts files (bun:sqlite does not exist in React Native).

import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { join } from 'node:path';

import * as schema from './schema';
import type { AppDb } from './types';

export function createTestDb(): AppDb {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: join(import.meta.dir, 'migrations') });
  return db as unknown as AppDb;
}
