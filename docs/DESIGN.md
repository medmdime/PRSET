# PRSET — Design reference for implementers

The agreed design is the board **`design/PRSET-Planche.dc.html`** (open it in a browser). It was
built from the design system whose sources are in `design/ds-*.mjs` and whose card index is
`design/ds-manifest.json`. `src/theme/tokens.ts` is the exact port of that system.

## The register

- **Dark by default.** Canvas is pure black `bg`. Surfaces are **white veils** (`s1` 8 %, `s2` 12 %),
  detached by a **hairline** (`line` 16 %), never by a shadow. Light theme inverts the roles and
  gets a soft shadow back.
- **The action is white** (`primary` = white on black). There is no accent colour for buttons.
- **Warm Sand `nav`** is used for exactly one thing: the active tab.
- **Colour means status**: `success` (validated set / Terminer), `warm` (W warm-up), `fail` (F
  failure / destructive), `drop` (D drop set). Letters are always shown next to the colour.
- **A record has no colour**: it is the only *filled* pill on the row (white on veil) with 🏆.
  The celebration screen uses the gold disc (`GOLD`) and the pink "Party" glow.
- Glows/gradients (`GLOW`, `GRADIENTS`) are **surfaces only** (celebration, hero nappe, empty
  states), never a component.
- **Plate colours** (`PLATES`) are quarantined content colours: only where a plate is drawn — the
  plate calculator bar and the rest-timer ring "loaded with plates that unload one by one".

## Type

- Display: Cabinet Grotesk Medium (page titles, big numbers optional). Everything else: Inter.
- Scale: `type.display 48 · hLg 36 · h 24 · title 22 · hSm 18 · headline 17 · body 16 · bodySm 14 ·
  caption 13 · micro 11 caps`. Numbers: `num 18 · numLg 30 · numXl 48`, **tabular**.
- Tracking is negative on large sizes, slightly positive on micro caps. Already in the tokens.

## Grid, shapes, touch

- 4-pt grid (`space`), screen margins 16, cards radius 16, inputs 12, sheets 24 top, pills 999.
- Touch ≥ 44, **48 in the logger**. Row height of a SetRow = 48. Numeric keys 72 × 56.

## Card materials (H-018)

- `opaque` (default): the `s1`/`s2` veil + hairline. Everywhere except the glow nappe.
- `chrome` (`Card material="chrome"`): the board's translucent chrome — static
  `BlurView` intensity 22 (`CHROME_CARD.blur`) under the themed `chrome` fill
  (`rgba(10,10,12,.52)` dark / `rgba(255,255,255,.72)` light) + hairline, so the
  nappe shows through like the board. Only on glow screens, above the fold:
  hub active-workout card, first 3 routine cards (hub + routines tab, incl. the
  explorer card), first 3 home workout cards, profile counters, summary stats +
  records. Other cards keep `s1`. ≤ ~6 BlurViews per screen; lists pass chrome
  to the first 3 rows only. `reduceTransparency` renders chrome solid (no blur).
  The celebration record list stays uncarded (black ground in both registers).

## Materials & motion (spec 11.5, 11.7 — unchanged)

- Tab bar, logger app bar and the minimised-workout banner are translucent blurred chrome
  (`chrome` + `expo-blur`), content scrolls underneath. Scroll edge = gradient mask, no 1-px rule.
- Sheets "materialise" (blur + scale together). Modal tasks push the background back (scale 0.96).
- Springs only (`spring('ui' | 'sheet' | 'workoutBanner' | 'reorder' | 'slam' | 'snappy')`).
  Bounce only when the gesture carried momentum. Everything is interruptible and follows the finger
  1:1 with the grab offset respected. Release: project from velocity, the *direction* of velocity
  decides (`projectToAnchor`).
- Haptics on the same frame as the visual: validate set = light · timer end = medium · PR = success
  · destructive = rigid · keyboard tick = selection.

## Screens on the board (what exists visually, use as pixel reference)

| Board section | Screen | Spec |
|---|---|---|
| Parcours 1 "Première séance en moins de 60 s" | 3.1 Hub Séance → 3.2 Logger → 3.3 Sélecteur → 3.4 Résumé → célébration → "Mettre à jour Push A ?" | 03, 13 |
| 3.3 | Exercise picker, multi-select with order counter, "Ajouter (3)" / "Ajouter en superset" | 03.8 |
| 3.2 · 3.9 | Logger with rest timer banner + ring, Dynamic Island mock | 03.9, 13.5 |
| Onboarding 0.2 / 0.8 / 0.10 | Intro slide, weekly goal picker with chart preview, Hevy import mapping | 01 |
| 4.2 | Exercise page › Graphiques tab (1RM curve, volume bars, reps-by-tier table) | 05.2 |
| 5.3 | Dashboard (records, sessions/week vs goal, volume, muscle split donut, assiduity heatmap) | 06.3 |
| Registre clair | Same screens in light | 09 › Apparence |

