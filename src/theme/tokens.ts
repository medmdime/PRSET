// PRSET — design tokens, ported to React Native.
//
// SOURCE OF TRUTH for colours and type. Supersedes the colour/typo tables of
// specs/11-design-system.md §11.2–11.3 (the board "PRSET Planche" moved the
// system to a dark, Partiful-derived register). Everything else in spec 11
// (grid, materials, motion, haptics, charts, accessibility) still applies.
//
// Two rules structure the dark register:
//   1. SURFACES ARE WHITE VEILS, NOT SOLID GREYS. A veil composes with what is
//      underneath (glow, gradient, photo), so elevation stays legible even
//      above a PR celebration.
//   2. A SHADOW IS INVISIBLE ON BLACK. In dark, the hairline separates the
//      card, not the shadow. In light, the shadow takes that role back.
//
// Colour appears in exactly two places: the status of a set, and the
// gradients/glows — which are surfaces, never a component.

export type ColorScheme = 'dark' | 'light';

/** Dark register — the DEFAULT. The app is used in a gym. */
export const DARK = {
  bg: '#000000',
  s1: 'rgba(255,255,255,0.08)',
  s2: 'rgba(255,255,255,0.12)',
  line: 'rgba(255,255,255,0.16)',
  chrome: 'rgba(10,10,12,0.52)',
  chromeHighlight: 'rgba(255,255,255,0.06)',
  edge: '#FFFFFF',

  t1: '#FFFFFF', // titles, values
  t2: '#CCCCCC', // secondary running text
  t3: '#999999', // descriptions, meaningful placeholders (previous values)
  t4: '#666666', // captions, metadata
  t5: '#3A3A3C', // disabled

  primary: '#FFFFFF', // the action is WHITE on black
  ink: '#000000', // text on the action
  nav: '#FFFFFF', // H-002: the active tab reads in t1 — no warm accent since 2026-09-04

  // Set semantics: a status, never a decoration.
  success: '#31C431', // validated set
  /** Fill of a validated set row: `success` thinned so the whole row reads as done and the values stay at full contrast. */
  successTint: withAlpha('#31C431', 0.22),
  warm: '#FFAE00', // warm-up (excluded from volume — rule 03.13)
  fail: '#FF5A5F', // failure
  drop: '#7B8FE8', // drop set
  /** A personal record: the trophy glyph and (thinned with `withAlpha`) the ground of its badge. Owner request 2026-10-05. */
  record: '#F2C14E',

  tabBar: 'rgba(18,18,20,0.9)',

  /** Opaque board surface for the numeric keyboard panel (G-067): the list must not show through the keys. */
  keyboard: 'rgba(29,32,39,0.94)',

  /**
   * Opaque sheet surface: what `s2` looks like over `bg`. For the places where
   * nothing is drawn behind the sheet's veil — Android bottom sheets, which
   * have no system material (M-029).
   */
  sheet: '#1F1F1F',

  /**
   * Anatomical silhouette (`Silhouette`): a neutral grey body, its muscles a
   * shade apart with a visible separation line, and the muscles worked on a
   * red scale — `heat1` (a little) to `heat4` (the most; primary muscles).
   */
  body: '#2C2C30',
  muscle: '#47474D',
  muscleLine: '#7C7C84',
  heat1: '#6B2A2D',
  heat2: '#A1363A',
  heat3: '#D5464B',
  heat4: '#FF5A5F',

  /** Modal scrim over content (dialogs). Built with withAlpha so no literal lives outside this file. */
  scrim: withAlpha('#000000', 0.6),
  /** Strong scrim for full-screen media (photo viewer). */
  scrimStrong: withAlpha('#000000', 0.9),
} as const;

/** Light register — same system, inverted values. Secondary register. */
export const LIGHT = {
  bg: '#FFFFFF',
  s1: '#FFFFFF',
  s2: '#F2F2F2',
  line: 'rgba(0,0,0,0.10)',
  chrome: 'rgba(255,255,255,0.72)',
  chromeHighlight: 'rgba(255,255,255,0.06)',
  edge: '#000000',

  t1: '#000000',
  t2: '#333333',
  t3: '#666666',
  t4: '#999999',
  t5: '#B3B3B3',

  primary: '#000000',
  ink: '#FFFFFF',
  nav: '#000000', // H-002: t1 on white — no warm accent

  // The MEANING does not change — only the lightness adapts to the ground.
  success: '#1A8F1A',
  successTint: withAlpha('#1A8F1A', 0.16),
  warm: '#7A5200',
  fail: '#D91F26',
  drop: '#001666',
  record: '#8A6100',

  tabBar: 'rgba(255,255,255,0.9)',

  /** Opaque board surface for the numeric keyboard panel (G-067): light equivalent of the dark veil. */
  keyboard: 'rgba(245,245,247,0.94)',
  sheet: '#F2F2F2',

  /** Anatomical silhouette: grey body, muscles, separation line, red scale. */
  body: '#E6E6EA',
  muscle: '#D0D0D6',
  muscleLine: '#8A8A92',
  heat1: '#F3BCBE',
  heat2: '#EA8B8F',
  heat3: '#E05358',
  heat4: '#D91F26',

  /** Modal scrim over content (dialogs). */
  scrim: withAlpha('#000000', 0.6),
  /** Strong scrim for full-screen media (photo viewer). */
  scrimStrong: withAlpha('#000000', 0.9),
} as const;

