#!/usr/bin/env bun
// Exercise illustrations: maps the catalogue to the open SVG set
// bryllim/workout-guide (CC BY-SA 4.0, poses derived from Everkinetic) and
// bundles the mapped drawings in the app (owner decision 2026-10-05, M-035).
//
//   bun run scripts/build-media-map.ts          offline — first step of `catalog:build`
//   bun run scripts/build-media-map.ts --sync   re-import the drawings from upstream
//
// Offline (default, runs in CI): reads the catalogue sources, the committed
// snapshot of the upstream manifest (`source/media-manifest.json`) and the manual
// decisions (`source/media-overrides.json`), then writes
//   - `src/catalog/source/media-map.json`   catalogue id → illustration slug
//     (read by build-catalog.ts, which stores `media: "wg:<slug>"`)
//   - `src/components/exercises/illustrations.generated.ts`   slug → the three
//     bundled frames (static imports, so Metro ships them in the binary)
//   - `assets/exercises/ATTRIBUTION.md`   credit, licence, changes, sources
// and checks that every mapped drawing is in `assets/exercises/` — and nothing else.
//
// --sync (needs the network once): downloads the upstream repository at the
// pinned commit into the system temp folder, refreshes the manifest
// snapshot and rewrites `assets/exercises/<slug>/{1,2,3}.svg` for the mapped
// exercises only: cropped to the figure and coordinates rounded (see
// `src/catalog/build/svg-path.ts`). The npm package `@bryllim/workout-guide`
// 1.0.0 only ships PNG frames, hence the repository and not a devDependency.
//
// The match is strict on purpose (`src/catalog/build/media-match.ts`): a wrong
// picture is worse than none. Unmapped exercises keep the silhouette / initials.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildMediaIndex, matchMedia, suggestMedia, type MediaCatalogRow, type MediaManifestEntry } from '../src/catalog/build/media-match';
import { frameCrop, illustrationPath, writeIllustration } from '../src/catalog/build/svg-path';

const ROOT = join(import.meta.dir, '..');
const SRC = join(ROOT, 'src/catalog/source');
const MANIFEST = join(SRC, 'media-manifest.json');
const OVERRIDES = join(SRC, 'media-overrides.json');
const MAP_OUT = join(SRC, 'media-map.json');
const ASSETS = join(ROOT, 'assets/exercises');
const MODULE_OUT = join(ROOT, 'src/components/exercises/illustrations.generated.ts');
/** Outside the repository: the upstream tree has its own scripts, which our lint and typecheck would pick up. */
const SCRATCH = join(tmpdir(), 'prset-media');

const UPSTREAM_REPO = 'https://github.com/bryllim/workout-guide';
/** Pinned upstream commit (main on 2026-10-05). Bump it, then run with --sync. */
const UPSTREAM_COMMIT = 'aac599224bb9780305239607ef98540b7e0ce389';
const FRAMES = [1, 2, 3] as const;
/** Fail loudly rather than ship a catalogue that lost its pictures. */
const MIN_MAPPED = 200;

interface ManifestSnapshotEntry extends MediaManifestEntry {
  /** Everkinetic file the first frame derives from, when upstream records one. */
  source?: string;
}

interface ManifestSnapshot {
  repository: string;
  commit: string;
  exercises: ManifestSnapshotEntry[];
}

interface OverridesFile {
  map: Record<string, string>;
  rejected: Record<string, string>;
}

