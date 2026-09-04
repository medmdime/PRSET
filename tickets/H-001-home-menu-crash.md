# H-001 · Home card ⋯ menu crashes (maximum update depth) — rebuild the anchored menu

- **Status:** doing
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-010, G-066
- **Spec:** `docs/screens/02-home.md` §card menu
- **Estimate:** S

## Goal

Tapping the ⋯ on a home workout card throws "Maximum update depth exceeded": `CardMenuAnchor` sets the trigger position and calls `onOpenChange(true)` inside an effect that re-runs on every render. Rebuild the menu with the primitive's own trigger and make sure every other ⋯ in the app opens. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

`src/app/(tabs)/index.tsx` (CardMenuAnchor / CardMenuContent / openMenu), `src/components/home/WorkoutCard.tsx`, `@rn-primitives/dropdown-menu` docs in `node_modules/@rn-primitives/dropdown-menu`, `src/components/routines/RoutineCard.tsx` + `RoutineMenuSheet.tsx`, `src/components/logger/ExerciseMenu.tsx`, `src/components/workout/detail/DetailHeader.tsx`.

## Implementation plan

1. Remove `CardMenuAnchor` and the measured-position hack. Each `WorkoutCard` renders its own `DropdownMenu.Root` with `DropdownMenu.Trigger asChild` wrapping the ⋯ `IconButton` (the card receives the menu items through a prop or a render callback so the card stays presentational), `DropdownMenu.Portal` + `Content` anchored to that trigger, items Partager / Modifier / Supprimer (destructive). No `useEffect` that toggles open state.
2. Verify the three other ⋯ menus by reading their code paths (routine card → `RoutineMenuSheet`, logger block → `ExerciseMenu`, workout detail → `DetailHeader`): each opens without state loops, closes on item press and on backdrop, and renders inside the theme (G-071 provider order).
3. Add a render test for `WorkoutCard` with the menu open if the test setup supports it; otherwise explain in Notes.

## Acceptance criteria

- [ ] `grep -n "CardMenuAnchor\|setTriggerPosition" src/app/\(tabs\)/index.tsx` → 0; `grep -n "DropdownMenu.Trigger" src/components/home/WorkoutCard.tsx src/app/\(tabs\)/index.tsx` ≥ 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