export type Palette = { [K in keyof typeof DARK]: string };

export const palette = (scheme: ColorScheme): Palette => (scheme === 'light' ? LIGHT : DARK);

// ── Typography ───────────────────────────────────────────────────────
// Two families: Cabinet Grotesk for display, Inter for everything else.
// Fonts are loaded in src/theme/fonts.ts (expo-font). Until the font files
// are added (ticket T-004), the system font is used as a fallback.
//
// Porting note: CSS letter-spacing is in `em`, React Native uses POINTS, so
// every value below is already multiplied by its font size.

export const fonts = {
  display: 'CabinetGrotesk-Medium',
  sans: 'Inter',
  sansMedium: 'Inter-Medium',
  sansSemiBold: 'Inter-SemiBold',
  sansBold: 'Inter-Bold',
  sansExtraBold: 'Inter-ExtraBold',
} as const;

export const type = {
  /** 48 / 1.0 / -0.02em — page titles */
  display: { fontFamily: fonts.display, fontSize: 48, lineHeight: 48, letterSpacing: -0.96 },
  /** 36 / 1.2 / -0.04em */
  hLg: { fontFamily: fonts.sansBold, fontSize: 36, lineHeight: 43, letterSpacing: -1.44 },
  /** 24 / 1.2 / -0.04em */
  h: { fontFamily: fonts.sansBold, fontSize: 24, lineHeight: 29, letterSpacing: -0.96 },
  /** 22 / 1.27 / -0.02em — screen titles ("Séance", "Routines") */
  title: { fontFamily: fonts.sansBold, fontSize: 22, lineHeight: 28, letterSpacing: -0.44 },
  /** 18 / 1.4 / -0.02em */
  hSm: { fontFamily: fonts.sansSemiBold, fontSize: 18, lineHeight: 25, letterSpacing: -0.36 },
  /** 17 / 1.4 — card titles, exercise names */
  headline: { fontFamily: fonts.sansSemiBold, fontSize: 17, lineHeight: 24, letterSpacing: -0.34 },
  /** 16 / 1.4 — body */
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 22, letterSpacing: -0.32 },
  /** 14 / 1.4 / -0.02em — dense body (lists, sheets) */
  bodySm: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, letterSpacing: -0.28 },
  /** 13 / 1.4 — metadata, captions */
  caption: { fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 18, letterSpacing: -0.13 },
  /** 11 / 1.2 / +0.02em, uppercase — column labels (SÉRIE, KG, REPS), section labels */
  micro: { fontFamily: fonts.sansBold, fontSize: 11, lineHeight: 14, letterSpacing: 0.66, textTransform: 'uppercase' as const },
  /** 10 caps / 700 / tracking 6 % — rest banner label (board) */
  microSm: { fontFamily: fonts.sansBold, fontSize: 10, lineHeight: 12, letterSpacing: 0.6, textTransform: 'uppercase' as const },
  /** 12 / 700 — rest banner actions (−15 s / +15 s / Passer, board) */
  labelSm: { fontFamily: fonts.sansBold, fontSize: 12, lineHeight: 16, letterSpacing: -0.24 },
  /** 18 / 1.2 — tabular numbers: mandatory in the logger */
  num: { fontFamily: fonts.sansSemiBold, fontSize: 18, lineHeight: 22, letterSpacing: -0.36, fontVariant: ['tabular-nums'] as const },
  /** 30 / 1.13 — summary figures, celebration */
  numLg: { fontFamily: fonts.sansExtraBold, fontSize: 30, lineHeight: 34, letterSpacing: -0.6, fontVariant: ['tabular-nums'] as const },
  /** 48 / 0.9 — the big value (chrono, load) */
  numXl: { fontFamily: fonts.sansExtraBold, fontSize: 48, lineHeight: 43, letterSpacing: -1.44, fontVariant: ['tabular-nums'] as const },
  /** 34 / 36 / -2% — screen titles, Cabinet Grotesk (board 3.1) */
  screenTitle: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, letterSpacing: -0.68 },
  /** 17 / 22 / -4% — primary CTA label */
  cta: { fontFamily: fonts.sansBold, fontSize: 17, lineHeight: 22, letterSpacing: -0.68 },
  /** 15 / 20 — small button label */
  button: { fontFamily: fonts.sansSemiBold, fontSize: 15, lineHeight: 20, letterSpacing: -0.3 },
  /** 22 / 26 — rest banner time, tabular */
  timer: { fontFamily: fonts.sansBold, fontSize: 22, lineHeight: 26, letterSpacing: -0.44, fontVariant: ['tabular-nums'] as const },
  /** 10 / 12 / 600 — tab bar labels, sentence case (never uppercase) */
  tabLabel: { fontFamily: fonts.sansSemiBold, fontSize: 10, lineHeight: 12, letterSpacing: 0 },
  /** 24 / 28 — emoji glyphs (tier cards). No family: emoji fall back to the system font. */
  emoji: { fontSize: 24, lineHeight: 28 },
} as const;

