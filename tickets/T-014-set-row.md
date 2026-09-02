# T-014 · SetRow 13.3: columns by type, previous placeholders, ✓ at press-down, type popover, swipe delete + undo, live 🏆

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-012
- **Spec:** `specs/03-seance-logger.md` §3.4 (columns, PRÉCÉDENT autofill, placeholder = previous value, ✓ behaviour, swipe delete, live PR detection, RPE, set types table), §3.13 (rules), `specs/13-maquettes-logger.md` §13.3 (anatomy 40|96|64|64|48, h 48, states, swipe decided by velocity, toast 5 s), §13.10, `specs/11-design-system.md` §11.7 (1:1 manipulation, hysteresis 10 pt, velocity direction), §11.8 (haptics), §11.10 (a11y label "Série 2, 80 kilos, 8 répétitions, validée")
- **Board:** "3.2 · 3.9" set rows (validated row tinted green with white pill; "Sémantique de série": W orange · F red · D violet · 🏆 record = filled white pill)
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Validating a set takes one tap: the row already shows the previous performance as grey placeholders,
✓ lights up the instant the finger touches it (light haptic, green tint), the timer starts (T-016 hook
point). Tapping the previous value fills both fields. Tapping the set number changes its type (W/N/F/D).
Swiping left deletes with a 5-second undo. A 🏆 badge pops the moment a set beats a personal record.

## Context you need

- Store (T-010): `updateSet`, `toggleSet(setId, valuesIfEmpty)`, `deleteSet`, `restoreSet`, `targets` (routine
  placeholders). Repos (T-003): `previousPerformance(db, exerciseId, { excludeWorkoutId })`, `getBests(db, exerciseId, { excludeWorkoutId })`.
  Domain: `detectRecords(sets, measureType, bests)`, `recordSetIndices`, `formatSetShort`, `kgToUnit/unitToKg`,
  `roundToStep`. Motion: `spring`, `SWIPE_DELETE_THRESHOLD_PT`, `DRAG_HYSTERESIS_PT`. Haptics: `haptics.light/rigid/selection`.
- T-012 gives `ExerciseBlock` with temporary rows and `columnsFor(measureType)`; replace the rows with `SetRow`.
- Placeholder precedence for an empty field: routine target (`targets`) if present for that set index, else
  previous performance for the same set index (by position among non-deleted sets), else nothing. Validating an
  empty field with a placeholder **commits the placeholder value** (spec 03.4 "progression sans saisie");
  the UI shows placeholders in `c.t3` (`NumberDisplayField`), values in `t1`.
- Keyboard (T-015) is not there yet: tapping a field sets `focusedField` in `src/store/logger-ui.ts`
  (`{ setId, field: 'weight'|'reps'|'duration'|'distance'|'rpe' } | null`) and, until T-015, opens a minimal
  `Sheet` with a `Field keyboardType="decimal-pad"` bound to the value. T-015 replaces that sheet.
- Timer hook point: after a set is validated call `useTimer.getState().onSetCompleted(workoutExerciseId)` if the
  store exists (T-016); guard with optional chaining behind a `src/store/timer-bridge.ts` no-op default.
- Gesture Handler 2.32 `Gesture.Pan()` with `activeOffsetX([-DRAG_HYSTERESIS_PT, DRAG_HYSTERESIS_PT])` and
  `failOffsetY`; Reanimated 4 `useSharedValue` + `.get()/.set()`, `withSpring(..., spring('ui'))`,
  `runOnJS` for store calls.
- Scope fence: no keyboard (T-015), no timer visuals (T-016), no supersets (T-019), no PR persistence
  (T-021 does that via `finishWorkout`).

## Implementation plan

1. `src/store/logger-ui.ts` — `focusedField`, `setFocus`, `blur`, plus `pendingUndo: { setId, timeout } | null`.
2. `src/hooks/use-previous-performance.ts` — `usePreviousPerformance(exerciseId)` → `WorkoutSet[]` memoised per
   active workout id (query once per block mount, not per render).
3. `src/hooks/use-live-records.ts` — `useLiveRecords(workoutExerciseId, exerciseId, measureType)`:
   `bests = getBests(db, exerciseId, { excludeWorkoutId })` (once per mount), `hits = detectRecords(sets, measureType, bests)`
   recomputed when the sets change → returns `recordSetIndices(hits)` and the hit kinds per index (for the
   a11y label and the badge tooltip).
