# G-040 · Profile edit form to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/06-profile-stats.md` lines 65-90
- **Estimate:** S

## Goal

Fix the profile edit form fields, save copy and keyboard handling. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/profile/edit.tsx`, `@react-native-community/datetimepicker` (check STACK), `date-fns`, i18n `profile.edit.toastSaved`, `common.save`.

## Implementation plan

1. Save button `common.save`; toast `profile.edit.toastSaved`.
2. Birth date: a pressable row showing `dd/MM/yyyy` (date-fns, app locale) that mounts the picker only after tap (iOS modal / Android dialog), not an always-visible inline picker with `toLocaleDateString`.
3. Link field: soft URL validation (regex) with a caption error that blocks save like `usernameBad`.
4. Wrap the form in `KeyboardAvoidingView` (`behavior="padding"` on iOS) as `exercise/edit.tsx` does.

## Acceptance criteria

- [x] `grep -n "toLocaleDateString\|profile.edit.save" src/app/profile/edit.tsx` → 0.
- [x] `grep -n "KeyboardAvoidingView\|profile.edit.toastSaved" src/app/profile/edit.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Save uses `common.save` + `profile.edit.toastSaved`; stale `profile.edit.save/saved` keys left in the dict (harmless, another ticket may clean them).
- Link validation lives in `isValidProfileLink` (`src/domain/profile.ts`, tested) since route files cannot be bun-tested; new `profile.edit.linkError` key added FR+EN. Date row is a pressable `dd/MM/yyyy` (date-fns + app locale) mounting the picker only on tap.
- // TODO(visual): human should check the birth-date picker rendering (iOS spinner + Done dismiss, Android dialog) and the KeyboardAvoidingView lift with the keyboard open — verified only by grep/typecheck here.
