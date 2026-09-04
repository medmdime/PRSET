# I-008 · Design-system sweep: no coloured left borders or tinted boxes outside the tokens

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** I-006
- **Spec:** `docs/DESIGN.md` (surfaces, status colours only on set semantics), `docs/CONVENTIONS.md`
- **Estimate:** XS

## Goal

The user saw coloured boxes with a coloured left border (the superset colour bar on the logger exercise card,
`ExerciseBlock.tsx` `borderLeftWidth: 4`). Anything like that leaves: supersets are shown with the design system
(a micro label chip "Superset A" in `c.t3` + hairline), colours stay reserved to set semantics (success / warm /
fail / drop) and the status tokens.

## Context you need

`grep -rn "borderLeftWidth\|borderLeftColor\|borderTopColor: c\.\(success\|warm\|fail\|drop\)" src`, `src/components/logger/ExerciseBlock.tsx`
(after I-006 merges), `src/components/ui/Card.tsx`, `src/theme/tokens.ts` (read only).

## Implementation plan

1. Replace the superset left bar by a `Chip size="sm"` / micro label in the block header ("Superset A"), same in the
   routine editor block if it has one.
2. Sweep `src` for any hard-coded tint (`rgba(`, hex) outside `tokens.ts` and for status colours used as decoration;
   list what you changed in Notes.

## Acceptance criteria

- [x] `grep -rn "borderLeftWidth" src --include=*.tsx | grep -v Tooltip | wc -l` = 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Superset colour bars removed in 4 places: `ExerciseBlock.tsx` (borderLeft 4 + tinted pill → `Chip size="sm"` "Superset A"), `RoutineBlock.tsx` (side bar → same Chip in header), `RoutineExerciseCard.tsx` and `logger/reorder.tsx` (side bars → Chip / micro `t3` label). No new i18n key: reused `workout.superset.label`.
- Sweep: no `rgba(`/hex literal outside `tokens.ts`, `derive.ts` (a11y palette overrides) and tests; all `c.success/warm/fail/drop` uses are set semantics (set types, completed tint, destructive, toggles) — nothing decorative left. `SUPERSET` token kept (tokens.ts is read-only).
- // TODO(visual): human eye check that the "Superset A" chips read well in the logger, routine editor, routine detail and reorder rows in dark + light.
