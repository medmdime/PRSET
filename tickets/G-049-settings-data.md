# G-049 · Settings › Données page to spec (sections, last import, cache size, export toast, keys, import entry)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/08-settings.md` lines 365-395
- **Estimate:** S

## Goal

Fix the data page rows. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/settings/DataRows.tsx`, `src/app/settings/data.tsx`, `src/components/import/ImportEntryRow.tsx`, `src/db/repo/imports.ts` (add `getLastImport`), `expo-image` cache size / documents dir size helper in `src/lib/`, i18n `settings.pages.data.*`.

## Implementation plan

1. Two `Section`s: `exportSection` (3 export rows) and `storageSection` (cache row) instead of one "Données" section.
2. `ImportEntryRow.tsx`: a single row pushing `/import` (source screen I1) so the CSV-file path is reachable; caption `settings.pages.data.lastImport` (source, count, date) from `getLastImport(db)` under it.
3. Cache row shows the media cache size as its value ("42 Mo"); label `settings.pages.data.clearCache`, dialog `clearCacheConfirm`, toast `cacheCleared`.
4. Exports show `settings.pages.data.exporting` toast before running.

## Acceptance criteria

- [ ] `grep -n "exportSection\|storageSection\|settings.pages.data.exporting\|settings.pages.data.clearCache" src/components/settings/DataRows.tsx` ≥ 4.
- [ ] `grep -n "getLastImport" src/db/repo/imports.ts src/components/import/ImportEntryRow.tsx` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