Things on the board that changed: the 🔒 "Pro" period locks (6M/1A/Tout) are **gone** — all
periods are free. The profile header's Abonnés/Abonnements counters are **gone** (no social).

## Anatomy references (from the board)

- **SetRow** grid: `40 | 96 | 64 | 64 | 48` = SÉRIE · PRÉCÉDENT · KG · REPS · ✓, height 48.
- **Rest timer banner** h 64: ring 40 pt left, remaining time `num` tabular, −15 s · +15 s · Passer.
- **Numeric keyboard**: non-modal sheet h ≈ 280; toolbar 44 (🧮 · W/F/D · RPE · Suivant→✓);
  stepper row (− value +); keys 7 8 9 / 4 5 6 / 1 2 3 / , 0 ⌫.
- **Minimised workout banner** h 56 above the tab bar: ● title · chrono · ▲.
- **Summary**: stats row `numLg` (Durée · Volume · Records), records list, silhouette, description,
  photos (≤ 3), visibility segmented, "Enregistrer la séance".
- **Celebration**: black, pink nappe, gold disc slam ≤ 1.5 s, exercise + value + delta since date,
  Partager / Plus tard.

## Board values (2026-09-03) — the pixel contract

Read from `design/PRSET-Planche.dc.html` (inline styles of 3.1 Hub, 3.2 Logger, tab bar) and the
design-system cards (`design/ds-*.mjs`). **When a value here disagrees with `tokens.ts` or with an
older paragraph of this file, this table wins; fix the token.**

| Element | Value |
|---|---|
| Screen title | Cabinet Grotesk Medium 34 / 36, tracking −2 % (`type.screenTitle`), 8 pt under the status bar, 14 pt above content |
| Screen margins | 20 (`screenMargin`); logger list 16 (`loggerMargin`) |
| Primary CTA | h56, radius 8, 17 / 700, tracking −4 %; white on black (black on white in light) |
| Default button | h48, radius 8; secondary = veil 8 % + inset hairline; ghost/destructive = radius 4, hairline edge |
| Small button | h36, radius 12, 15 / 600 |
| Card | veil, hairline, radius 12, padding 16; title 18 / 600 |
| Section label | 11 caps, tracking 6 %, 700, `t3` |
| Tab bar | h50 + bottom inset, `tabBar` colour over blur 24, 1-px top rule; icons 24 stroke 1.9; labels 10 / 600 sentence case, `t3` / `nav` active |
| Centre tab | 56 white disc, plus 26 stroke 2.4, top edge 21 pt above the bar, shadow 0 8 24 rgba(0,0,0,.5); label "Séance" 10 / 600 under it |
| Logger app bar | one row on blurred `chrome`: ✕ 40 · title 17 / 600 over chrono 18 / 600 tabular `t3` · Terminer h36 radius 12 `success` · ⋯ 44; no bottom rule, 24-pt gradient scroll edge |
| Rest banner | card inside the list: margin 0 12 4, padding 10 12, radius 12, `s2` + hairline; ring 40; label 10 caps `t3`; time 22 / 700 tabular; −15 s / +15 s / Passer h32 radius 9 `s1` 12 / 700 |
| Set table | inside the exercise card: header 11 caps `t2`; row h48 radius 10; grid 40 · 96 · 64 · 64 · 48 gap 8; KG/REPS fields h40 radius 12 `s2` + hairline, Number 18; pill 28; ✓ 32 ring 1.5 pt; completed row tint `success` 8 % |
| Numeric keyboard | 358 wide (full width − 2×16), toolbar 44, stepper row 48, keys h56 radius 12 veil 7 %, gap 8 |
| Minimised banner | h56 above the tab bar: ● `success` 8 · title 17 / 600 · chrono tabular `t3` · chevron-up |
| Sheets | radius 24 top, `s2`, handle 36 × 4 `t4`, hairline |
| Toast | `Card level={2}`, radius 14, bottom inset + 88 |

Onboarding step titles stay `type.h` 24 (spec 01); the 34-pt screen title is for tab and detail screens.

- **No warm accent since 2026-09-04 (H-002):** the active tab uses `t1`; the celebration disc, PR badge and confetti are ink/paper. The only remaining warm hex is the 15 kg plate colour (IWF standard), which is a fact, not an accent.
- **Glow as images since 2026-09-04 evening (I-014):** the lava nappe is `assets/backgrounds/glow-{dark,light}.jpg` (generated by `scripts/backgrounds/generate.py` from the board's four blobs, fade to the ground baked in) shown by `GlowBackground` with a 45 s drift. No live Skia blur any more.
