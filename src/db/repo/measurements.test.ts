import { describe, expect, test } from 'bun:test';

import { createTestDb } from '@/db/test-db';
import * as measurementsRepo from './measurements';

describe('measurements', () => {
  test('add, list, latestByKind, update, delete', () => {
    const db = createTestDb();
    const m1 = measurementsRepo.addMeasurement(db, { kind: 'weight', value: 80, measuredAt: 1000 });
    measurementsRepo.addMeasurement(db, { kind: 'weight', value: 81, measuredAt: 2000 });
    const list = measurementsRepo.listMeasurements(db, 'weight');
    expect(list.length).toBe(2);
    expect(measurementsRepo.latestByKind(db)['weight']?.value).toBe(81);
    measurementsRepo.updateMeasurement(db, m1.id, { value: 79 });
    expect(measurementsRepo.listMeasurements(db, 'weight').find((m) => m.id === m1.id)?.value).toBe(79);
    measurementsRepo.deleteMeasurement(db, m1.id);
    expect(measurementsRepo.listMeasurements(db, 'weight').length).toBe(1);
  });

  test('restoreMeasurement clears deletedAt (delete-undo toast)', () => {
    const db = createTestDb();
    const m = measurementsRepo.addMeasurement(db, { kind: 'waist', value: 82, measuredAt: 1000 });
    measurementsRepo.deleteMeasurement(db, m.id);
    expect(measurementsRepo.listMeasurements(db, 'waist').length).toBe(0);
    measurementsRepo.restoreMeasurement(db, m.id);
    expect(measurementsRepo.listMeasurements(db, 'waist').length).toBe(1);
  });

  test('photo auto-links same-day weight', () => {
    const db = createTestDb();
    const t = new Date('2026-09-01T10:00:00').getTime();
    measurementsRepo.addMeasurement(db, { kind: 'weight', value: 82.5, measuredAt: t + 1000 });
    const photo = measurementsRepo.addProgressPhoto(db, { uri: 'file://a.jpg', takenAt: t + 5000, pose: 'front' });
    expect(photo.weightKg).toBe(82.5);
    // different day no link
    const t2 = new Date('2026-09-02T10:00:00').getTime();
    const photo2 = measurementsRepo.addProgressPhoto(db, { uri: 'file://b.jpg', takenAt: t2, pose: 'side' });
    expect(photo2.weightKg).toBeNull();
  });

  test('weightOnDay uses dayKey local', () => {
    const db = createTestDb();
    const d1 = new Date('2026-09-01T08:00:00').getTime();
    const d1Later = new Date('2026-09-01T20:00:00').getTime();
    measurementsRepo.addMeasurement(db, { kind: 'weight', value: 80, measuredAt: d1 });
    measurementsRepo.addMeasurement(db, { kind: 'weight', value: 81, measuredAt: d1Later });
    expect(measurementsRepo.weightOnDay(db, d1)).toBe(81); // latest of day
    const d2 = new Date('2026-09-02T08:00:00').getTime();
    expect(measurementsRepo.weightOnDay(db, d2)).toBeNull();
  });

  test('linkWeightToPhotosOnDay backfills same-day live photos', () => {
    const db = createTestDb();
    const t = new Date('2026-09-01T10:00:00').getTime();
    const t2 = new Date('2026-09-02T10:00:00').getTime();
    const sameDay = measurementsRepo.addProgressPhoto(db, { uri: 'file://a.jpg', takenAt: t + 1000, pose: 'front' });
    const otherDay = measurementsRepo.addProgressPhoto(db, { uri: 'file://b.jpg', takenAt: t2, pose: 'side' });
    const deleted = measurementsRepo.addProgressPhoto(db, { uri: 'file://c.jpg', takenAt: t + 2000, pose: 'back' });
    measurementsRepo.deleteProgressPhoto(db, deleted.id);
    const n = measurementsRepo.linkWeightToPhotosOnDay(db, t + 3600_000, 78.4);
    expect(n).toBe(1);
    expect(measurementsRepo.getProgressPhoto(db, sameDay.id)?.weightKg).toBe(78.4);
    expect(measurementsRepo.getProgressPhoto(db, otherDay.id)?.weightKg).toBeNull();
  });

  test('listProgressPhotos ordered desc', () => {
    const db = createTestDb();
    measurementsRepo.addProgressPhoto(db, { uri: 'file://1.jpg', takenAt: 1000, pose: 'front' });
    measurementsRepo.addProgressPhoto(db, { uri: 'file://2.jpg', takenAt: 3000, pose: 'back' });
    const list = measurementsRepo.listProgressPhotos(db);
    expect(list[0]!.takenAt).toBe(3000);
    measurementsRepo.deleteProgressPhoto(db, list[0]!.id);
    expect(measurementsRepo.listProgressPhotos(db).length).toBe(1);
  });

  test('updateProgressPhoto edits pose, date and uri', () => {
    const db = createTestDb();
    const photo = measurementsRepo.addProgressPhoto(db, { uri: 'file://tmp.jpg', takenAt: 1000, pose: 'front' });
    measurementsRepo.updateProgressPhoto(db, photo.id, { pose: 'side', takenAt: 2000, uri: 'file://stored.jpg' });
    const list = measurementsRepo.listProgressPhotos(db);
    expect(list[0]).toMatchObject({ pose: 'side', takenAt: 2000, uri: 'file://stored.jpg' });
  });
});
