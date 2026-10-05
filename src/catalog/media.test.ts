// The catalogue's pictures are bundled illustrations (bryllim/workout-guide,
// CC BY-SA 4.0): every key must name a drawing that is really in the repo, the
// generated asset module must list exactly those, and nothing may point at a
// remote host any more (the Gym Visual hot-link is gone — M-035).

import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { illustrationSlug, mediaUrl } from '@/lib/media';

import { buildMediaIndex, matchMedia, type MediaCatalogRow, type MediaManifestEntry } from './build/media-match';
import { catalog } from './index';

const ROOT = join(import.meta.dir, '../..');
const SOURCE = join(import.meta.dir, 'source');
const ASSETS = join(ROOT, 'assets/exercises');

const readJson = <T,>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const keys = catalog.exercises.map((e) => e.media).filter((k): k is string => k != null);
const slugs = [...new Set(keys.map((k) => illustrationSlug(k)))];

describe('catalogue media', () => {
  test('every key names a bundled illustration: no remote family is left', () => {
    expect(keys.length).toBeGreaterThanOrEqual(200);
    for (const key of keys) {
      expect(illustrationSlug(key)).not.toBeNull();
      expect(mediaUrl(key)).toBeNull();
    }
    const text = readFileSync(join(import.meta.dir, 'catalog.json'), 'utf8');
    expect(text).not.toContain('"gv:');
    expect(text).not.toContain('"fedb:');
  });

  test('each illustration has its three frames in assets/exercises, and only mapped ones ship', () => {
    for (const slug of slugs) {
      for (const frame of [1, 2, 3]) expect(existsSync(join(ASSETS, String(slug), `${frame}.svg`))).toBe(true);
    }
    const shipped = readdirSync(ASSETS).filter((entry) => statSync(join(ASSETS, entry)).isDirectory());
    expect(shipped.sort()).toEqual(slugs.map(String).sort());
  });

  test('the generated asset module lists exactly the mapped illustrations', () => {
    const module = readFileSync(join(ROOT, 'src/components/exercises/illustrations.generated.ts'), 'utf8');
    const listed = [...module.matchAll(/^ {2}'([a-z0-9-]+)': \[/gm)].map((m) => m[1]);
    expect(listed.sort()).toEqual(slugs.map(String).sort());
    expect(module.match(/^import /gm)?.length).toBe(slugs.length * 3);
  });

  test('the bundled drawings are single-path SVGs on a square canvas', () => {
    for (const slug of slugs) {
      const sizes = [1, 2, 3].map((frame) => {
        const svg = readFileSync(join(ASSETS, String(slug), `${frame}.svg`), 'utf8');
        const match = /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="(\d+)" height="(\d+)" viewBox="0 0 (\d+) (\d+)"><path fill="#fff"( fill-rule="evenodd")? d="[^"]+"\/><\/svg>\n$/.exec(svg);
        expect(match).not.toBeNull();
        expect(new Set(match?.slice(1, 5)).size).toBe(1);
        return match?.[1];
      });
      // One crop for the three frames, so they stay registered when they crossfade.
      expect(new Set(sizes).size).toBe(1);
    }
  });

  test('the credit file sits next to the drawings', () => {
    const attribution = readFileSync(join(ASSETS, 'ATTRIBUTION.md'), 'utf8');
    for (const needle of ['Bryl Lim', 'https://github.com/bryllim/workout-guide', 'https://github.com/everkinetic/data', 'https://creativecommons.org/licenses/by-sa/4.0/', 'Changes made by PRSET']) {
      expect(attribution).toContain(needle);
    }
  });
});

describe('media mapping', () => {
  const manifest = readJson<{ exercises: MediaManifestEntry[] }>(join(SOURCE, 'media-manifest.json'));
  const overridesFile = readJson<{ map: Record<string, string>; rejected: Record<string, string> }>(join(SOURCE, 'media-overrides.json'));
  const mapped = readJson<{ mapped: Record<string, string> }>(join(SOURCE, 'media-map.json')).mapped;
  const rows = readdirSync(SOURCE)
    .filter((f) => /^\d\d-.*\.json$/.test(f))
    .flatMap((f) => readJson<MediaCatalogRow[]>(join(SOURCE, f)));
  const index = buildMediaIndex(manifest.exercises);
  const overrides: Record<string, string | null> = { ...overridesFile.map };
  for (const id of Object.keys(overridesFile.rejected)) overrides[id] = null;

  test('media-map.json is what the sources, the manifest and the overrides give', () => {
    const expected: Record<string, string> = {};
    for (const row of rows) {
      const hit = matchMedia(row, index, overrides);
      if (hit) expected[row.id] = hit.slug;
    }
    expect(mapped).toEqual(expected);
  });

  test('the built catalogue carries that mapping', () => {
    for (const exercise of catalog.exercises) {
      const slug = mapped[exercise.id];
      expect(exercise.media).toBe(slug ? `wg:${slug}` : null);
    }
  });

  test('overrides name real exercises, and a rejection says why', () => {
    const ids = new Set(rows.map((r) => r.id));
    for (const id of [...Object.keys(overridesFile.map), ...Object.keys(overridesFile.rejected)]) expect(ids.has(id)).toBe(true);
    for (const reason of Object.values(overridesFile.rejected)) expect(reason.length).toBeGreaterThan(10);
    for (const id of Object.keys(overridesFile.map)) expect(overridesFile.rejected[id]).toBeUndefined();
  });

  test('the same movement in the catalogue twice gets the same picture', () => {
    expect(mapped['good-morning']).toBe(mapped['extra-good-morning-barre']);
    expect(mapped['gainage-lateral']).toBe(mapped['extra-planche-laterale']);
  });
});
