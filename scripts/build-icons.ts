#!/usr/bin/env bun
// Renders the PRSET brand assets from the hand-drawn sources in
// `assets/brand/*.svg` (spec 11 §11.1, ticket T-112 §5).
//   bun run icons:build
// Edit the SVG, rebuild, commit the PNGs. Needs one rasterizer, tried in
// order: `rsvg-convert`, `magick`/`convert`, `bunx sharp-cli` (SVG via
// libvips — the fallback used on machines with nothing installed).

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
  { src: 'monogram.svg', dest: 'icon.png', size: 1024 },
  { src: 'monogram-foreground.svg', dest: 'android-icon-foreground.png', size: 1024 },
  { src: 'monogram-transparent.svg', dest: 'android-icon-monochrome.png', size: 1024 },
  { src: 'monogram-transparent.svg', dest: 'splash-icon.png', size: 400 },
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
