// PRSET — derived palette for accessibility modes (ticket T-111).
//
// Pure module (no React Native imports) so `bun test src/theme` can cover it.
// Tokens stay the single source: this file only overrides copies of them.
//
// Rules (ticket §2):
//   - highContrast (both registers): `line` hardens, `t3 → t2`, `t4 → t3`.
//     Dark veils thicken too (`s1 → 0.14`, `s2 → 0.2`); in light `s1` is
//     already solid white so only the hairline and text roles change.
//   - reduceTransparency: `chrome` becomes the opaque `bg` so blurred chrome
//     (tab bar, logger header, minimised banner) renders solid.

import { palette, type ColorScheme, type Palette } from './tokens';

export interface DeriveOptions {
  scheme: ColorScheme;
  highContrast: boolean;
  reduceTransparency: boolean;
}

/** Effective palette for a scheme + accessibility state. Never mutates the tokens. */
export function derivePalette(scheme: ColorScheme, opts: { highContrast: boolean; reduceTransparency: boolean }): Palette {
  const base = palette(scheme);
  // Tokens are `as const` (readonly): work on a mutable copy.
  const next: { -readonly [K in keyof Palette]: string } = { ...base };
  if (opts.reduceTransparency) {
    next.chrome = base.bg;
  }
  if (opts.highContrast) {
    if (scheme === 'dark') {
      next.s1 = 'rgba(255,255,255,0.14)';
      next.s2 = 'rgba(255,255,255,0.2)';
      next.line = 'rgba(255,255,255,0.4)';
    } else {
      next.line = 'rgba(0,0,0,0.35)';
    }
    next.t3 = base.t2;
    next.t4 = base.t3;
  }
  return next;
}

// ── WCAG contrast helpers (spec 11.10) ─────────────────────────────────
// Small, dependency-free: parse → blend translucent veils over their ground →
// relative luminance → ratio. Tests flatten veils with `blendOver` first so
// the ratio reflects what the eye sees (a veil is never opaque on its own).

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Parse `#rgb`, `#rrggbb`, `rgb(…)` and `rgba(…)` strings from the tokens. */
export function parseColor(color: string): Rgba {
  const hex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(color.trim());
  if (hex) {
    const h = hex[1] as string;
    const full = h.length === 3 ? h.split('').map((ch) => ch + ch).join('') : h;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
      a: 1,
    };
  }
  const fn = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(color.trim());
  if (fn) {
    return { r: Number(fn[1]), g: Number(fn[2]), b: Number(fn[3]), a: fn[4] == null ? 1 : Number(fn[4]) };
  }
  throw new Error(`parseColor: unsupported colour "${color}"`);
}

/** Composite a (possibly translucent) foreground over an opaque background. Returns `rgb(…)`. */
export function blendOver(fg: string, bg: string): string {
  const f = parseColor(fg);
  const b = parseColor(bg);
  const r = Math.round(f.r * f.a + b.r * (1 - f.a));
  const g = Math.round(f.g * f.a + b.g * (1 - f.a));
  const bl = Math.round(f.b * f.a + b.b * (1 - f.a));
  return `rgb(${r},${g},${bl})`;
}

function linearChannel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** Relative luminance of an opaque colour (WCAG 2.1). */
export function luminance(color: string): number {
  const c = parseColor(color);
  return 0.2126 * linearChannel(c.r) + 0.7152 * linearChannel(c.g) + 0.0722 * linearChannel(c.b);
}

/** WCAG contrast ratio of two opaque colours (1–21). Flatten veils with `blendOver` first. */
export function contrastRatio(fg: string, bg: string): number {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}
