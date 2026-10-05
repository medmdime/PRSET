#!/usr/bin/env bun
// Builds src/data/licenses.json from package.json (G-050, spec 08 S9).
//   bun run licenses:build
// - lists every runtime `dependencies` entry with its declared version spec
// - resolves each licence from `node_modules/<pkg>/package.json` ("Unknown"
//   when the package is not installed, so the build never fails on CI)
// - wired into `catalog:build` so the list cannot drift from package.json

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const OUT = join(ROOT, 'src/data/licenses.json');

export interface LicenseRow {
  name: string;
  version: string;
  license: string;
}

/** Pure: merge the declared version specs with the resolved licences (sorted by name). */
export function toLicenseRows(specs: Record<string, string>, licenseOf: (name: string) => string | null): LicenseRow[] {
  return Object.keys(specs)
    .sort()
    .map((name) => ({ name, version: specs[name] ?? '', license: licenseOf(name) ?? 'Unknown' }));
}

/** Read the licence field of an installed package (string, array, or `{ type }`). */
export function installedLicense(root: string, name: string): string | null {
  const pkgPath = join(root, 'node_modules', name, 'package.json');
  if (!existsSync(pkgPath)) return null;
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { license?: unknown; licenses?: unknown };
    if (typeof pkg.license === 'string') return pkg.license;
    if (Array.isArray(pkg.licenses)) {
      const first = pkg.licenses[0] as { type?: unknown } | string | undefined;
      if (typeof first === 'string') return first;
      if (first != null && typeof first.type === 'string') return first.type;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Bundled content that is not an npm dependency: the exercise illustrations
 * (assets/exercises — see ATTRIBUTION.md there; PRSET's changes are stated in
 * the licences screen and in the README) and the translated instructions.
 * Names only: the sentence around them is translated (`about.mediaAttribution`).
 */
export const CONTENT_ROWS: LicenseRow[] = [
  {
    name: 'Workout Guide (Bryl Lim)',
    version: 'github.com/bryllim/workout-guide',
    license: 'CC BY-SA 4.0',
  },
  {
    name: 'Everkinetic',
    version: 'github.com/everkinetic/data',
    license: 'CC BY-SA 4.0',
  },
  {
    name: 'exercises-dataset',
    version: 'github.com/hasaneyldrm/exercises-dataset',
    license: 'MIT',
  },
];

if (import.meta.main) {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { dependencies?: Record<string, string> };
  const rows = toLicenseRows(manifest.dependencies ?? {}, (name) => installedLicense(ROOT, name));
  rows.push(...CONTENT_ROWS);
  rows.sort((a, b) => a.name.localeCompare(b.name));
  mkdirSync(join(ROOT, 'src/data'), { recursive: true });
  writeFileSync(OUT, `${JSON.stringify(rows, null, 2)}\n`);
  console.log(`✓ ${rows.length} packages → src/data/licenses.json`);
}
