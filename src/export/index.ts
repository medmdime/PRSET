// Share-sheet export (spec 09 › Données) — React Native only.
//
// Each function builds its file from SQLite, writes it to the cache directory
// and hands it to the system share sheet (AirDrop, Files, Mail, …). File names
// are `prset-workouts-YYYY-MM-DD.csv`, `prset-measurements-….csv` and
// `prset-backup-….json` (ticket T-072 §2). Never imported by bun tests.

import * as Application from 'expo-application';
import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { resolveExercise } from '@/catalog/index';
import { listCustomExercises } from '@/db/repo/exercises';
import { exportMeasurements } from '@/db/repo/measurements';
import { exportRows } from '@/db/repo/workouts';
import type { AppDb } from '@/db/types';
import i18n from '@/i18n';
import { deviceId } from '@/lib/device';
import { getSettings } from '@/store/settings';
import { serializeBackup } from '@/sync/format';

import { exportFileName, measurementsToCsv, workoutsToCsv } from './csv';

/** Write text to the cache dir (overwriting a previous export) and share it. */
async function writeAndShare(fileName: string, text: string, mimeType: string, dialogTitle: string): Promise<void> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await shareAsync(file.uri, { mimeType, dialogTitle });
}

/**
 * Share the workouts CSV: one row per set, Hevy-compatible columns so it
 * round-trips through the T-071 importer (spec 09 › Données).
 */
export async function exportWorkoutsCsv(db: AppDb): Promise<void> {
  const rows = exportRows(db);
  const custom = listCustomExercises(db, { includeArchived: true });
  const { weightUnit } = getSettings();
  const csv = workoutsToCsv(
    rows,
    (id) => resolveExercise(id, custom)?.name ?? id,
    weightUnit,
  );
  await writeAndShare(exportFileName('workouts'), csv, 'text/csv', i18n.t('settings.exportWorkouts'));
}

/** Share the measurements CSV: kind,value,unit,measured_at,note. */
export async function exportMeasurementsCsv(db: AppDb): Promise<void> {
  const csv = measurementsToCsv(exportMeasurements(db));
  await writeAndShare(exportFileName('measurements'), csv, 'text/csv', i18n.t('settings.exportMeasurements'));
}

/** Share the full JSON backup (same format as the Drive backup, T-081). */
export async function exportBackupJson(db: AppDb): Promise<void> {
  const backup = serializeBackup(db, {
    appVersion: Application.nativeApplicationVersion ?? '0.1.0',
    deviceId: deviceId(),
    settings: getSettings(),
  });
  await writeAndShare(exportFileName('backup'), JSON.stringify(backup), 'application/json', i18n.t('settings.exportBackup'));
}
