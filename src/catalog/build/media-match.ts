// Build-time only (never imported by the app): matches catalogue exercises to the
// illustrations of bryllim/workout-guide (CC BY-SA 4.0). Used by
// `scripts/build-media-map.ts`. A wrong picture is worse than none, so the
// automatic match is strict — same movement words AND same equipment family —
// and everything else is a manual decision in `source/media-overrides.json`.

import type { Equipment, Muscle } from '../../domain/enums';

/** One illustrated exercise of the upstream manifest (the fields the match uses). */
export interface MediaManifestEntry {
  slug: string;
  name: string;
  equipment: string;
  primaryMuscle: string;
}

/** The catalogue fields the match uses. */
export interface MediaCatalogRow {
  id: string;
  en: string;
  a: string[];
  e: Equipment;
  m: Muscle;
}

export type EquipmentFamily = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'smith' | 'band' | 'kettlebell' | 'bodyweight' | 'cardio' | 'any';

export type MediaMatch = { slug: string; via: 'override' | 'name' | 'alias' };

/** lowercase → strip diacritics → punctuation to spaces → collapse spaces. */
export function normalizeMediaName(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Spelling variants folded to one token so "Push-up", "push ups" and "pushups" agree. */
const REWRITES: [RegExp, string][] = [
  [/\b(push ups?|pushups?|press ups?)\b/g, 'pushup'],
  [/\b(pull ups?|pullups?)\b/g, 'pullup'],
  [/\b(chin ups?|chinups?)\b/g, 'chinup'],
  [/\b(sit ups?|situps?)\b/g, 'situp'],
  [/\b(step ups?)\b/g, 'stepup'],
  [/\b(v ups?)\b/g, 'vup'],
  [/\b(pull ?downs?)\b/g, 'pulldown'],
  [/\b(push ?downs?)\b/g, 'pushdown'],
  [/\b(pull ?overs?)\b/g, 'pullover'],
  [/\b(pull ?throughs?)\b/g, 'pullthrough'],
  [/\b(skull ?crushers?)\b/g, 'skullcrusher'],
  [/\b(kick ?backs?)\b/g, 'kickback'],
  [/\b(roll ?outs?)\b/g, 'rollout'],
  [/\b(wood ?chop(per)?s?)\b/g, 'woodchop'],
  [/\b(dead ?lifts?)\b/g, 'deadlift'],
  [/\b(t bar|tbar)\b/g, 'tbar'],
  [/\b(ez bar|ez)\b/g, 'ez'],
  [/\b(trap bar|hex bar)\b/g, 'trapbar'],
  [/\b(l sit|lsit)\b/g, 'lsit'],
  [/\b(ski erg|skierg)\b/g, 'skierg'],
  [/\b(biceps?)\b/g, 'biceps'],
  [/\b(triceps?)\b/g, 'triceps'],
  [/\b(one|single|1) arm\b/g, 'singlearm'],
  [/\b(one|single|1) leg\b/g, 'singleleg'],
  [/\bfarmer(s| s)? (walk|carry)\b/g, 'farmercarry'],
  [/\bcaptain s\b/g, 'captain'],
  [/\bsmith machine\b/g, 'smith'],
  [/\b(resistance band|banded|bands)\b/g, 'band'],
  [/\bdb\b/g, 'dumbbell'],
  [/\bbb\b/g, 'barbell'],
  [/\bkb\b/g, 'kettlebell'],
  [/\bflye?s?\b/g, 'fly'],
  [/\bbody ?weight\b/g, 'bodyweight'],
];

const EQUIPMENT_TOKENS: Record<string, EquipmentFamily> = {
  barbell: 'barbell',
  dumbbell: 'dumbbell',
  cable: 'cable',
  machine: 'machine',
  smith: 'smith',
  band: 'band',
  kettlebell: 'kettlebell',
  bodyweight: 'bodyweight',
};

function stem(token: string): string {
  if (token.endsWith('ies') && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith('ches') || token.endsWith('shes')) return token.slice(0, -2);
  if (token.endsWith('s') && token.length > 3 && !token.endsWith('ss') && !token.endsWith('us')) return token.slice(0, -1);
  return token;
}

/**
 * Split a name into its movement words (sorted, de-duplicated — word order does
 * not matter: "Curl (Barbell)" is "Barbell Curl") and the equipment it names.
 */
export function movementKey(name: string): { key: string; equipment: EquipmentFamily[] } {
  let text = normalizeMediaName(name);
  for (const [pattern, replacement] of REWRITES) text = text.replace(pattern, replacement);
  const movement = new Set<string>();
  const equipment = new Set<EquipmentFamily>();
  for (const raw of text.split(' ')) {
    if (!raw) continue;
    const token = stem(raw);
    const family = EQUIPMENT_TOKENS[token];
    if (family) equipment.add(family);
    else movement.add(token);
  }
  return { key: [...movement].sort().join(' '), equipment: [...equipment].sort() };
}

const CATALOG_FAMILY: Record<Equipment, EquipmentFamily> = {
  barre: 'barbell',
  halteres: 'dumbbell',
  poulie: 'cable',
  machine: 'machine',
  smith: 'smith',
  elastique: 'band',
  kettlebell: 'kettlebell',
  poids_du_corps: 'bodyweight',
  autre: 'any',
};

const MANIFEST_FAMILY: Record<string, EquipmentFamily> = {
  Barbell: 'barbell',
  Dumbbell: 'dumbbell',
  Cable: 'cable',
  Machine: 'machine',
  'Resistance Band': 'band',
  Kettlebell: 'kettlebell',
  Bodyweight: 'bodyweight',
  'Pull-up Bar': 'bodyweight',
  Wall: 'bodyweight',
  Towel: 'bodyweight',
  Box: 'bodyweight',
  Bench: 'bodyweight',
  Chair: 'bodyweight',
  Doorway: 'bodyweight',
  Cardio: 'cardio',
  Plate: 'any',
  'Stability Ball': 'any',
};

/** Equipment family of a catalogue row (the `e` field). */
export function catalogFamily(row: Pick<MediaCatalogRow, 'e'>): EquipmentFamily {
  return CATALOG_FAMILY[row.e];
}

/** Equipment family of an illustration: a Smith machine is named in the title, not in the field. */
export function manifestFamily(entry: MediaManifestEntry): EquipmentFamily {
  if (movementKey(entry.name).equipment.includes('smith')) return 'smith';
  return MANIFEST_FAMILY[entry.equipment] ?? 'any';
}

/** Two named implements agree: same family, or one side does not commit to one. */
export function equipmentCompatible(a: EquipmentFamily, b: EquipmentFamily): boolean {
  return a === b || a === 'any' || b === 'any';
}

/**
 * Can this illustration stand for this catalogue row, equipment-wise?
 * Upstream "Cardio" pictures (treadmill, bike, rower…) only fit cardio rows —
 * otherwise "rowing kb" would get the rowing machine.
 */
export function rowAcceptsEntry(row: Pick<MediaCatalogRow, 'e' | 'm'>, entry: MediaManifestEntry): boolean {
  const family = manifestFamily(entry);
  if (family === 'cardio') return row.m === 'cardio';
  return equipmentCompatible(catalogFamily(row), family);
}

/** Upstream primary muscles that can illustrate a catalogue muscle (null = any). */
const MUSCLE_GROUPS: Record<Muscle, string[] | null> = {
  pectoraux: ['Chest', 'Triceps'],
  dos: ['Back', 'Lats', 'Upper Back', 'Lower Back', 'Biceps', 'Rear Delts'],
  epaules: ['Shoulders', 'Rear Delts', 'Upper Back'],
  trapezes: ['Upper Back', 'Shoulders'],
  lombaires: ['Lower Back', 'Back', 'Core', 'Glutes'],
  biceps: ['Biceps', 'Forearms'],
  triceps: ['Triceps', 'Chest'],
  avant_bras: ['Forearms', 'Biceps'],
  quadriceps: ['Quads', 'Glutes', 'Legs'],
  ischio_jambiers: ['Hamstrings', 'Posterior Chain', 'Glutes'],
  fessiers: ['Glutes', 'Hamstrings', 'Posterior Chain'],
  mollets: ['Calves'],
  adducteurs_abducteurs: ['Adductors', 'Glutes', 'Hips'],
  abdominaux: ['Core'],
  cardio: null,
  corps_entier: null,
};

/** True when the illustration's primary muscle belongs to the catalogue muscle's group. */
export function muscleCompatible(muscle: Muscle, primaryMuscle: string): boolean {
  const group = MUSCLE_GROUPS[muscle];
  return group == null || group.includes(primaryMuscle);
}

export interface MediaIndex {
  bySlug: Map<string, MediaManifestEntry>;
  byKey: Map<string, MediaManifestEntry[]>;
}

/** Index the manifest by slug and by movement key. */
export function buildMediaIndex(manifest: MediaManifestEntry[]): MediaIndex {
  const bySlug = new Map<string, MediaManifestEntry>();
  const byKey = new Map<string, MediaManifestEntry[]>();
  for (const entry of manifest) {
    bySlug.set(entry.slug, entry);
    const { key } = movementKey(entry.name);
    const list = byKey.get(key);
    if (list) list.push(entry);
    else byKey.set(key, [entry]);
  }
  return { bySlug, byKey };
}

function lookup(name: string, row: MediaCatalogRow, index: MediaIndex, strictMuscle: boolean): MediaManifestEntry | null {
  const { key, equipment } = movementKey(name);
  if (!key) return null;
  const family = catalogFamily(row);
  // A name that spells another implement than the row's own ("goblet squat
  // kettlebell" as an alias of the dumbbell row) is about another exercise.
  if (equipment.some((named) => !equipmentCompatible(named, family))) return null;
  for (const entry of index.byKey.get(key) ?? []) {
    if (!rowAcceptsEntry(row, entry)) continue;
    if (strictMuscle && !muscleCompatible(row.m, entry.primaryMuscle)) continue;
    return entry;
  }
  return null;
}

/**
 * Map one catalogue row to an illustration, or null.
 * 1. `overrides[id]`: a slug (manual decision) or null (reviewed: no picture fits).
 * 2. The English name: same movement words, compatible equipment.
 * 3. An alias: same, and the primary muscle must agree too (aliases are looser).
 * Throws when an override names a slug the manifest does not have.
 */
export function matchMedia(row: MediaCatalogRow, index: MediaIndex, overrides: Record<string, string | null>): MediaMatch | null {
  if (Object.hasOwn(overrides, row.id)) {
    const slug = overrides[row.id];
    if (slug == null) return null;
    if (!index.bySlug.has(slug)) throw new Error(`media override "${row.id}" → unknown illustration "${slug}"`);
    return { slug, via: 'override' };
  }
  const byName = lookup(row.en, row, index, false);
  if (byName) return { slug: byName.slug, via: 'name' };
  for (const alias of row.a) {
    const hit = lookup(alias, row, index, true);
    if (hit) return { slug: hit.slug, via: 'alias' };
  }
  return null;
}

/** Closest illustrations by shared movement words — a review aid, never used to map. */
export function suggestMedia(row: MediaCatalogRow, index: MediaIndex, limit = 4): string[] {
  const words = new Set([row.en, ...row.a].flatMap((name) => movementKey(name).key.split(' ')).filter(Boolean));
  const scored: { slug: string; score: number }[] = [];
  for (const entry of index.bySlug.values()) {
    const entryWords = movementKey(entry.name).key.split(' ');
    const shared = entryWords.filter((w) => words.has(w)).length;
    if (shared === 0) continue;
    const bonus = rowAcceptsEntry(row, entry) ? 0.5 : 0;
    scored.push({ slug: entry.slug, score: shared / entryWords.length + bonus });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug))
    .slice(0, limit)
    .map((s) => s.slug);
}
