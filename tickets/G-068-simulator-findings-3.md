# G-068 · Simulator findings, round 3 (save exit, summary records line and a11y, keyboard height, row overflow, captions, dead handler, notification crash guard)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-014, G-015, G-017, G-063, G-066, G-067
- **Spec:** `docs/screens/03-logger.md` §summary/§celebration, `docs/DESIGN.md` board table (Numeric keyboard, Set table)
- **Estimate:** S

## Goal

Defects the tester saw while finishing a workout end to end on the simulator (unit = lb). Every numbered item is independent; do them all. Only touch the files listed in Context (plus i18n when a key is missing).

## Context you need

`src/app/logger/summary.tsx`, `src/app/logger/celebration.tsx`, `src/components/logger/summary/{SummaryRecords,SummaryStats}.tsx` (names may differ), `src/components/logger/{NumericKeyboard,SetRow,UnvalidatedSetsDialog}.tsx`, `src/store/timer.ts` + `src/lib/notifications.ts` (rest notification scheduling), `src/components/routines/RoutineCard.tsx` + `src/lib/date-caption.ts`, i18n `records.kind.*`, `workout.summary.*`, `routines.lastUsed*`.

## Implementation plan

1. **Save exit is wrong.** Tapping Enregistrer on the summary lands on the Séance hub. Expected (spec §3.10): records → `/logger/celebration`; no records → the saved workout's detail `/workout/[id]` (logger stack dismissed with `router.dismissAll()` first, then `replace`). Verify both branches by reading the code path after G-063's `dismissAll` change and fix it; add a unit test on the pure "where to go" decision if one exists.
2. **Summary records line** shows "Reps @ {{weight}} 8 reps": the kind label for `reps_at_weight` must interpolate the formatted weight (same fix G-066 made for the detail) in `SummaryRecords` and in the celebration list.
3. **Summary accessibility.** Only the note field is exposed to the accessibility tree; the header (Retour, Résumé, Enregistrer), the title field, the date and duration rows and the stats card are not reachable (a container with `accessible` / `importantForAccessibility="no-hide-descendants"` or a Pressable wrapper swallows them). Every control must be a separate accessible element.
4. **Keyboard 4th row off-screen.** The `,` `0` `⌫` row of the numeric keyboard sits below the screen edge: the panel height = toolbar 44 + stepper 48 + 4 × 56 keys + 3 × 8 gaps + bottom inset, anchored to the safe-area bottom, never pushed down by the tab bar or a stale `height` prop; paste the numbers in Notes.
5. **Completed row overflow.** After validating a set a stray white circle appears at the right edge of the row (outside the ✓ cell): the ✓ / PR-flag cell stays inside the 48-pt column, nothing renders beyond the card padding.
6. **"il y a aujourd'hui"** on routine cards: the relative caption must read "aujourd'hui" / "hier" / "il y a 3 j" — fix the helper or the `routines.lastUsed` interpolation so "il y a" is never prefixed to "aujourd'hui"/"hier".
7. **Dead handler.** `UnvalidatedSetsDialog.tsx` has `onPress: () => {}` for "Les supprimer": wire it to the real action (drop unvalidated sets then continue to the summary) or delete the dead helper if the finish sheet owns the logic.
8. **Notification crash guard.** Once, validating a set threw "`new NativeEventEmitter()` requires a non-null argument" from React Native's `PushNotificationIOS` getter (stack: `get__PushNotificationIOS` ← `metroRequire`). Nothing in `src` imports it: find what enumerates the `react-native` exports (a spread / `Object.keys` / `import * as` in our code or a dependency), remove it, and wrap the rest-timer notification scheduling in a try/catch so a native-module failure can never take the logger down. Write the cause in Notes (or "not reproduced" with what was checked).
9. **Summary stats label** "RECORDS BATTUS" wraps to two lines: use a one-line label (`RECORDS`) or give the four labels equal two-line heights.

## Acceptance criteria

- [ ] `grep -n "dismissAll\|/workout/" src/app/logger/summary.tsx` shows the detail branch; `grep -n "weight:" src/components/logger/summary/SummaryRecords.tsx` ≥ 1.
- [ ] `grep -n "onPress: () => {}" src/components/logger/UnvalidatedSetsDialog.tsx` → 0.
- [ ] `grep -n "try {" src/store/timer.ts src/lib/notifications.ts` ≥ 1 around the scheduling call.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