// ── Grid & shapes ────────────────────────────────────────────────────

/** Radii: board contract — CTA 8 · ghost 4 · card 12 · control 12 · row 10 (legacy keys kept) */
export const radius = { xs: 4, sm: 8, md: 12, lg: 16, sheet: 24, pill: 999, cta: 8, ghost: 4, card: 12, control: 12, row: 10, pillSm: 9, avatar: 48, progress: 2, check: 6 } as const;

/** 4-pt grid. Off-grid steps used across screens are named by size (s6/s10/s20);
 * titleGap is the board screen-title gap (14); s60/s96 are one-off layout
 * constants (celebration top offset, FAB clearance). */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40, xxs: 2, s6: 6, s10: 10, s20: 20, titleGap: 14, s60: 60, s96: 96 } as const;

/** Screen margins — board: 20; logger list: 16 */
export const screenMargin = 16;

/** Logger list margin (board 3.2) */
export const loggerMargin = 16;

/** Touch targets: 44 everywhere, 48 in the logger (spec 11.4) */
export const touch = { min: 44, logger: 48 } as const;

/** Hairline thickness — one physical pixel, not one point. Use StyleSheet.hairlineWidth in RN. */
export const hairline = 1;

// ── Gradients & glows — SURFACES ONLY ────────────────────────────────
// Never on a button, a field, a badge or a text.

export const GLOW = {
  pink: 'rgb(248, 196, 255)',
  mauve: 'rgb(240, 182, 224)',
  periwinkle: 'rgb(150, 196, 255)',
  spearmint: 'rgb(133, 218, 220)',
  /** Lava nappe blobs (H-006, from `design/PRSET-Planche.dc.html` keyframes prsetLavaA…D). Aliases of the four glow grounds. */
  lavaPink: '#F8C4FF',
  lavaRose: '#F0B6E0',
  lavaPeriwinkle: '#96C4FF',
  lavaTeal: '#85DADC',
} as const;

/**
 * Lava nappe geometry (H-006, H-018): 420-pt top region, one 44-pt GPU blur
 * over four full-opacity blobs, blob opacity per register. Numbers only — no
 * colour. Board: blobs are full-opacity circles blurred 48–58 px; the 44-pt
 * single-canvas blur is the performance-adjusted equivalent.
 */
export const GLOW_SURFACE = {
  /** Canvas height on phones (the board's 560-pt top region, above the fold). */
  height: 420,
  /** Single Skia blur over the four blobs (board: 48–58 px). */
  blur: 44,
  /** Blob opacity: full strength in dark so the nappe reads like the board. */
  opacityDark: 1,
  opacityLight: 0.6,
  /** The vertical fade mask holds the blobs fully opaque down to 60 % of the height. */
  maskOpaqueStop: 0.6,
} as const;

/** Alpha-mask ends for the Skia fade (opaque white keeps, transparent drops). */
export const GLOW_MASK = {
  solid: 'rgba(255,255,255,1)',
  clear: 'rgba(255,255,255,0)',
} as const;

/**
 * Translucent chrome card material (H-018, from
 * `design/PRSET-Planche.dc.html`: `background: rgba(10,10,12,.52);
 * backdrop-filter: blur(22px) saturate(1.5); border: 1px solid
 * rgba(255,255,255,.16)`). The fill and hairline live in the palette
 * (`chrome` + `line`, themed per register); only the blur number lives here.
 * `expo-blur` has no saturate step — intensity 22 is the whole effect.
 */
export const CHROME_CARD = {
  /** `BlurView` intensity under the chrome fill (board: 22 px). */
  blur: 22,
} as const;

