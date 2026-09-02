import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/**
 * The database type repositories are written against. Satisfied by both the
 * app database (expo-sqlite, `src/db/client.ts`) and the test database
 * (bun:sqlite, `src/db/test-db.ts`) — same schema, same migrations.
 */
export type AppDb = BaseSQLiteDatabase<'sync', unknown, typeof schema>;
