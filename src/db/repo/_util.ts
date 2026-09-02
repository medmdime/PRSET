// Shared helpers for repositories. Repositories are the ONLY modules that write to SQLite.

import { isNull, type SQL } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';

import { deviceId } from '@/lib/device';
import { now } from '@/lib/ids';

/** WHERE deleted_at IS NULL */
export const notDeleted = (deletedAtColumn: SQLiteColumn): SQL => isNull(deletedAtColumn);

/** Columns to spread into every INSERT. */
export const stampCreate = () => {
  const t = now();
  return { createdAt: t, updatedAt: t, deletedAt: null, deviceId: deviceId() };
};

/** Columns to spread into every UPDATE. */
export const stampUpdate = () => ({ updatedAt: now(), deviceId: deviceId() });

/** Columns to spread into a soft DELETE. */
export const stampDelete = () => {
  const t = now();
  return { updatedAt: t, deletedAt: t, deviceId: deviceId() };
};
