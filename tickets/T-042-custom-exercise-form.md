# T-042 · Create/edit custom exercise 4.3 (closed dropdowns, photo, archive)

- **Status:** done
- **Epic:** E3 Exercises
- **Depends on:** T-040
- **Spec:** `specs/05-exercices.md` §5.3 · `specs/15-catalogue-exercices.md` §15.5 (locked vocabularies), §15.8
- **Board:** — (form screen; use the field anatomy of `design/ds-components-core.mjs` « Saisie »)
- **Screen spec:** `docs/screens/05-exercises.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

The user creates their own exercise in under 30 seconds: name, measure type, primary muscle, optional
secondary muscles, equipment, optional bar weight and photo. Every choice comes from a closed list
(never free text) so the silhouette, the filters and the logger columns keep working. Editing is
possible at any time; « Supprimer » archives the exercise (history stays intact). There is **no limit**
on the number of custom exercises (ARCHITECTURE §7).

## Context you need

- Repo (T-003, `docs/REPOSITORIES.md`): `createCustomExercise(db, input)`, `updateCustomExercise(db, id,
  patch)`, `archiveCustomExercise(db, id)`. Input shape = `NewExercise` from `src/db/schema.ts` minus the
  sync stamps.
- Enums: `MEASURE_TYPES`, `MUSCLES`, `EQUIPMENT` in `src/domain/enums.ts`; labels from the i18n keys
  added in T-040 (`muscles.*`, `equipment.*`) plus new `measureTypes.*` keys.
- Primitives (T-002): `Field`, `Sheet` (for pickers), `Toggle`, `ConfirmDialog`, `Toast`, `Button`.
- Photo: `expo-image-picker` `launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true,
  aspect: [1, 1], quality: 0.8 })` / `launchCameraAsync`; copy the picked file into
  `FileSystem.documentDirectory + 'exercises/' + id + '.jpg'` (expo-file-system) and store that URI.
- The route may be opened with `?name=` (prefill, from T-040 empty state) or `?id=` (edit).

## Implementation plan

1. i18n: `measureTypes.weight_reps` « Poids & reps », `measureTypes.reps` « Répétitions »,
   `measureTypes.assisted` « Assisté », `measureTypes.duration` « Durée », `measureTypes.cardio`
   « Cardio (distance & durée) »; `exercises.form.title` « Nouvel exercice » / `exercises.form.editTitle`
   « Modifier l'exercice », `exercises.form.name` « Nom », `exercises.form.nameEn` « Nom anglais (optionnel) »,
   `exercises.form.measureType` « Type de mesure », `exercises.form.primaryMuscle` « Muscle principal »,
   `exercises.form.secondaryMuscles` « Muscles secondaires », `exercises.form.equipment` « Matériel »,
   `exercises.form.barKg` « Poids de la barre (kg) », `exercises.form.photo` « Photo », `exercises.form.save`
   « Enregistrer », `exercises.form.archive` « Supprimer l'exercice », `exercises.form.archiveBody`
   « L'exercice disparaît de la bibliothèque. Tes séances passées le gardent. », `exercises.form.saved`
   « Exercice enregistré », `exercises.form.nameRequired` « Donne un nom à l'exercice. »,
   `exercises.form.private` « Exercice perso — visible uniquement par toi ».
2. `src/components/exercises/EnumPicker.tsx`: generic `Sheet` picker `EnumPicker<T extends string>({
   title, options: T[], labels: (v: T) => string, value: T | T[], multi?, onChange })` rendering radio /
   check rows (44 pt, hairline separators, ✓ on the selected). Reused by T-060 and T-110.
3. `src/app/exercise/edit.tsx`:
   - `useLocalSearchParams<{ id?: string; name?: string }>()`; load the row when editing.
   - Form state with `useState`; validation: name trimmed non-empty (error under the field, focus).
   - Fields in order: Nom (autofocus on create), Nom anglais, Type de mesure (EnumPicker single),
     Muscle principal (single), Muscles secondaires (multi, chips summary), Matériel (single),
     Poids de la barre (shown only when equipment ∈ {barre, smith}; `Stepper` 5 → 30 step 2.5, default
     from `settings.barKg`), Photo (thumbnail 64 + « Choisir » / « Prendre » / « Retirer »).
   - Save: `createCustomExercise` (id = `newId()`) or `updateCustomExercise`; `Toast` saved; `router.back()`.
     On create from the picker context (`?returnTo=picker`, used by T-013), return the new id via
     `router.setParams` / a store field `lastCreatedExerciseId` in `src/store/exercise-index.ts`.
   - Edit mode footer: destructive ghost `Button` « Supprimer l'exercice » → `ConfirmDialog` → `archiveCustomExercise` → back.
   - `Text variant="caption" tone="t3"` « Exercice perso — visible uniquement par toi » under the title.
4. Keyboard: wrap in `KeyboardAvoidingView` (iOS `padding`), `Screen` scroll with `keyboardShouldPersistTaps`.

## Acceptance criteria

- [x] Creating « Curl marteau » with type Poids & reps, Biceps, Haltères saves a row in `exercises` with `secondaryMuscles: []`, `barKg: null`, and the list (T-040) shows it with the « Perso » badge.
- [x] The bar-weight stepper appears only for Barre / Smith machine and defaults to `settings.barKg`.
- [x] Saving with an empty name shows the inline error and does not write.
- [x] Editing changes the name; the exercise's past workouts (if any) still display (id unchanged).
- [x] « Supprimer » asks for confirmation, sets `archivedAt`, removes the exercise from the list, and `resolveExercise(id)` still returns it for history.
- [x] Picked photos are copied into the app documents directory (not referenced from the temp cache).
- [x] No free-text input exists for measure type, muscles or equipment.
- [x] `bun run check` passes.

## Out of scope

- « Fusionner avec le catalogue » (spec 05.3 V2). Media CDN → T-045. Selection-mode return flow polish → T-013.

## Notes (filled by the implementer)

Implemented `EnumPicker`, `exercise/edit.tsx` with closed pickers, bar stepper, photo copy, archive, validation, `bun run check` 167 pass.


