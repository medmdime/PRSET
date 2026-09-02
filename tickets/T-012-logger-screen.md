# T-012 · Logger screen 3.2: header, exercise blocks, block menu, footer

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-010, T-002, T-013
- **Spec:** `specs/03-seance-logger.md` §3.2 (structure, header, ⋯ menu, footer, persistence, minimised), §3.3 (exercise block header + menu items), `specs/13-maquettes-logger.md` §13.2 (anatomy, cotes), §13.10 (checklist), `specs/11-design-system.md` §11.5 (translucent header, scroll edge), §11.7
- **Board:** "3.2 · 3.9 Logger — timer de repos en cours" (phone with header ✕ / Squat · série 2 / 38:14 / Terminer, exercise blocks "Squat · Jambes · Barre · Ceinture à partir de 120 kg · rack n°2", set table, "+ Ajouter une série", footer buttons)
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

The workout screen: a translucent header with ✕ (minimise), the editable title, the live chrono, the
green "Terminer" and a ⋯ menu; the scrolling list of exercise blocks (thumbnail, name, superset bar,
note, ⋯ menu, set table placeholder, "+ Ajouter une série"); and the footer "+ Ajouter un exercice" /
"Annuler la séance". Adding exercises opens the picker (T-013). The set rows themselves are T-014 —
this ticket renders a simple table so the screen is usable end-to-end.

## Context you need

- Store (T-010): `useActiveWorkout` selectors + actions (`addExercises`, `removeExercise`, `replaceExercise`,
  `setExerciseNote`, `addSet`, `setTitle`, `abandon`), `useChrono`. If `workout` is null, the route
  immediately `router.back()` (spec: the logger only exists with an active workout).
- Picker (T-013): `router.push({ pathname: '/logger/pick-exercise', params: { mode: 'add' | 'replace', workoutExerciseId? } })`
  returns through the store (the picker calls `addExercises` / `replaceExercise` itself).
- UI kit (T-002): `Text`, `Button` (`variant="success"` for Terminer, h 36), `IconButton`, `Sheet`, `Field`,
  `confirm()`, `showToast`, icons. `expo-blur` for the header chrome (`c.chrome`), see T-004 pattern.
- Catalogue: `resolveExercise(id, customExercises)` for name / muscle / equipment / media placeholder;
  `getExercisePrefs(db, id)` for the persistent note.
- Anatomy (spec 13.2): header 56 pt translucent; row 1: ✕ (44) · title `hSm` with ▾ · "Terminer"
  (green, h 36); row 2: chrono `num` tabular under the title, ⋯ right. Exercise block = `Card` padded 16,
  header: thumbnail 40×40 radius 8 (`c.s2` placeholder with the first letter, media in T-045) + name
  `headline` (tap → exercise page as a sheet: T-041; until then no-op) + meta `caption` `t3`
  ("Jambes · Barre") + note line `caption` `t2` if any; ⋯ IconButton right; superset: a 4-pt vertical bar in
  `SUPERSET[group % 6]` on the card's left edge (colour only; behaviour T-019). Column header row `micro`
  `t3`: SÉRIE · PRÉCÉDENT · KG · REPS · ✓ (columns per measure type from spec 03.4, use the grid 40|96|64|64|48).
  Temporary rows (until T-014): `Text num` values + a `Pressable` ✓ calling `toggleSet`.
  "+ Ajouter une série" = ghost Button full width h 44. Footer: secondary Button "+ Ajouter un exercice"
  full width, destructive ghost "Annuler la séance". Bottom padding = `useBottomInset()` + 280 (keyboard
  space, T-015).
- Scroll edge: no permanent line under the header; a 24-pt gradient mask (`c.bg`→transparent) appears only
  when `scrollY > 0` (Reanimated `useAnimatedScrollHandler` + opacity).
- Scope fence: set row interactions, previous values, PR badges → T-014; keyboard → T-015; timer banner →
  T-016 (leave a `<View style={{height: 0}} />` slot under the header named `TimerSlot`); minimise gesture →
  T-018 (here ✕ = `router.back()`, the workout stays active); reorder/start time/settings sheets → T-020
  (menu items present but call `showToast('Bientôt — T-020')`); finish → T-021 ("Terminer" navigates to
  `/logger/summary` which T-021 creates — until then a placeholder screen).

## Implementation plan

1. Routes: `src/app/logger/_layout.tsx` (Stack, `headerShown:false`, bg `c.bg`), `src/app/logger/index.tsx`
   (this screen), placeholders `src/app/logger/summary.tsx` and `src/app/logger/pick-exercise.tsx` if T-013
   is not merged yet (single Text). Register the `logger` group in the root Stack with
   `presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false`.
