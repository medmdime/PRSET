# H-022 · Onboarding done screen never shown; wipe leaves the in-progress workout alive

- **Status:** done
- **Epic:** E13 Polish before the device test (2026-09-04, afternoon)
- **Depends on:** G-063, H-008
- **Spec:** `specs/01` §0.11 (Done), `docs/screens/09-settings.md` (Zone de danger)
- **Estimate:** XS

## Goal

Two things the tester saw on the simulator: (1) after the backup step the tabs appeared directly —
`done.tsx` set `onboardingDone` on mount, which flips the root `Stack.Protected` guard and unmounts
the onboarding group before the done screen's first frame; (2) after « Effacer mes données » the
« Séance en cours » banner and the rest timer were still there until the next launch because only
SQLite, MMKV and the settings store were reset.

## Implementation plan

1. `src/app/onboarding/done.tsx`: mount records `onboardingStep: 'done'` only; the two doors set
   `onboardingDone: true` right before leaving (same pattern as the restore outcome in backup.tsx).
2. `src/db/maintenance.ts` `eraseLocalData`: after the settings reset, clear the active-workout store
   (`clear()`) and end the rest timer (`skip()`), through dynamic imports so the module stays out of
   the store graph.

## Acceptance criteria

- [x] `grep -n "onboardingDone: true" src/app/onboarding/done.tsx | wc -l` = 2 (the doors), and the mount effect sets only `onboardingStep`.
- [x] `grep -n "useActiveWorkout\|useTimer" src/db/maintenance.ts | wc -l` ≥ 2.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass.
- Follow-up (merged with H-015): the store resets moved from dynamic imports inside `eraseLocalData` to a tiny `src/lib/wipe-hooks.ts` registry (the stores register their reset at load). Dynamic imports of the stores from `maintenance.ts` deadlocked bun's module loader when `active-workout.test.ts` and `maintenance.test.ts` ran in the same process.
- // TODO(visual): run the wipe from Réglages › Zone de danger with a workout in progress and confirm the banner disappears immediately, then finish onboarding and confirm the disc screen shows before the tabs.