export const GRADIENTS = {
  party: ['rgb(248, 196, 255)', 'rgb(240, 182, 224)'],
  periwinkle: ['rgba(150, 196, 255, 0.1)', 'rgb(255, 255, 255)'],
  spearmint: ['rgb(133, 218, 220)', 'rgb(192, 226, 226)'],
} as const;

// ── CONTENT colours — quarantined ───────────────────────────────────
// Only where the object is literally drawn. These are not interface colours
// and never enter a generic component.

/** Competition plates — plate calculator, rest-timer ring. */
export const PLATES = [
  { kg: 25, hex: '#E0402F', name: 'Rouge 25' },
  { kg: 20, hex: '#3D7DD8', name: 'Bleu 20' },
  { kg: 15, hex: '#F2B92C', name: 'Jaune 15' },
  { kg: 10, hex: '#3E9B4F', name: 'Vert 10' },
  { kg: 5, hex: '#EDEFF3', name: 'Blanc 5' },
  { kg: 2.5, hex: '#8F8F8F', name: 'Gris 2,5' },
  { kg: 1.25, hex: '#C9C9C9', name: 'Chrome 1,25' },
] as const;

export const BAR_STEEL = '#8F8F8F';

/** Plate edge shade in the barbell drawing (content colour, quarantined). */
export const BAR_SHADE = 'rgba(0,0,0,0.15)';

/** Collar grey for the barbell drawing (content colour, quarantined). */
export const BAR_COLLAR = '#333333';

/** Light end of the steel gradient in the barbell drawing. */
export const BAR_HIGHLIGHT = '#E9E9E9';

/**
 * Mix a hex colour with transparency (spec 11: "8 % of a status colour").
 * Returns an `rgba(...)` string, e.g. `withAlpha('#FFAE00', 0.08)`.
 */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((ch) => ch + ch).join('') : h.slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Alpha of the avatar veil layered over `s2` (ticket G-040). */
export const AVATAR_VEIL_ALPHA = 0.24;

/**
 * Build a veil colour from an `rgb(...)` string at the given alpha, so
 * domain code never carries an `rgba(` literal.
 */
export function veilFromRgb(rgb: string, alpha: number = AVATAR_VEIL_ALPHA): string {
  const m = /rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/.exec(rgb);
  if (!m) return withAlpha('#FFFFFF', alpha);
  return `rgba(${m[1]},${m[2]},${m[3]},${alpha})`;
}

/** Shadow colour for the raised centre tab disc (dark only). */
export const SHADOW = '#000000';

/**
 * Elevation tokens as `boxShadow` strings (RN 0.86 supports `boxShadow` —
 * never legacy shadow props or `elevation`, which re-render every frame when
 * animated). Board value for the centre tab disc: 0 8 24 rgba(0,0,0,.5).
 */
export const shadows = {
  tabDisc: '0 8px 24px rgba(0,0,0,0.5)',
} as const;

/** Official Google brand colours — only for the Google sign-in mark. */
export const BRAND = { googleBlue: '#4285F4', googleRed: '#EA4335', googleYellow: '#FBBC05', googleGreen: '#34A853' } as const;

/** Superset cycle — group identifiers brought to a common lightness so none
 *  jumps out more than the others. */
export const SUPERSET = ['#5E93E8', '#C264D6', '#2FA8AB', '#001666', '#E07A9B', '#6F6F6F'] as const;

// ── Motion — spring presets (spec 11.7) ─────────────────────────────
// Reanimated `withSpring` config expressed as damping ratio + response (s).
// Use `spring()` from src/theme/motion.ts, never `withTiming(300)` on
// anything the finger can touch.

export const SPRINGS = {
  /** default UI (menus, transitions) — no bounce */
  ui: { dampingRatio: 1.0, duration: 320 },
  /** sheets / drawers — slight bounce because gesture */
  sheet: { dampingRatio: 0.8, duration: 300 },
  /** reorder */
  reorder: { dampingRatio: 1.0, duration: 400 },
  /** PR slam — the only generous bounce */
  slam: { dampingRatio: 0.75, duration: 450 },
  /** chevrons, plate slide-in */
  snappy: { dampingRatio: 1.0, duration: 300 },
} as const;

/**
 * The session sheet moving between docked and full. Unlike the presets above
 * it is given physically, because it is fitted to a measured curve
 * (docs/MOTION.md §2): critically damped, natural frequency 21 rad/s — 36 %
 * of the distance left after 100 ms, 9 % after 200 ms, 2 % after 300 ms, no
 * overshoot. A duration-based preset cannot express that: the library turns a
 * duration into a much stiffer spring.
 */
export const SESSION_SHEET_SPRING = { mass: 1, stiffness: 441, damping: 42 } as const;

