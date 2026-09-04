// Measurements repository — body_measurements and progress_photos.
// Auto-links weightKg on photo via weightOnDay (same local day).

import { and, asc, desc, eq, isNotNull, isNull } from 'drizzle-orm';

import type { MeasurementKind, PhotoPose } from '@/domain/enums';
import { dayKey } from '@/domain/streak';
import { bodyMeasurements, progressPhotos } from '@/db/schema';
import type { AppDb } from '@/db/types';
import { stampCreate, stampDelete, stampUpdate } from '@/db/repo/_util';
import { newId, now } from '@/lib/ids';

export function addMeasurement(
  db: AppDb,
  input: { kind: MeasurementKind; value: number; measuredAt?: number; note?: string | null; photoUri?: string | null },
): typeof bodyMeasurements.$inferSelect {
  const id = newId();
  const t = input.measuredAt ?? now();
  const row = {
    id,
    kind: input.kind,
    value: input.value,
    measuredAt: t,
    note: input.note ?? null,
    photoUri: input.photoUri ?? null,
    ...stampCreate(),
  };
  db.insert(bodyMeasurements).values(row as never).run();
  return db.select().from(bodyMeasurements).where(eq(bodyMeasurements.id, id)).get()! as typeof bodyMeasurements.$inferSelect;
}

export function updateMeasurement(db: AppDb, id: string, patch: Partial<{ kind: MeasurementKind; value: number; measuredAt: number; note: string | null; photoUri: string | null; deletedAt: number | null }>) {
  const upd: Record<string, unknown> = { ...stampUpdate() };
  if (patch.kind !== undefined) upd['kind'] = patch.kind;
  if (patch.value !== undefined) upd['value'] = patch.value;
  if (patch.measuredAt !== undefined) upd['measuredAt'] = patch.measuredAt;
  if (patch.note !== undefined) upd['note'] = patch.note;
  if (patch.photoUri !== undefined) upd['photoUri'] = patch.photoUri;
  // deletedAt is writable so the delete-undo toast can clear it (T-060).
  if (patch.deletedAt !== undefined) upd['deletedAt'] = patch.deletedAt;
  db.update(bodyMeasurements).set(upd as never).where(eq(bodyMeasurements.id, id)).run();
}

/** Undo a swipe-delete: clears `deletedAt` so the row (and the chart) comes back. */
export function restoreMeasurement(db: AppDb, id: string) {
  updateMeasurement(db, id, { deletedAt: null });
}

export function deleteMeasurement(db: AppDb, id: string) {
  db.update(bodyMeasurements).set(stampDelete() as never).where(eq(bodyMeasurements.id, id)).run();
}

export function listMeasurements(db: AppDb, kind: MeasurementKind, opts: { since?: number } = {}): (typeof bodyMeasurements.$inferSelect)[] {
  let rows = db
    .select()
    .from(bodyMeasurements)
    .where(and(eq(bodyMeasurements.kind, kind), isNull(bodyMeasurements.deletedAt)))
    .orderBy(asc(bodyMeasurements.measuredAt))
    .all() as (typeof bodyMeasurements.$inferSelect)[];
  if (opts.since != null) rows = rows.filter((r) => r.measuredAt >= opts.since!);
  return rows;
}

export function latestByKind(db: AppDb): Partial<Record<MeasurementKind, typeof bodyMeasurements.$inferSelect>> {
  const all = db.select().from(bodyMeasurements).where(isNull(bodyMeasurements.deletedAt)).orderBy(desc(bodyMeasurements.measuredAt)).all() as (typeof bodyMeasurements.$inferSelect)[];
  const map: Partial<Record<MeasurementKind, typeof bodyMeasurements.$inferSelect>> = {};
  for (const r of all) {
    if (!map[r.kind as MeasurementKind]) map[r.kind as MeasurementKind] = r;
  }
  return map;
}

export function weightOnDay(db: AppDb, t: number): number | null {
  const key = dayKey(t);
  const rows = db
    .select()
    .from(bodyMeasurements)
    .where(and(eq(bodyMeasurements.kind, 'weight'), isNull(bodyMeasurements.deletedAt)))
    .all() as (typeof bodyMeasurements.$inferSelect)[];
  const sameDay = rows.filter((r) => dayKey(r.measuredAt) === key);
  if (sameDay.length === 0) return null;
  // Latest measurement of the day
  sameDay.sort((a, b) => b.measuredAt - a.measuredAt);
  return sameDay[0]!.value;
}

// ── progress photos ────────────────────────────────────────────────────

/**
 * Backfill `weightKg` on every live progress photo taken the same local day
 * as a weigh-in (spec 07.2: saving a weight links that day's photos).
 * Returns the number of photos updated.
 */
