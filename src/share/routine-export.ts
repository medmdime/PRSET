// Share-sheet export for one routine (spec 04 §4.5, ticket T-034 §2).
// React Native only (expo-file-system / expo-sharing / expo-clipboard):
// never imported by bun tests. Payload building stays in `routine-file.ts`.

import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { catalogToView, getCatalogExercise } from '@/catalog/index';
import type { AppDb } from '@/db/types';
import { listCustomExercises } from '@/db/repo/exercises';
import { getRoutine } from '@/db/repo/routines';
import i18n from '@/i18n';
import { showToast } from '@/store/toast';

import { canShareAsLink, encodeLink, sanitizeRoutineFileName, toRoutineFile, type ExerciseDescriptor, type RoutineFile } from './routine-file';

/** Build the validated share payload for a routine (catalogue + my customs resolve). */
export function getRoutineFile(db: AppDb, routineId: string, opts: { sharedBy?: string } = {}): RoutineFile {
  const tree = getRoutine(db, routineId);
  if (!tree) throw new Error(`Routine not found: ${routineId}`);
  const custom = listCustomExercises(db, { includeArchived: true });
  const resolve = (id: string): ExerciseDescriptor | null => {
    const cat = getCatalogExercise(id);
    if (cat) {
      const view = catalogToView(cat, 'fr');
      return {
        name: view.name,
        nameEn: view.nameEn,
        measureType: view.measureType,
        primaryMuscle: view.primaryMuscle,
        secondaryMuscles: [...view.secondaryMuscles],
        equipment: view.equipment,
      };
    }
    const row = custom.find((c) => c.id === id);
    if (!row) return null;
    return {
      name: row.name,
      nameEn: row.nameEn,
      measureType: row.measureType,
      primaryMuscle: row.primaryMuscle,
      secondaryMuscles: [...row.secondaryMuscles],
      equipment: row.equipment,
    };
  };
  return toRoutineFile(tree, resolve, opts);
}

/**
 * « Envoyer le fichier »: write `<title>.prset-routine.json` to the cache
 * directory and open the system share sheet (same pattern as `src/export`).
 */
export async function shareRoutine(db: AppDb, routineId: string): Promise<void> {
  const tree = getRoutine(db, routineId);
  if (!tree) throw new Error(`Routine not found: ${routineId}`);
  const file = getRoutineFile(db, routineId);
  const out = new File(Paths.cache, sanitizeRoutineFileName(tree.title));
  if (out.exists) out.delete();
  out.create();
  out.write(JSON.stringify(file));
  await shareAsync(out.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: i18n.t('routines.share.fileTitle', { title: tree.title }),
  });
}

/**
 * « Copier le lien »: copy the `prset://routine/import?d=…` link. Returns
 * `tooLarge` (with a toast) when the encoded link exceeds the 2 KB budget —
 * the caller disables the row instead.
 */
export async function copyRoutineLink(db: AppDb, routineId: string): Promise<'copied' | 'tooLarge'> {
  const file = getRoutineFile(db, routineId);
  if (!canShareAsLink(file)) {
    showToast({ message: i18n.t('routines.share.tooLarge') });
    return 'tooLarge';
  }
  await Clipboard.setStringAsync(encodeLink(file));
  showToast({ message: i18n.t('routines.share.copied') });
  return 'copied';
}
