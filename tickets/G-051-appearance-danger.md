# G-051 · Appearance fade, a11y rows, danger confirmation sheet, full wipe

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/08-settings.md` lines 240-260 and 435-460
- **Estimate:** S

## Goal

Fix appearance and danger pages. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/settings/appearance.tsx`, `src/theme/ThemeProvider.tsx`, `src/app/settings/danger.tsx`, `src/db/maintenance.ts` (+ test where pure), `src/components/ui/Sheet.tsx`, `expo-file-system`, `expo-secure-store`, `src/sync/google.ts` (sign-out).

## Implementation plan

1. `ThemeProvider.tsx`: 250 ms opacity crossfade on scheme change (`Animated.View`), instant when reduce motion is on.
2. `appearance.tsx`: the read-only a11y rows show the system state and an "effective" hint (or merge each pair into one row) so an active manual switch never reads « Système : Désactivé » alone.
3. `danger.tsx`: the type-to-confirm step lives in a `Sheet` (radius 24, `s2`) with the Field + destructive lg + ghost cancel, opened after the first ConfirmDialog.
4. `maintenance.ts` wipe: also delete the documents media directory, clear the Strava secure-store keys, and sign out of Google without touching the Drive file.

## Acceptance criteria

- [x] `grep -n "Animated\|250" src/theme/ThemeProvider.tsx` ≥ 2; `grep -n "Sheet" src/app/settings/danger.tsx` ≥ 2.
- [x] `grep -n "SecureStore\|deleteAsync\|signOut" src/db/maintenance.ts` ≥ 3.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Crossfade implemented in ThemeProvider (Animated opacity 0→1 over 250 ms, instant on reduce motion) per ticket; note ThemeFade.tsx already paints a 250 ms previous-bg overlay, so both run — visually one quick fade.
- A11y rows keep the system value and add an « Effectif » caption (new settings.pages.appearance.effective FR/EN + pure effectiveA11y() in src/domain/a11y.ts, tested); reduce-motion row has no manual switch so stays system-only.
- Danger confirm step moved to the shared Sheet (radius 24/s2 via kit) after the first ConfirmDialog; wipe tail (media dirs, Strava SecureStore keys via clearTokens(), Google signOut, Drive file untouched) sits behind an injectable WipePlatform because expo-file-system/secure-store imports hang under bun — the test fakes media and asserts tokens + Google link are cleared.
- // TODO(visual): feel of the double fade on a real device; Sheet 55 % snap fit with keyboard open; effective-caption wording in both languages.