export function linkWeightToPhotosOnDay(db: AppDb, at: number, kg: number): number {
  const key = dayKey(at);
  const rows = db
    .select()
    .from(progressPhotos)
    .where(isNull(progressPhotos.deletedAt))
    .all() as (typeof progressPhotos.$inferSelect)[];
  const sameDay = rows.filter((r) => dayKey(r.takenAt) === key);
  for (const r of sameDay) {
    db.update(progressPhotos)
      .set({ weightKg: kg, ...stampUpdate() } as never)
      .where(eq(progressPhotos.id, r.id))
      .run();
  }
  return sameDay.length;
}

export function addProgressPhoto(
  db: AppDb,
  input: { uri: string; takenAt: number; pose: PhotoPose },
): typeof progressPhotos.$inferSelect {
  const id = newId();
  const weightKg = weightOnDay(db, input.takenAt);
  const row = {
    id,
    uri: input.uri,
    takenAt: input.takenAt,
    pose: input.pose,
    weightKg,
    ...stampCreate(),
  };
  db.insert(progressPhotos).values(row as never).run();
  return db.select().from(progressPhotos).where(eq(progressPhotos.id, id)).get()! as typeof progressPhotos.$inferSelect;
}

export function deleteProgressPhoto(db: AppDb, id: string) {
  db.update(progressPhotos).set(stampDelete() as never).where(eq(progressPhotos.id, id)).run();
}

/** Viewer edits (pose/date) and the post-copy URI update after `copyToDocuments`. */
export function updateProgressPhoto(db: AppDb, id: string, patch: Partial<{ uri: string; takenAt: number; pose: PhotoPose }>) {
  const upd: Record<string, unknown> = { ...stampUpdate() };
  if (patch.uri !== undefined) upd['uri'] = patch.uri;
  if (patch.takenAt !== undefined) upd['takenAt'] = patch.takenAt;
  if (patch.pose !== undefined) upd['pose'] = patch.pose;
  db.update(progressPhotos).set(upd as never).where(eq(progressPhotos.id, id)).run();
}

export function listProgressPhotos(db: AppDb): (typeof progressPhotos.$inferSelect)[] {
  return db
    .select()
    .from(progressPhotos)
    .where(isNull(progressPhotos.deletedAt))
    .orderBy(desc(progressPhotos.takenAt))
    .all() as (typeof progressPhotos.$inferSelect)[];
}

/** One live progress photo row (for the lazy photo-binary sync, T-083). */
export function getProgressPhoto(db: AppDb, id: string): (typeof progressPhotos.$inferSelect) | null {
  const row = db.select().from(progressPhotos).where(eq(progressPhotos.id, id)).get() as typeof progressPhotos.$inferSelect | undefined;
  return row ?? null;
}

/**
 * Live progress photos whose JPEG was never uploaded (`driveFileId IS NULL`):
 * the upload queue of `syncPhotos` (T-083).
 */
export function listPhotosMissingDriveId(db: AppDb): (typeof progressPhotos.$inferSelect)[] {
  return db
    .select()
    .from(progressPhotos)
    .where(and(isNull(progressPhotos.deletedAt), isNull(progressPhotos.driveFileId)))
    .all() as (typeof progressPhotos.$inferSelect)[];
}

/**
 * Live progress photos already backed up (`driveFileId NOT NULL`): candidates
 * for a lazy download. Whether the local file is actually missing is checked
 * by the caller with `File.exists` (T-083) — SQLite cannot know it.
 */
export function listPhotosMissingLocalFile(db: AppDb): (typeof progressPhotos.$inferSelect)[] {
  return db
    .select()
    .from(progressPhotos)
    .where(and(isNull(progressPhotos.deletedAt), isNotNull(progressPhotos.driveFileId)))
    .all() as (typeof progressPhotos.$inferSelect)[];
}

/**
 * Soft-deleted progress photos whose Drive binary still exists: `syncPhotos`
 * deletes the Drive file, then clears `driveFileId` (T-083).
 */
export function listPhotosDeletedWithDriveId(db: AppDb): (typeof progressPhotos.$inferSelect)[] {
  return db
    .select()
    .from(progressPhotos)
    .where(and(isNotNull(progressPhotos.deletedAt), isNotNull(progressPhotos.driveFileId)))
    .all() as (typeof progressPhotos.$inferSelect)[];
}

/** Store (or clear with `null`) the Drive file id of a progress photo row. */
export function setPhotoDriveId(
  db: AppDb,
  table: 'workout_photos' | 'progress_photos',
  id: string,
  driveFileId: string | null,
) {
  if (table !== 'progress_photos') return;
  db.update(progressPhotos)
    .set({ driveFileId, ...stampUpdate() } as never)
    .where(eq(progressPhotos.id, id))
    .run();
}

/**
 * Every live measurement for the CSV export (spec 09 › Données), oldest
 * first (ticket T-072).
 */
export function exportMeasurements(db: AppDb): (typeof bodyMeasurements.$inferSelect)[] {
  return db
    .select()
    .from(bodyMeasurements)
    .where(isNull(bodyMeasurements.deletedAt))
    .orderBy(asc(bodyMeasurements.measuredAt))
    .all() as (typeof bodyMeasurements.$inferSelect)[];
}
