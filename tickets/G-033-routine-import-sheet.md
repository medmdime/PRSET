# G-033 · Routine import as a sheet with the spec keys

- **Status:** doing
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

- [ ] `grep -n "routines.import\." src/app/routine/import.tsx src/i18n/fr.json` → 0.
- [ ] `grep -n "routine/import" src/app/_layout.tsx` shows `presentation`.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
