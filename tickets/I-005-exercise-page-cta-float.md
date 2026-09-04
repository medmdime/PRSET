# I-005 · Exercise page: the bottom CTA floats above the home indicator and never covers the + button

- **Status:** doing
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-011, H-013
- **Spec:** `docs/screens/05-exercises.md` §page, `docs/DESIGN.md` §"Board values"
- **Estimate:** XS

## Goal

On the phone the exercise page's bottom action sits on the very bottom edge and covers the centre + button /
home indicator area. It must float: `space.lg` above the bottom safe inset, full-width minus the screen margins,
`radius.pill`, `elevation.raised`, with the page content padded so the last section is never hidden under it.

## Context you need

`src/app/exercise/[id].tsx`, `src/components/exercises/page/ExercisePageContent.tsx`, `src/components/ui/Screen.tsx` (read only),
`src/hooks/use-bottom-inset.ts` or the `useBottomInset` helper used by Screen.

## Implementation plan

1. The CTA container: `position: 'absolute'`, `left/right: screenMargin`, `bottom: insets.bottom + space.lg`,
   background `c.primary`, text `c.ink`; a subtle top fade (`react-native-svg` LinearGradient from transparent to `c.bg`,
   48 pt) under it so scrolled content dissolves instead of clipping.
2. The scroll content gets `paddingBottom = insets.bottom + space.lg + 56 + space.lg`.
3. The GIF header keeps its shared-element feel (do not touch the H-011 transition).

## Acceptance criteria

- [ ] `grep -n "insets.bottom + space.lg\|bottomInset + space.lg" "src/app/exercise/[id].tsx" src/components/exercises/page/ExercisePageContent.tsx | wc -l` ≥ 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