4. `src/components/logger/SetRow.tsx` — props:
   ```ts
   { set: WorkoutSet; index: number; displayIndex: number /* 1-based among N sets; W rows show 'W' */;
     measureType: MeasureType; previous: WorkoutSet | null; target: TargetSet | null; isRecord: boolean;
     showRpe: boolean; unit: 'kg'|'lb'; focused: FocusedField | null; onFocus(field); }
   ```
   Layout: height 48, grid 40|96|64|64|48 (`columnsFor` widths). Cells:
   - SÉRIE: 28-pt pill; text = 'W' | n | 'F' | 'D' with tint `warm/—/fail/drop` (letter always shown, spec 11.10);
     tap → `SetTypePopover` (T-002 `Popover` on `@rn-primitives/popover`, anchored to the pill, 4 options + descriptions from `workout.setTypes.*`;
     choosing W/F/D calls `updateSet({ setType })`; `haptics.selection()`).
   - PRÉCÉDENT: `caption` `t3` `formatSetShort(previous, measureType, unit)` or "—"; tap → `updateSet` with the
     previous values (weight/reps/duration/distance) + a 150 ms fade of the fields (spec 13.3).
   - Value cells (`NumberDisplayField`): value formatted in the user's unit (`formatNumber`), placeholder from
     target/previous; `onPress` → `onFocus(field)`.
   - RPE cell (when `showRpe`): 44 wide, value or "RPE" placeholder, opens a `Sheet` with a 6→10 step 0.5
     `SegmentedControl`-like row (T-015 moves it to the keyboard toolbar).
   - ✓: 32-pt circle in a 48-pt hit area; `onPressIn` (not onPress!) → `haptics.light()`, immediately
     `toggleSet(set.id, committedPlaceholders)` where `committedPlaceholders` = the placeholder values for
     empty fields; animate the circle fill and the row background to `success` at 8 % with `spring('ui')`;
     re-tap → uncomplete (reverse fade). Validated row: values become real values (`t1`), PRÉCÉDENT text `t2`.
   - 🏆: when `isRecord`, a filled white pill (`c.primary` bg, `ink` text "🏆") right of ✓ appearing with
     `spring('slam')` scale 0.6→1 (light pop). Not coloured (design rule).
   - Swipe left: `Pan` gesture translating the row 1:1 (clamped ≥ −160); beyond 96 pt reveal a `fail`
     background with a trash icon (engaged state + `haptics.rigid()` once); on release: decide with the
     **sign of velocityX** if |velocity| > 200, else with position (> 96 = delete); delete → animate out
     (height to 0) then `deleteSet(id)` + `showToast({ message: t('workout.setDeleted'), action: { label: t('common.undo'), onPress: () => restoreSet(id) } })`;
     cancel → spring back.
   - a11y: `accessibilityLabel` = "Série {{n}}, {{weight}} kilos, {{reps}} répétitions, validée/non validée"
     (i18n `workout.setA11y`), `accessibilityActions` delete.
5. `src/components/logger/SetTable.tsx` — header row + rows for one block; computes `displayIndex` (W rows
   don't consume numbers: sets are numbered among non-W sets), passes `previous[index]` and `targets[index]`.
   Replace the temporary rows in `ExerciseBlock` (T-012).
6. Dynamic type: at font scale > 1.15 the row height grows to 56 and PRÉCÉDENT wraps to two lines — never
   truncates (spec 11.3).
7. i18n: `workout.setA11y`, `workout.setTypeSheetTitle` "Type de série", `workout.setTypes.*Desc`
   (W "montée en charge — exclu du volume", F "menée à l'échec", D "réduction de charge enchaînée"), `workout.rpe` "RPE". EN.
8. Tests: `src/domain/set-numbering.ts` (`displayNumbers(sets)` → 'W' | number) + `placeholderFor(field, target, previous)` in
   `src/domain/placeholders.ts`, both tested.

## Acceptance criteria

- [x] Row is 48 pt, grid 40|96|64|64|48; columns follow the measure type (reps → +KG, assisted → −KG, duration → TEMPS, cardio → KM · TEMPS).
- [x] Empty fields show the previous performance (or the routine target) in `c.t3`; validating with empty fields commits those values to SQLite.
- [x] Tapping PRÉCÉDENT fills the fields (150 ms fade) without validating.
- [x] ✓ reacts on press-down: haptic light + green fill + row tint 8 % on the same frame; re-tap unvalidates.
- [x] Set number tap opens the type selector; W rows are excluded from numbering and are visually `warm`; F rows `fail`; D rows `drop` — the letter is always displayed.
- [x] Swipe: 1:1 follow, engaged state past 96 pt with rigid haptic once; a fast flick left deletes even from < 96 pt; a flick right cancels even from > 96 pt; toast with "Annuler" restores the set for 5 s.
- [x] 🏆 appears live when a set beats max weight / e1rm / reps-at-weight from history (test manually: history 80×8, log 82.5×8); warm-ups never get a badge; badge disappears if the value is lowered.
- [x] RPE column only when `settings.showRpe`; values 6–10 step 0.5.
- [x] a11y labels present; font scale 1.3 does not truncate.
- [x] Pure helpers tested; `bun run check` passes.

## Out of scope

- Custom keyboard, stepper, "Suivant → ✓" → T-015. Rest timer start visuals → T-016. Plate calculator → T-017.
- Superset colour bars / grouped behaviour → T-019. Records persistence → T-021.

## Notes (filled by the implementer)

Implemented `logger-ui` store, `usePreviousPerformance`/`useLiveRecords` hooks, `SetRow` with 48pt grid, placeholders from targets/previous in t3, ✓ press-down light haptic + success tint 8%, type popover via rn-primitives, swipe delete 1:1 with 96pt threshold and velocity direction, undo toast via sonner, live 🏆 via detectRecords, RPE conditional, a11y labels, `SetTable` with displayNumbers, `displayNumbers`/`placeholderFor` helpers tested. Compact, single-component files.


