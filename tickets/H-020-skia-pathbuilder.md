# H-020 · Skia: migrate the deprecated `SkPath.moveTo/lineTo` chains to `Skia.PathBuilder`

- **Status:** done
- **Epic:** E13 Polish before the device test (2026-09-04, afternoon)
- **Depends on:** —
- **Spec:** `docs/STACK.md` (Skia 2.6), migration guide https://shopify.github.io/react-native-skia/docs/shapes/path-migration
- **Estimate:** XS

## Goal

Every screen that draws a Skia path (charts, timer ring) logs `[react-native-skia] SkPath.moveTo() is
deprecated … Use Skia.PathBuilder.Make().moveTo()` and the LogBox banner covers the tab bar on the
Profil tab in dev builds. Move the four path constructions to the builder API; nothing visual changes.

## Context you need

`grep -rn "Skia.Path.Make()" src` → `src/components/charts/LineChart.tsx` (2), `src/components/charts/BarChart.tsx` (1),
`src/components/logger/TimerRing.tsx` (1). The API is in
`node_modules/@shopify/react-native-skia/lib/module/skia/types/Path/PathBuilder.d.ts`: `Skia.PathBuilder.Make()` has the same
`moveTo / lineTo / cubicTo / addArc / addRect / close` methods (chainable) and `build()` returns the immutable `SkPath` the
`<Path path={…}>` element expects. Keep every `useMemo` / `useDerivedValue` exactly as it is; only the construction changes.

## Implementation plan

1. In each of the four call sites replace `const p = Skia.Path.Make(); p.moveTo(…); p.lineTo(…); … ; return p;` with
   `const b = Skia.PathBuilder.Make(); b.moveTo(…); … ; return b.build();` (rename the local so the diff stays readable).
2. If a site mutates the path after construction (e.g. `path.addArc` inside a worklet), keep the builder alive in the same scope
   and call `build()` once at the end; never call the deprecated methods on the built `SkPath`.
3. `bun run check`; the chart tests (`src/components/charts/*.test.ts`, if any) must still pass.

## Acceptance criteria

- [x] `grep -rn "Skia.Path.Make()" src` → 0; `grep -rn "PathBuilder.Make()" src | wc -l` ≥ 4.
- [x] `grep -rn "\.build()" src/components/charts src/components/logger/TimerRing.tsx | wc -l` ≥ 4.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

Migrated the 4 call sites (LineChart GoalLine + ChartCursor guide, BarChart GoalLine, TimerRing PlateArc) to `Skia.PathBuilder.Make()` with a single `build()` at the end; `useMemo`/`useDerivedValue` structure untouched and the built `SkPath` still feeds `<Path path={…}>` unchanged, so nothing visual changes. Verified: deprecated grep → 0, `PathBuilder.Make()` → 4, `.build()` → 4, `bun run check` green (639 pass, 0 fail). No visual change to review beyond the absence of the LogBox banner.
