# G-033 · Routine import as a sheet with the spec keys

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/04-routines.md` lines 262-290
- **Estimate:** S

## Goal

Present the routine import as the spec sheet and use the share keys. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/routine/import.tsx`, `src/components/ui/Sheet.tsx`, `src/app/_layout.tsx` (only the `routine/import` Stack.Screen options), i18n `routines.share.*`, `routines.toast.imported`, `common.add`.

## Implementation plan

1. Keys: `routines.share.importTitle`, `routines.share.invalidFile`, `common.add`, `routines.toast.imported`; delete the duplicate `routines.import.*` block from fr.json and en.json once nothing references it.
2. Presentation: the route is registered with `presentation: 'modal'` (or `formSheet` per the expo-router skill) and its body sits in the sheet styling (`radius.sheet`, `c.s2`, handle), so it materialises over the current screen; `Screen back` renders ✕ with `common.close`.

## Acceptance criteria

- [x] `grep -n "routines.import\." src/app/routine/import.tsx src/i18n/fr.json` → 0.
- [x] `grep -n "routine/import" src/app/_layout.tsx` shows `presentation`.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Keys remapped 1:1 to the spec dictionary (`share.importTitle/invalidFile`, `common.add`, `toast.imported`); the duplicate `routines.import.*` block is deleted from fr/en (repo-wide grep for `routines.import.` in src/ → 0).
- Chose `presentation: 'modal'` over `formSheet`: the body carries the sheet chrome itself (radius.sheet top, c.s2, 36×4 t4 handle, hairline), matching the board sheet row; ✕ (`common.close`, IconButton precedent from body/compare) lives in the route header because Screen.tsx is outside this ticket's scope (parallel-mode rule).
- No new pure logic (all presentational), so no new test file; `bun run check` green: tsc + eslint 0 warnings + 546 pass / 0 fail.
- // TODO(visual): a human should open a routine share link/file on device and confirm the sheet reads as a 60%-style sheet over the current screen (handle, title, ✕) rather than a full page.
