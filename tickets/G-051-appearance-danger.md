# G-051 · Appearance fade, a11y rows, danger confirmation sheet, full wipe

- **Status:** doing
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

- [ ] `grep -n "Animated\|250" src/theme/ThemeProvider.tsx` ≥ 2; `grep -n "Sheet" src/app/settings/danger.tsx` ≥ 2.
- [ ] `grep -n "SecureStore\|deleteAsync\|signOut" src/db/maintenance.ts` ≥ 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
