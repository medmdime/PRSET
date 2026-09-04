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

if (import.meta.main) {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { dependencies?: Record<string, string> };
  const rows = toLicenseRows(manifest.dependencies ?? {}, (name) => installedLicense(ROOT, name));
  // H-005: the exercise photos are public domain (not a dependency).
  rows.push({
    name: 'free-exercise-db',
    version: 'github:yuhonas/free-exercise-db#main',
    license: 'Unlicense (public domain), photos of the exercise catalogue',
  });
  rows.sort((a, b) => a.name.localeCompare(b.name));
  mkdirSync(join(ROOT, 'src/data'), { recursive: true });
  writeFileSync(OUT, `${JSON.stringify(rows, null, 2)}\n`);
  console.log(`✓ ${rows.length} packages → src/data/licenses.json`);
}
