# H-018 · Glow that reads like the board: stronger nappe and translucent chrome cards over it

- **Status:** doing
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

- [ ] `grep -n "material" src/components/ui/Card.tsx` ≥ 2; `grep -rn "material=\"chrome\"" src/app src/components | wc -l` ≥ 4.
- [ ] `grep -n "opacityDark: 1" src/theme/tokens.ts` = 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