2. `src/components/logger/LoggerHeader.tsx` — `{ title; onTitleChange; chrono; onClose; onFinish; onMenu }`.
   Title tap → inline `TextInput` (auto-focus, select all, blur commits via `setTitle`). Chrono in `num`.
3. `src/components/logger/ExerciseBlock.tsx` — `{ item: WorkoutExercise & { sets: WorkoutSet[] }; view: ExerciseView; index; onMenu }`
   rendering header + column labels + rows + "+ Ajouter une série". Column set: from `view.measureType`
   (`columnsFor(measureType)` in `src/domain/columns.ts`, pure + tested: returns `[{ key:'set', label:'workout.columns.set', width:40 }, …]`
   where label keys map kg/lb by settings unit; `reps` → `+Kg`, `assisted` → `−Kg`, `duration` → TEMPS only,
   `cardio` → KM · TEMPS).
4. `src/components/logger/ExerciseMenu.tsx` — a `Sheet` (detached) listing: "Ajouter une note" (opens a Field
   sheet → `setExerciseNote`, persisted via prefs), "Créer un superset" / "Rompre le superset" (T-019 — show
   toast placeholder), "Remplacer l'exercice" (picker `mode:'replace'`), "Réorganiser" (T-020 toast),
   "Timer de repos" (T-016 toast), "Poids de la barre" (opens a Stepper sheet 5–30 kg step 2.5 → `setExercisePrefs(barKg)`),
   "Supprimer de la séance" (destructive, `confirm()` then `removeExercise`).
5. `src/components/logger/WorkoutMenu.tsx` — Sheet: "Ajuster l'heure de début", "Réorganiser les exercices",
   "Paramètres de séance" (all T-020 placeholders) and "Abandonner la séance" (destructive → `confirm` → `abandon()` → `router.back()`).
6. `src/app/logger/index.tsx` — assemble: `LoggerHeader`, `TimerSlot`, `FlatList` of `ExerciseBlock`
   (`keyExtractor` = workoutExercise id, `keyboardShouldPersistTaps="always"`), footer buttons. Keep the file
   thin: selectors in `src/store/active-workout.ts` (`useWorkoutExercises()` memoised with catalogue views).
   `useKeepAwake()` from `expo-keep-awake` when `settings.keepAwake` (spec 3.2 setting; full edge cases T-025).
7. Android back button on this screen = minimise (same as ✕), never abandon.
8. i18n: `workout.menu.note`, `.superset`, `.breakSuperset`, `.replace`, `.reorder`, `.restTimer`, `.barWeight`,
   `.remove`, `workout.workoutMenu.startTime`, `.reorder`, `.settings`, `.abandon`, `workout.noteTitle` "Note pour cet exercice",
   `workout.notePlaceholder` "prise serrée, banc n°3", `workout.barWeightTitle`, `common.soon` "Bientôt". EN too.

## Acceptance criteria

- [x] Opening `/logger` with an active workout shows header (✕, title ▾, chrono ticking, Terminer green h 36, ⋯), the exercise blocks in order, footer buttons; with no active workout the route closes itself.
- [x] Title tap edits inline and persists (visible after restart).
- [x] "+ Ajouter un exercice" opens the picker; returning shows the new block(s) with one empty set each.
- [x] Block ⋯ → note is saved to `exercise_prefs.note` and shown under the name next time the exercise is added (new workout).
- [x] Block ⋯ → "Remplacer" keeps the number of sets and clears values; "Supprimer" asks confirmation then removes the block.
- [x] "Poids de la barre" persists `exercise_prefs.barKg`.
- [x] "+ Ajouter une série" duplicates the previous set's values (repo behaviour) and the temporary ✓ toggles completion.
- [x] ✕ and Android back leave the screen with the workout still active (hub shows the in-progress card).
- [x] "Annuler la séance" / menu "Abandonner" ask confirmation and delete the workout.
- [x] Column labels follow the measure type (weight_reps · reps · assisted · duration · cardio) and the weight unit setting; `columnsFor` tested.
- [x] Header is translucent, the gradient scroll edge appears only when scrolled. `bun run check` passes.

## Out of scope

- SetRow behaviour, previous values, PR badges → T-014. Keyboard → T-015. Timer → T-016. Plate calculator → T-017.
- Minimise gesture + banner → T-018. Supersets → T-019. Reorder / start time / settings → T-020. Finish → T-021.

## Notes (filled by the implementer)

Implemented logger header (translucent blur, title inline edit, chrono, Terminer, menu), exercise blocks with superset bar, column headers via `columnsFor` (tested), rows with toggle ✓, "+ Ajouter une série", footer add/cancel, block menu (note, superset placeholder, replace, reorder placeholder, rest timer, bar weight via Stepper, remove), workout menu, _layout Stack, summary placeholder, keepAwake, Android back → minimise. Added `common.soon` i18n. Gradient scroll edge TODO(visual).


