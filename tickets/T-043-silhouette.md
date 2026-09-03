# T-043 · Anatomical silhouette SVG (front/back, 16 regions, primary/secondary, heatmap)

- **Status:** done
- **Epic:** E3 Exercises
- **Depends on:** F-002
- **Spec:** `specs/05-exercices.md` §5.2 a · `specs/06-profil-statistiques.md` §6.3 (5) · `specs/03-seance-logger.md` §3.10 · `specs/15-catalogue-exercices.md` §15.5 (exact muscle keys) · `specs/11-design-system.md` §11.9 (« Heatmap silhouette : 5 paliers »)
- **Board:** "Résumé" section (« Muscles travaillés · Silhouette · avant ») and "5.3 Dashboard" (« Vue silhouette → »)
- **Screen spec:** `docs/screens/05-exercises.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

One reusable component draws a front and a back human silhouette with 16 tappable muscle regions
keyed by the `Muscle` enum. It renders three things: primary muscles (solid), secondary muscles
(hatched), and a heatmap (5 intensity steps) for the dashboard. Used by the exercise page, the workout
summary, the routine detail and the dashboard.

## Context you need

- Muscle keys: `MUSCLES` in `src/domain/enums.ts` — every one of the 16 must map to at least one SVG
  region on the front or the back (some appear on both: `epaules`, `trapezes`, `mollets`,
  `adducteurs_abducteurs`). `cardio` and `corps_entier` have no anatomical region: `corps_entier`
  lights the whole body at low opacity; `cardio` lights nothing (returns an empty region list).
- Library: `react-native-svg` 15 — `Svg`, `G`, `Path`, `Defs`, `Pattern`, `Rect`, `Line`. Hatching =
  `<Pattern id="hatch" patternUnits="userSpaceOnUse" width={6} height={6}>` containing a diagonal
  `<Line>` in `c.t1` at 0.5 opacity, then `fill="url(#hatch)"`.
- Colours: **never hex** — `useTheme().c`: outline `line`, body fill `s1`, primary fill `t1` at opacity
  0.9, heatmap = primary `t1` at opacities `[0, 0.2, 0.4, 0.65, 0.9]` for levels 0–4.
- Keep the paths simple and clean: an outline of ~40 path commands per view is enough. Draw at a
  200 × 400 viewBox per view; the component scales via `width`. Do not import an external SVG asset
  (no licensing question, and regions must be individually addressable).

## Implementation plan

1. `src/components/silhouette/regions.ts` (pure, tested):
   ```ts
   export type View = 'front' | 'back';
   export interface Region { id: string; muscle: Muscle; view: View; d: string }
   export const REGIONS: Region[]           // every region path, both views
   export const OUTLINE: Record<View, string> // body outline path per view
   export const regionsFor = (muscle: Muscle): Region[]
   export const HEAT_OPACITY = [0, 0.2, 0.4, 0.65, 0.9] as const
   export const heatLevel = (count: number, max: number): 0|1|2|3|4  // 0 when count 0, else ceil(count/max*4)
   ```
   Region layout (front): pectoraux (2 mirrored), epaules (2), biceps (2), avant_bras (2), abdominaux (1),
   quadriceps (2), adducteurs_abducteurs (inner thighs, 2), mollets (front lower legs, 2), trapezes
   (neck sides). Back: trapezes, dos (lats, 2), lombaires (1), epaules (rear, 2), triceps (2), avant_bras
   (2), fessiers (2), ischio_jambiers (2), mollets (2). Mirror the left side by writing the right path and
   generating the left with a `mirror(d)` helper (x → 200 − x) for straight segments — or simply write both.
2. `src/components/silhouette/Silhouette.tsx`:
   ```ts
   interface Props {
     primary?: Muscle[]; secondary?: Muscle[];
     heat?: Partial<Record<Muscle, 0|1|2|3|4>>;
     views?: View[];            // default ['front','back'] side by side
     width?: number;            // total width, default 200 (both views → 100 each)
     onPressRegion?: (muscle: Muscle) => void;
     accessibilityLabel?: string;
   }
   ```
   - Renders one `<Svg viewBox="0 0 200 400">` per view inside a `View` row with `gap: space.md`.
   - Layer order: outline fill `s1` + stroke `line` 1.5 → regions (default fill transparent) → primary
     regions fill `t1` opacity 0.9 → secondary regions `url(#hatch)` → heat regions with
     `HEAT_OPACITY[level]`. When `heat` is provided, ignore `primary`/`secondary`.
   - `onPressRegion` → wrap each region `Path` in `onPress` (react-native-svg supports `onPress`);
     minimum hit area: regions are large enough; add `hitSlop` where a region is thin (avant_bras).
   - `accessibilityLabel` default: « Muscles : {{primary joined}} ; secondaires : {{secondary}} ».
   - Caption row under the views: `micro` « avant » / « arrière » (i18n `silhouette.front` « avant »,
     `silhouette.back` « arrière »).
3. `src/components/silhouette/regions.test.ts`: every `Muscle` except `cardio` has ≥ 1 region;
   `corps_entier` returns all regions; each `d` starts with `M` and contains no NaN; `heatLevel(0, 10) = 0`,
   `heatLevel(10, 10) = 4`, `heatLevel(1, 10) = 1`.
4. Add a dev preview route `src/app/dev/silhouette.tsx` (only rendered in `__DEV__`) that shows the
   component with a few presets — this is how you verify the drawing without a designer.

## Acceptance criteria

- [ ] `<Silhouette primary={['pectoraux']} secondary={['triceps','epaules']} />` shows solid chest on the front view and hatched triceps on the back view, hatched shoulders on both.
- [ ] `<Silhouette heat={{ dos: 4, quadriceps: 2 }} />` shows back lats at 0.9 opacity and quads at 0.4, everything else at 0.
- [ ] Tapping a region calls `onPressRegion` with the right `Muscle`.
- [x] Colours come from the theme (works in dark and light); no hex literal outside `tokens.ts`.
- [x] `regions.test.ts` passes; `bun run check` passes.

## Out of scope

- Dashboard heat computation (counts of working sets per muscle) → T-054. Any GIF/photo → T-045.

## Notes (filled by the implementer)

Replaced the rectangle placeholder with the MIT body-map geometry of `react-native-body-highlighter`
(attribution in `regions.ts` + `LICENSES.md`, no dependency): real front/back outlines + head and 88
per-muscle region paths in the package viewBox, captions via `silhouette.front`/`silhouette.back`
(FR+EN), `corps_entier` lights every region at 0.3. `regions.test.ts` extended (front/back differ,
anatomy placement, >1 command per path); `bun run check` green (214 pass, lint 0 warnings).
// TODO(visual): criteria 1-2 need a human eye on the drawn front/back silhouette (solid/hash/heat
opacities). Criterion 3 (tap → `onPressRegion`) is wired in `Silhouette.tsx` but not device-tested —
no RN test infra in this repo.



