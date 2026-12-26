#!/usr/bin/env bun
// Renders the vector-derived PRSET brand assets from `assets/brand/*.svg`.
//   bun run icons:build
// The app icon is raster art (a glass barbell with a spark on the app's glow),
// exported once and committed as is — this script does not rebuild it:
//   assets/images/icon.png                     1024, the icon itself
//   assets/images/android-icon-background.png  the glow alone, icon scaled to 2/3
//   assets/images/android-icon-foreground.png  the barbell alone, same placement
//   assets/images/splash-icon.png              the barbell alone on transparent
//   assets/images/favicon.png                  icon.png at 48
// What is rendered here is the flat mark: edit the SVG, rebuild, commit the PNG.
// Needs one rasterizer, tried in order: `rsvg-convert`, `magick`/`convert`,
// `bunx sharp-cli` (SVG via libvips — the fallback used on machines with nothing
// installed).

import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const BRAND = join(ROOT, 'assets', 'brand');
const IMAGES = join(ROOT, 'assets', 'images');

interface Target {
  src: string;
  dest: string;
  size: number;
}

const TARGETS: Target[] = [
  { src: 'monogram-foreground.svg', dest: 'android-icon-monochrome.png', size: 1024 },
];

function have(cmd: string): boolean {
  try {
    execFileSync(cmd === 'bunx' ? 'bunx' : 'which', [cmd === 'bunx' ? '--version' : cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function render(src: string, dest: string, size: number): void {
  if (have('rsvg-convert')) {
    execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size), '-o', dest, src], { stdio: 'inherit' });
    return;
  }
  const magick = have('magick') ? 'magick' : have('convert') ? 'convert' : null;
  if (magick) {
    execFileSync(magick, [src, '-resize', `${size}x${size}!`, dest], { stdio: 'inherit' });
    return;
  }
  execFileSync('bunx', ['sharp-cli', '-i', src, '-o', dest, 'resize', String(size), String(size)], {
    stdio: 'inherit',
    cwd: ROOT,
  });
}

let failed = 0;
for (const t of TARGETS) {
  const src = join(BRAND, t.src);
  const dest = join(IMAGES, t.dest);
  console.log(`${t.src} → ${t.dest} (${t.size})`);
  try {
    render(src, dest, t.size);
  } catch (e) {
    failed++;
    console.error(`✗ ${t.dest}: ${(e as Error).message}`);
    continue;
  }
  if (!existsSync(dest) || statSync(dest).size === 0) {
    failed++;
    console.error(`✗ ${dest} was not written (no rasterizer available?)`);
  }
}

if (failed > 0) {
  console.error(`\n${failed} asset(s) failed.`);
  process.exit(1);
}
console.log('\nBrand assets written to assets/images/.');
