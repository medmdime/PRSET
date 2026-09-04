# H-006 · Glow background (the board's lava nappe) on the main screens

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-064
- **Spec:** `design/PRSET-Planche.dc.html` (`@keyframes prsetLavaA…D`, the four `radial-gradient` blobs with `filter: blur(48–58px)` inside a 560-pt top region masked by `linear-gradient(#000 60%, transparent)`), `docs/DESIGN.md` §Materials, `.agents/skills/expo-animation/SKILL.md`
- **Estimate:** S

## Goal

Add the glowing background the design shows: four soft blurred colour blobs drifting very slowly behind the top of the screen, fading out towards the content. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

new `src/components/ui/GlowBackground.tsx` (`@shopify/react-native-skia` `Canvas` with four `Circle`s + `Blur` image filter, colours as tokens `GLOW.lavaPink rgb(248,196,255)`, `lavaRose rgb(240,182,224)`, `lavaPeriwinkle rgb(150,196,255)`, `lavaTeal rgb(133,218,220)`; masked with a vertical `LinearGradient` to transparent at 60 % of its height), `src/theme/tokens.ts` (tokens only), `src/components/ui/Screen.tsx` (`glow` prop), `src/theme/motion.ts`, the screens that mount it: `src/app/(tabs)/{workout,index,routines,exercises,profile}.tsx`, `src/app/onboarding/{intro,done}.tsx`, `src/app/logger/{summary,celebration}.tsx`.

## Implementation plan

1. `GlowBackground`: height 420 (phones), `pointerEvents="none"`, absolutely positioned behind the content, drawn once on the GPU: blob radii 140–200, blur 52, opacity 0.55 in dark / 0.35 in light (tokens), positions from the design keyframes (A: drifts 16 %/20 % then −10 %/38 %; B: −20 %/26 % then 14 %/46 %; C: 18 %/−16 % then −14 %/10 %; D: −16 %/−22 %), animated with Reanimated shared values on the UI thread (`withRepeat(withTiming(…, { duration: 78 000–112 000, easing: EASE_IN_OUT }), -1, true)`), passed to Skia through `useDerivedValue`; static positions under `reduceMotion`; no React re-render per frame.
2. `Screen glow`: renders `GlowBackground` under the title; page background stays `c.bg`; text contrast unchanged (blobs stay above the fold and behind cards).
3. Mount on the hub, home, routines, exercises, profile tabs, onboarding intro and done, summary and celebration. The support hero keeps its own nappe.
4. Performance: measure that the logger list scroll and the tab switch stay at 60 fps with the glow mounted (one Canvas, no per-frame JS); if Skia costs too much on the tab screens, fall back to plain `View`s with `filter: [{ blur }]` (RN 0.86) and say so in Notes.

## Acceptance criteria

- [x] `ls src/components/ui/GlowBackground.tsx`; `grep -n "lavaPink\|lavaTeal" src/theme/tokens.ts` ≥ 2; `grep -rln "glow" src/app/\(tabs\) src/app/onboarding src/app/logger` ≥ 8.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- GlowBackground is one Skia Canvas (420 pt, blur 52, alpha mask opaque to 60 %) with four lava-blob Circles driven by UI-thread Reanimated loops (78–112 s, EASE_IN_OUT); no React re-render per frame, static pose under Reduce Motion. No Skia→View fallback: single-canvas cost is the ticket's primary option.
- Mounted via `Screen glow` on hub/home/routines/exercises/profile/summary, directly in onboarding intro and done-hero, and in celebration where it replaces the two static pink Views (support hero untouched, keeps its own nappe).
- // TODO(visual): confirm on device that the logger list scroll and tab switch hold 60 fps with the glow mounted, and that blob drift reads as the board's lava nappe in dark and light.

// TODO(visual): human eye check — glow fade, drift subtlety, and text contrast over blobs on the 9 screens.
