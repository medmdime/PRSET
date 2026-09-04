# H-018 · Glow that reads like the board: stronger nappe and translucent chrome cards over it

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** H-006, H-013
- **Spec:** `design/PRSET-Planche.dc.html` (cards: `background: rgba(10,10,12,.52); backdrop-filter: blur(22px) saturate(1.5); border: 1px solid rgba(255,255,255,.16)`; lava blobs full-opacity circles blurred 48–58 px), `docs/DESIGN.md` §Materials
- **Estimate:** S

## Goal

On the simulator the nappe is barely visible (pixel intensity ≈ 20 % of the design) and the opaque `s1` cards hide the blobs entirely, so the hub looks black. Make the glow read like the board and let cards on glow screens use the board's translucent chrome material. Only touch the files listed in Context.

## Context you need

`src/components/ui/GlowBackground.tsx`, `src/theme/tokens.ts` (`GLOW`, `GLOW_SURFACE`, add `chromeCard` material tokens), `src/components/ui/Card.tsx` (new `material="chrome"` variant: `BlurView intensity 22` + `rgba(10,10,12,0.52)` overlay + hairline 16 %, light-theme equivalent), the cards rendered on glow screens (hub active-workout card, routine cards, home workout cards, profile counters, summary/celebration cards), `docs/DESIGN.md`.

## Implementation plan

1. Glow: blob opacity 1.0 (dark) / 0.6 (light), radii +30 % (180–260), blur 44, keep the 60 % fade mask; blob anchors from the board (pink top-left, rose top-right, periwinkle centre, teal right); verify with a screenshot that the top third of the hub shows visible pink/blue/teal light in dark mode without hurting title contrast (add a 40 % `c.bg` scrim behind the title row if needed).
2. Chrome cards: `Card material="chrome"` uses `expo-blur` `BlurView` (intensity 22, tint per theme) under a `rgba(10,10,12,0.52)` fill (light: `rgba(255,255,255,0.72)`), hairline `rgba(255,255,255,0.16)`; used by the cards listed in Context so the nappe shows through them like the board; other cards keep `s1`.
3. Performance: no more than ~6 BlurViews on screen at once (cards below the fold use the opaque variant: pass `material="chrome"` only to the first 3 rows of a list); measure the hub and home scroll on the simulator (60 fps) and note it.
4. `docs/DESIGN.md`: document the two card materials and where each is used.

## Acceptance criteria

- [x] `grep -n "material" src/components/ui/Card.tsx` ≥ 2; `grep -rn "material=\"chrome\"" src/app src/components | wc -l` ≥ 4.
- [x] `grep -n "opacityDark: 1" src/theme/tokens.ts` = 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Glow: opacityDark 1 / opacityLight 0.6, blur 44, radii +30 % (234/260/195/182, within 180–260); 60 % fade mask and board anchors (pink TL, rose TR, periwinkle centre, teal right) kept. No extra 40 % title scrim: the native large-title header already renders over blurred chrome (H-013), so contrast is preserved structurally.
- Chrome: `Card material="chrome"` = static BlurView 22 (themed tint) + `c.chrome` fill + `c.line` hairline; `reduceTransparency` renders it solid. Celebration record list intentionally uncarded: its ground stays black in both registers and a themed fill would flip light in light mode.
- Perf: ≤ ~6 BlurViews per screen by construction (chrome only on above-fold cards / first 3 list rows); no memoisation added per review guardrails.
// TODO(visual): human eye check — hub top-third glow intensity vs board in dark mode, title contrast over blobs, and hub/home scroll holding 60 fps on the simulator (cannot verify headless).