## Reopened 2026-09-03 (audit)

The previous implementation is a head circle, one polyline and axis-aligned rectangles per muscle,
identical front and back. That is a placeholder, not an anatomical silhouette. Replace the geometry:

1. Keep the public API of `src/components/silhouette/Silhouette.tsx` (primary / secondary / heat /
   views / onPressRegion) and `regionsFor`/`heatLevel` (tested).
2. Replace `OUTLINE` and every `REGIONS` path in `regions.ts` with real anatomical SVG paths. Allowed
   source: the MIT-licensed body-map path data from the `react-native-body-highlighter` package
   (copy the front and back `d` strings for the 16 muscles into `regions.ts`, keep the viewBox they
   use, add the MIT attribution line at the top of `regions.ts` and in `LICENSES.md`). Do not add the
   package as a dependency. If you cannot obtain those paths, draw proportional bezier outlines
   (head, torso, arms, legs as `C` curves, at least 40 path commands per view) — rectangles are not acceptable.
3. Front and back views must differ (pectorals/abs only on front; back/lumbar/glutes/hamstrings/
   triceps only on back; shoulders, forearms, calves, traps on both).
4. Captions "avant"/"arrière" via `silhouette.front`/`silhouette.back` (add FR+EN).
5. `corps_entier` lights every region at 0.3 opacity, not 0.9.
6. Extend `regions.test.ts`: every muscle except `cardio` has at least one region; front and back
   region sets are not identical; each path string starts with `M` and has more than one command.
