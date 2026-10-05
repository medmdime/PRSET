import { describe, expect, test } from 'bun:test';

import {
  buildMediaIndex,
  catalogFamily,
  manifestFamily,
  matchMedia,
  movementKey,
  muscleCompatible,
  normalizeMediaName,
  rowAcceptsEntry,
  suggestMedia,
  type MediaCatalogRow,
  type MediaManifestEntry,
} from './media-match';

const MANIFEST: MediaManifestEntry[] = [
  { slug: 'bench-press', name: 'Bench Press', equipment: 'Barbell', primaryMuscle: 'Chest' },
  { slug: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', equipment: 'Dumbbell', primaryMuscle: 'Chest' },
  { slug: 'smith-machine-bench-press', name: 'Smith Machine Bench Press', equipment: 'Machine', primaryMuscle: 'Chest' },
  { slug: 'push-up', name: 'Push-up', equipment: 'Bodyweight', primaryMuscle: 'Chest' },
  { slug: 'dip', name: 'Dip', equipment: 'Bodyweight', primaryMuscle: 'Triceps' },
  { slug: 'chest-dip', name: 'Chest Dip', equipment: 'Bodyweight', primaryMuscle: 'Chest' },
  { slug: 'rowing', name: 'Rowing', equipment: 'Cardio', primaryMuscle: 'Back' },
  { slug: 'barbell-row', name: 'Barbell Row', equipment: 'Barbell', primaryMuscle: 'Back' },
  { slug: 'clamshell', name: 'Clamshell', equipment: 'Bodyweight', primaryMuscle: 'Glutes' },
  { slug: 'bicep-curl', name: 'Bicep Curl', equipment: 'Dumbbell', primaryMuscle: 'Biceps' },
  { slug: 'ab-wheel', name: 'Ab Wheel Rollout', equipment: 'Bodyweight', primaryMuscle: 'Core' },
  { slug: 'plate-front-raise', name: 'Plate Front Raise', equipment: 'Plate', primaryMuscle: 'Shoulders' },
  { slug: 'goblet-squat', name: 'Goblet Squat', equipment: 'Dumbbell', primaryMuscle: 'Quads' },
];
const index = buildMediaIndex(MANIFEST);

const row = (over: Partial<MediaCatalogRow> & { en: string }): MediaCatalogRow => ({ id: 'x', a: [], e: 'barre', m: 'pectoraux', ...over });

describe('normalizeMediaName', () => {
  test('lowercases, strips accents and punctuation', () => {
    expect(normalizeMediaName('  Développé-Couché (Barre) ')).toBe('developpe couche barre');
    expect(normalizeMediaName('Clean & Jerk')).toBe('clean and jerk');
    expect(normalizeMediaName("Captain's Chair")).toBe('captain s chair');
  });
});

describe('movementKey', () => {
  test('folds spelling variants to one key', () => {
    const key = movementKey('Push-up').key;
    expect(movementKey('push ups').key).toBe(key);
    expect(movementKey('Pushups').key).toBe(key);
    expect(movementKey('Skull Crushers').key).toBe(movementKey('Skullcrusher').key);
    expect(movementKey('Lat Pull Down').key).toBe(movementKey('Lat Pulldown').key);
    expect(movementKey('Farmers Walk').key).toBe(movementKey('Farmer Carry').key);
    expect(movementKey('Tricep Pushdown').key).toBe(movementKey('Triceps Pushdown').key);
    expect(movementKey('One Arm Row').key).toBe(movementKey('Single-Arm Row').key);
  });
  test('word order does not matter and the implement is taken out', () => {
    expect(movementKey('Bench Press (Barbell)')).toEqual({ key: 'bench press', equipment: ['barbell'] });
    expect(movementKey('Barbell Bench Press')).toEqual({ key: 'bench press', equipment: ['barbell'] });
    expect(movementKey('db bench')).toEqual({ key: 'bench', equipment: ['dumbbell'] });
    expect(movementKey('Hip Thrust (Smith Machine)')).toEqual({ key: 'hip thrust', equipment: ['smith'] });
    expect(movementKey('Banded Squat')).toEqual({ key: 'squat', equipment: ['band'] });
  });
  test('plural stems, but not words that end in ss or us', () => {
    expect(movementKey('Dips').key).toBe('dip');
    expect(movementKey('Lunges').key).toBe('lunge');
    expect(movementKey('Crunches').key).toBe('crunch');
    expect(movementKey('Bench Press').key).toBe('bench press');
    expect(movementKey('Flyes').key).toBe('fly');
  });
});

describe('equipment and muscle rules', () => {
  test('families', () => {
    expect(catalogFamily({ e: 'halteres' })).toBe('dumbbell');
    expect(catalogFamily({ e: 'autre' })).toBe('any');
    expect(manifestFamily(MANIFEST[2]!)).toBe('smith');
    expect(manifestFamily(MANIFEST[6]!)).toBe('cardio');
    expect(manifestFamily({ slug: 's', name: 'Odd', equipment: 'Trampoline', primaryMuscle: 'Legs' })).toBe('any');
  });
  test('a cardio machine only illustrates a cardio exercise', () => {
    expect(rowAcceptsEntry({ e: 'machine', m: 'cardio' }, MANIFEST[6]!)).toBe(true);
    expect(rowAcceptsEntry({ e: 'kettlebell', m: 'dos' }, MANIFEST[6]!)).toBe(false);
  });
  test('muscle groups', () => {
    expect(muscleCompatible('pectoraux', 'Chest')).toBe(true);
    expect(muscleCompatible('pectoraux', 'Glutes')).toBe(false);
    expect(muscleCompatible('corps_entier', 'Glutes')).toBe(true);
  });
});

describe('matchMedia', () => {
  test('same movement, same implement, by the English name', () => {
    expect(matchMedia(row({ en: 'Barbell Bench Press' }), index, {})).toEqual({ slug: 'bench-press', via: 'name' });
    expect(matchMedia(row({ en: 'Bench Press (Dumbbell)', e: 'halteres' }), index, {})).toEqual({ slug: 'dumbbell-bench-press', via: 'name' });
    expect(matchMedia(row({ en: 'Bench Press (Smith Machine)', e: 'smith' }), index, {})).toEqual({ slug: 'smith-machine-bench-press', via: 'name' });
    expect(matchMedia(row({ en: 'Push Up', e: 'poids_du_corps' }), index, {})).toEqual({ slug: 'push-up', via: 'name' });
  });
  test('same movement with another implement is not a match', () => {
    expect(matchMedia(row({ en: 'Bench Press (Band)', e: 'elastique' }), index, {})).toBeNull();
    expect(matchMedia(row({ en: 'Bicep Curl (Cable)', e: 'poulie', m: 'biceps' }), index, {})).toBeNull();
  });
  test('an exercise without a fixed implement takes the picture that has its name', () => {
    expect(matchMedia(row({ en: 'Ab Wheel Rollout', e: 'autre', m: 'abdominaux' }), index, {})).toEqual({ slug: 'ab-wheel', via: 'name' });
    expect(matchMedia(row({ en: 'Front Raise (Plate)', e: 'autre', m: 'epaules' }), index, {})).toEqual({ slug: 'plate-front-raise', via: 'name' });
  });
  test('aliases match too, in order, when equipment and muscle agree', () => {
    const curl = row({ en: 'Dumbbell Curl', a: ['bicep curl (dumbbell)', 'db curl'], e: 'halteres', m: 'biceps' });
    expect(matchMedia(curl, index, {})).toEqual({ slug: 'bicep-curl', via: 'alias' });
  });
  test('an alias that names another implement or another muscle is ignored', () => {
    const goblet = row({ en: 'Squat Variation', a: ['goblet squat kettlebell'], e: 'halteres', m: 'quadriceps' });
    expect(matchMedia(goblet, index, {})).toBeNull();
    const abduction = row({ en: 'Hip Abduction', a: ['clamshell'], e: 'poids_du_corps', m: 'pectoraux' });
    expect(matchMedia(abduction, index, {})).toBeNull();
  });
  test('a French alias cannot fall on a cardio machine', () => {
    const kettlebellRow = row({ en: 'Kettlebell Row', a: ['kb row', 'rowing kb'], e: 'kettlebell', m: 'dos' });
    expect(matchMedia(kettlebellRow, index, {})).toBeNull();
    expect(matchMedia(row({ en: 'Rowing Machine', e: 'machine', m: 'cardio' }), index, {})).toEqual({ slug: 'rowing', via: 'name' });
  });
  test('overrides win: a slug, or null to refuse the automatic match', () => {
    const dips = row({ id: 'dips', en: 'Dips', e: 'poids_du_corps' });
    expect(matchMedia(dips, index, {})).toEqual({ slug: 'dip', via: 'name' });
    expect(matchMedia(dips, index, { dips: 'chest-dip' })).toEqual({ slug: 'chest-dip', via: 'override' });
    expect(matchMedia(dips, index, { dips: null })).toBeNull();
  });
  test('an override to an unknown illustration is an error', () => {
    expect(() => matchMedia(row({ id: 'dips', en: 'Dips' }), index, { dips: 'no-such-slug' })).toThrow('no-such-slug');
  });
  test('nothing close: no match', () => {
    expect(matchMedia(row({ en: 'Turkish Get Up', e: 'kettlebell', m: 'corps_entier' }), index, {})).toBeNull();
    expect(matchMedia(row({ en: '(Barbell)' }), index, {})).toBeNull();
  });
});

describe('suggestMedia', () => {
  test('ranks illustrations that share movement words, same implement first', () => {
    const suggestions = suggestMedia(row({ en: 'Floor Press (Barbell)', a: ['bench'] }), index, 2);
    expect(suggestions[0]).toBe('bench-press');
    expect(suggestions).toHaveLength(2);
    expect(suggestMedia(row({ en: 'Yoga', e: 'autre', m: 'corps_entier' }), index)).toEqual([]);
  });
});
