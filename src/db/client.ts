// SQLite connection + Drizzle instance. One database per app, opened once.
//
// Usage in components:  const db = useDb();   (throws before migrations ran — the
// root layout gates rendering on <DbGate/>)
// Usage in plain modules: import { db } from '@/db/client'

import { drizzle } from 'drizzle-orm/expo-sqlite';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';

import migrations from './migrations/migrations';
import * as schema from './schema';

export const DB_NAME = 'prset.db';

export const sqlite = openDatabaseSync(DB_NAME, { enableChangeListener: true });
sqlite.execSync('PRAGMA journal_mode = WAL;');
sqlite.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });
export type Db = typeof db;

/** Runs pending migrations at startup. Returns { success, error }. */
export function useDbMigrations() {
  return useMigrations(db, migrations);
}
