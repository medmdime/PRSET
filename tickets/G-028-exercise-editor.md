# G-028 · Custom exercise editor to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/05-exercises.md` §Editor
- **Estimate:** S

## Goal

Make the custom exercise editor match the spec form. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/exercise/edit.tsx`, `src/components/exercises/EnumPicker.tsx`, `src/hooks/use-exercise-edit.ts`, `src/db/repo/exercises.ts` (add `getCustomExercise`, use it for `hasDuplicateName`), `src/components/ui/{Sheet,Field,Stepper,Button}.tsx`, i18n `exercises.form.*`, `common.takePhoto/pickPhoto/removePhoto/none/required/validate`.

## Implementation plan

1. Header: Annuler (ghost sm) and Enregistrer (`success` sm, `disabled` until name (2–60 chars) + measure type + primary muscle are set) in the `Screen` accessory row; wrapper is `Screen fixed` + `KeyboardAvoidingView`; content `paddingHorizontal: screenMargin` (no double padding).
2. Photo: one 96×96 tile (`radius.lg`, `c.s2`, camera icon) opening a `Sheet` with `common.takePhoto` / `common.pickPhoto` / `common.removePhoto`.
3. `EnumPicker.tsx`: trigger row h48, `radius.md`, hairline, `c.s2`, label left / value right (`t3`), `accessibilityRole="button"` + `accessibilityValue`; sheet rows h48 with radio (single) or check (multi); a search `Field` when > 10 options; a primary `common.validate` footer for multi; empty multi value shows `common.none`; optional `helper` per option (used for `exercises.form.measureTypeHelp.*`).
4. Bar weight: labelled row `exercises.form.barWeight`, Stepper 0–60 step 2.5.
5. Validation: name 2–60 chars; required fields carry `accessibilityHint={t('common.required')}`.
6. Data access through the repo only: `getCustomExercise(db, id)`; no `drizzle-orm` import in the screen or the hook.

## Acceptance criteria

- [x] `grep -n "drizzle-orm" src/app/exercise/edit.tsx src/hooks/use-exercise-edit.ts` → 0.
- [x] `grep -n "exercises.form.barWeight\|common.takePhoto\|screenMargin" src/app/exercise/edit.tsx` ≥ 3; `grep -n "helper\|common.validate" src/components/exercises/EnumPicker.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Added `getCustomExercise(db, id)` in the repo; screen loads via it and `hasDuplicateName(db, …)` now reads customs through `listCustomExercises` (repo only, no `drizzle-orm` in screen/hook). Equipment default is now `autre` per spec; archive uses the destructive variant.
- Name rule lives in `src/domain/exercise-name.ts` (`isValidExerciseName`, tested); `EnumPicker` gained trigger a11y, radio/check rows, search > 10 options, `common.validate` footer, `common.none` empty state and `helper` lines.
- `bun run check` green (543 pass, 0 fail, eslint 0 problems).
- // TODO(visual): header Annuler/Enregistrer accessory row, 96px photo tile and EnumPicker sheet rows need a human eye on device.