interface UpstreamManifestEntry extends MediaManifestEntry {
  frames: { index: number; attribution?: { source?: { url?: string } } }[];
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function loadCatalogRows(): MediaCatalogRow[] {
  return readdirSync(SRC)
    .filter((f) => /^\d\d-.*\.json$/.test(f))
    .sort()
    .flatMap((f) => readJson<MediaCatalogRow[]>(join(SRC, f)))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function loadOverrides(): Record<string, string | null> {
  const file = readJson<OverridesFile>(OVERRIDES);
  const out: Record<string, string | null> = { ...file.map };
  for (const id of Object.keys(file.rejected)) out[id] = null;
  return out;
}

/** Download and unpack the pinned upstream commit in the temp folder (cached there). */
function fetchUpstream(): string {
  const dir = join(SCRATCH, `workout-guide-${UPSTREAM_COMMIT.slice(0, 7)}`);
  const pkg = join(dir, 'packages/workout-guide');
  if (existsSync(join(pkg, 'manifest.json'))) return pkg;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const tarball = join(SCRATCH, `workout-guide-${UPSTREAM_COMMIT.slice(0, 7)}.tgz`);
  const url = `https://codeload.github.com/bryllim/workout-guide/tar.gz/${UPSTREAM_COMMIT}`;
  console.log(`downloading ${url}`);
  const curl = spawnSync('curl', ['-fsSL', '-o', tarball, url], { stdio: 'inherit' });
  if (curl.status !== 0) throw new Error('download failed');
  const tar = spawnSync('tar', ['xzf', tarball, '-C', dir, '--strip-components=1'], { stdio: 'inherit' });
  if (tar.status !== 0) throw new Error('unpack failed');
  rmSync(tarball);
  return pkg;
}

function snapshotManifest(pkg: string): ManifestSnapshot {
  const upstream = readJson<UpstreamManifestEntry[]>(join(pkg, 'manifest.json'));
  return {
    repository: UPSTREAM_REPO,
    commit: UPSTREAM_COMMIT,
    exercises: upstream.map((e) => {
      const source = e.frames.find((f) => f.index === 1)?.attribution?.source?.url;
      return { slug: e.slug, name: e.name, equipment: e.equipment, primaryMuscle: e.primaryMuscle, ...(source ? { source } : {}) };
    }),
  };
}

/** Copy the frames of one exercise, cropped to the figure and with rounded coordinates. */
function importFrames(pkg: string, slug: string): void {
  const paths = FRAMES.map((n) => illustrationPath(readFileSync(join(pkg, 'assets', slug, `frame-${n}.svg`), 'utf8')));
  const crop = frameCrop(paths.map((p) => p.d));
  mkdirSync(join(ASSETS, slug), { recursive: true });
  FRAMES.forEach((n, i) => {
    const path = paths[i];
    if (path) writeFileSync(join(ASSETS, slug, `${n}.svg`), writeIllustration(path, crop));
  });
}

function identifier(slug: string, frame: number): string {
  return `${slug.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase()).replace(/^(\d)/, '_$1')}${frame}`;
}

function generatedModule(slugs: string[]): string {
  const imports = slugs.flatMap((slug) => FRAMES.map((n) => `import ${identifier(slug, n)} from '@/assets/exercises/${slug}/${n}.svg';`));
  const rows = slugs.map((slug) => `  '${slug}': [${FRAMES.map((n) => identifier(slug, n)).join(', ')}],`);
  return `// GENERATED by scripts/build-media-map.ts (bun run catalog:build) — do not edit.
// Exercise illustrations bundled in the app: illustration slug → its three
// frames (Metro asset ids). Artwork © Bryl Lim (workout-guide) and Everkinetic,
// CC BY-SA 4.0 — see assets/exercises/ATTRIBUTION.md.

${imports.join('\n')}

/** The three frames of one movement, in order (start → middle → end). */
export type IllustrationFrames = readonly [number, number, number];

export const ILLUSTRATIONS: Readonly<Record<string, IllustrationFrames>> = {
${rows.join('\n')}
};
`;
}

function attribution(snapshot: ManifestSnapshot, slugs: string[]): string {
  const bySlug = new Map(snapshot.exercises.map((e) => [e.slug, e]));
  const derived = slugs.filter((slug) => bySlug.get(slug)?.source);
  const table = derived.map((slug) => `| \`${slug}/1.svg\` | ${bySlug.get(slug)?.source} |`).join('\n');
  return `# Exercise illustrations — attribution

The drawings in this folder are **not** covered by PRSET's GPL-3.0 licence. They are
licensed under the **Creative Commons Attribution-ShareAlike 4.0 International** licence
(CC BY-SA 4.0): https://creativecommons.org/licenses/by-sa/4.0/ — legal code:
https://creativecommons.org/licenses/by-sa/4.0/legalcode

## Credit

- **Workout Guide** by Bryl Lim (https://bryllim.com) — ${snapshot.repository}
  Copyright (c) 2026 Bryl Lim, except where an upstream source is identified below.
  Imported from commit \`${snapshot.commit}\` (\`packages/workout-guide/assets\`).
- **Everkinetic** — https://github.com/everkinetic/data — CC BY-SA 4.0.
  The original pose artwork Workout Guide builds on. Per Workout Guide's ATTRIBUTION.md,
  seventy-six first-pose frames are vector-traced adaptations of rasterized Everkinetic
  SVGs (placed on a transparent 512 × 512 canvas, recoloured for monochrome display and
  vector-traced by Bryl Lim); the ones bundled here are listed at the end of this file.

## Changes made by PRSET

These files are adaptations of the Workout Guide SVG frames. For each exercise PRSET:

- kept only the exercises its catalogue maps (${slugs.length} of ${snapshot.exercises.length}), renamed \`frame-N.svg\` to \`N.svg\`;
- cropped the three frames of an exercise to one common square around the figure;
- rounded the path coordinates to whole units and rewrote the path data in relative form
  (smaller files, same drawing);
- recolours the drawings at display time (they are tinted with the app's text colour).

No other change was made to the artwork. The adapted files stay under CC BY-SA 4.0; the
build step that produces them is \`scripts/build-media-map.ts\`.

## No endorsement

Bryl Lim and Everkinetic do not endorse PRSET or its use of these drawings.

## Frames adapted from Everkinetic (${derived.length})

| File | Everkinetic source |
|---|---|
${table}
`;
}

function main(): void {
  const sync = process.argv.includes('--sync');
  let pkg: string | null = null;
  if (sync) {
    pkg = fetchUpstream();
    writeFileSync(MANIFEST, `${JSON.stringify(snapshotManifest(pkg), null, 1)}\n`);
  }
  const snapshot = readJson<ManifestSnapshot>(MANIFEST);
  const index = buildMediaIndex(snapshot.exercises);
  const overrides = loadOverrides();
  const rows = loadCatalogRows();
  const known = new Set(rows.map((r) => r.id));
  for (const id of Object.keys(overrides)) {
    if (!known.has(id)) throw new Error(`media-overrides.json names an unknown exercise "${id}"`);
  }

  const mapped: Record<string, string> = {};
  const via = { name: 0, alias: 0, override: 0 };
  const unmapped: MediaCatalogRow[] = [];
  for (const row of rows) {
    const hit = matchMedia(row, index, overrides);
    if (!hit) {
      unmapped.push(row);
      continue;
    }
    mapped[row.id] = hit.slug;
    via[hit.via]++;
  }
  const slugs = [...new Set(Object.values(mapped))].sort();

  // Android flattens asset paths to resource names without punctuation: two slugs must not collide.
  const resourceNames = new Map<string, string>();
  for (const slug of slugs) {
    const name = slug.replace(/[^a-z0-9]/g, '');
    const other = resourceNames.get(name);
    if (other) throw new Error(`illustration slugs "${other}" and "${slug}" collide as Android resource names`);
    resourceNames.set(name, slug);
  }

  if (pkg) for (const slug of slugs) importFrames(pkg, slug);

  // Only the mapped drawings ship: drop what is no longer referenced, fail on what is missing.
  mkdirSync(ASSETS, { recursive: true });
  const wanted = new Set(slugs);
  for (const entry of readdirSync(ASSETS)) {
    const path = join(ASSETS, entry);
    if (statSync(path).isDirectory() && !wanted.has(entry)) rmSync(path, { recursive: true });
  }
  const missing = slugs.filter((slug) => FRAMES.some((n) => !existsSync(join(ASSETS, slug, `${n}.svg`))));
  if (missing.length > 0) {
    console.error(`✗ ${missing.length} mapped illustration(s) are not in assets/exercises: ${missing.join(', ')}`);
    console.error('  run `bun run media:sync` (needs the network) to import them.');
    process.exit(1);
  }
  const count = Object.keys(mapped).length;
  if (count < MIN_MAPPED) {
    console.error(`✗ only ${count} exercises mapped (floor ${MIN_MAPPED}). Nothing written.`);
    process.exit(1);
  }

  writeFileSync(MAP_OUT, `${JSON.stringify({ mapped }, null, 1)}\n`);
  writeFileSync(MODULE_OUT, generatedModule(slugs));
  writeFileSync(join(ASSETS, 'ATTRIBUTION.md'), attribution(snapshot, slugs));

  let bytes = 0;
  for (const slug of slugs) for (const n of FRAMES) bytes += statSync(join(ASSETS, slug, `${n}.svg`)).size;
  const pct = ((count / rows.length) * 100).toFixed(1);
  console.log(
    `✓ ${count}/${rows.length} exercises illustrated (${pct} % — ${via.name} by name, ${via.alias} by alias, ${via.override} by override), ` +
      `${slugs.length} drawings × 3 frames, ${(bytes / 1024 / 1024).toFixed(1)} MB in assets/exercises`,
  );
  if (process.argv.includes('--report')) {
    console.log(`unmapped (${unmapped.length}):`);
    for (const row of unmapped) console.log(`  - ${row.id} | ${row.en} | closest: ${suggestMedia(row, index).join(', ') || '—'}`);
  }
}

if (import.meta.main) main();
