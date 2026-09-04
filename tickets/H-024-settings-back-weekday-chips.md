# H-024 · Settings root has no way back; weekday chips truncated in the weigh-in sheet

- **Status:** done
- **Epic:** E13 Polish before the device test (2026-09-04, afternoon)
- **Depends on:** H-013
- **Spec:** `docs/screens/09-settings.md`, `docs/screens/07-body.md`
- **Estimate:** XS

## Goal

After H-013 the Réglages root (its own nested stack, pushed from Profil) showed no back chevron: the
nested stack has no previous route, so the only way out was the edge swipe. The weigh-in reminder
sheet's seven weekday chips carried the 16-pt chip padding and truncated their labels.

## Implementation plan

1. `src/app/settings/_layout.tsx`: `headerLeft` chevron on `index` that pops the parent stack
   (falls back to the Profil tab), same pattern as `import/index.tsx`.
2. `Chip` gains `compact` (8-pt horizontal padding); the weigh-in sheet uses it and pins the row
   height to the chip height.

## Acceptance criteria

- [x] `grep -c "headerLeft" src/app/settings/_layout.tsx` = 1.
- [x] `grep -c "compact" src/components/ui/Chip.tsx` ≥ 2; `grep -c "compact" src/components/body/WeighInReminderSheet.tsx` = 1.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass.
- // TODO(visual): the sub-screens reached by deep link (e.g. `prset://settings/backup`) still have no back affordance — pre-existing TODO from H-013.
