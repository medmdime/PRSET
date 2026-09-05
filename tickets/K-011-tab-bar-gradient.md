# K-011 · Tab bar: no material, a soft gradient fading upward

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** I-010
- **Estimate:** XS

## Goal

On the phone the tab bar still reads as an opaque band. Replace the blur + chrome veil by a vertical gradient
(`react-native-svg`): transparent at the top edge to `c.bg` at 78 % opacity at the bottom, icons/labels on top, the
centre disc unchanged. Reduce Transparency keeps a solid `c.bg`.

## Context you need

`src/components/navigation/AppTabBar.tsx`, `src/theme/tokens.ts` (read only), `react-native-svg` usage elsewhere as reference.

## Acceptance criteria

- [x] `grep -n "BlurView" src/components/navigation/AppTabBar.tsx | wc -l` = 0 and `grep -c "LinearGradient" src/components/navigation/AppTabBar.tsx` ≥ 1.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Replaced BlurView + chrome veil with a react-native-svg vertical gradient (transparent → c.bg at 0.78), following the ExerciseCtaDock/LoggerScrollEdge pattern; container is transparent unless Reduce Transparency (solid c.bg).
- Centre disc untouched; no token changes (tokens.ts read-only per ticket); no new deps.
- Gradient softness needs a human eye on device (fade height vs bar height).
