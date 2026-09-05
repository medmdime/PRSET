# J-008 · App-wide background: the navigation theme painted white over it

- **Status:** done
- **Epic:** E15 Device feedback round 2 (2026-09-05)
- **Depends on:** J-001
- **Spec:** `docs/DESIGN.md` §Materials
- **Estimate:** XS

## Goal

After J-001 the tabs and pushed screens showed a white ground with white text: the vendored native stack and the
tab navigator paint React Navigation's theme `colors.background` (white by default) under every screen, above the
root `AppBackground`. Only the modals, which render their own copy, looked right.

## Implementation plan

1. Root layout: wrap the stack in expo-router's `ThemeProvider` with the scheme's base theme and `colors.background: 'transparent'`.
2. Remove the leftovers J-001 could not touch: `GlowBackground.tsx`, `glow-*.jpg`, `glow-*.svg`.

## Acceptance criteria

- [x] `grep -n "background: 'transparent'" src/app/_layout.tsx` = 1 and `grep -c "NavigationTheme" src/app/_layout.tsx` ≥ 3.
- [x] `ls src/components/ui/GlowBackground.tsx assets/backgrounds/glow-dark.jpg 2>/dev/null | wc -l` = 0.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass (white ground on Séance / Réglages, dark wash only in the exercise modal).
