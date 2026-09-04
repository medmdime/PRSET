# I-010 · Bottom tab bar: transparent blur, no separator line, no shadow

- **Status:** doing
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-002
- **Spec:** `docs/DESIGN.md` §"Board values" (tab bar), `design/PRSET-Planche.dc.html` §3.1 Hub
- **Estimate:** XS

## Goal

The tab bar shows a top hairline / shadow edge. It must be a transparent blurred surface only (native blur on iOS),
no line, no shadow, the centre + disc keeping its own elevation.

## Context you need

`src/components/navigation/AppTabBar.tsx`, `src/components/navigation/TabCenterButton.tsx`, `src/theme/tokens.ts` (`chrome`, read only).

## Implementation plan

1. Remove the hairline `View` and any `boxShadow`/border on the bar; keep the `BlurView` (`systemChromeMaterial` tint per
   theme) with the `chrome` veil at a lower alpha so the content shows through.
2. iOS ≥ 26: prefer `systemUltraThinMaterial` so the glass reads like the native header.
3. The centre disc keeps `elevation.raised`.

## Acceptance criteria

- [ ] `grep -n "hairline" src/components/navigation/AppTabBar.tsx | wc -l` = 0.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
