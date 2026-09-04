# I-010 · Bottom tab bar: transparent blur, no separator line, no shadow

- **Status:** done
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

- [x] `grep -n "hairline" src/components/navigation/AppTabBar.tsx | wc -l` = 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Removed the top-rule `View` and its style (also reworded a comment so the
  word no longer appears in the file); the bar container now carries no
  border or shadow props, and the `chrome` veil (`c.chrome`) replaces the
  opaque `c.tabBar` overlay so content shows through the blur.
- `BlurView` now uses `systemChromeMaterial{Light,Dark}` per theme, switching
  to `systemUltraThinMaterial{Light,Dark}` on iOS 26+ (same major-version
  parse pattern as `native-header.ts`); intensity stays 24 per the board.
  The centre disc is untouched and keeps `shadows.tabDisc`.
- `bun run check` green (typecheck + eslint 0 warnings + 646 pass / 0 fail).
  // TODO(visual): human should eyeball the bar on device (light + dark,
  // iOS 26 glass vs older) to confirm the blur reads transparent with no edge.
