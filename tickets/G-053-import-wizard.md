# G-053 · CSV import wizard to spec (parsing state, back, skip, source rows, error body, mapping tap, chips, muscle autre, retry, Progress primitive, sizes, tokens)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/09-support-import-backup.md` lines 80-220
- **Estimate:** S

## Goal

Finish the import wizard screens. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/import/{index,mapping,progress}.tsx`, `src/components/import/{MappingCard,PreviewStats}.tsx`, new `src/components/ui/Progress.tsx` (h4, `c.s1` track, `c.primary` fill, `radius.xs`, a11y progressbar), `src/store/import.ts`, `src/components/ui/Screen.tsx` (`back`), i18n `import.*`.

## Implementation plan

1. `index.tsx`: render the PARSING state (`import.parsing` hSm + `Progress` + `import.rows`); `Screen back` on every import screen (also `mapping.tsx`); ghost md `import.startFresh` when `from` is set; source rows are `Card`s (radius 12) with a 32-pt monochrome glyph (Hevy / Strong / file-text icon); do not call `beginParsing('hevy')` before detection and never interpolate an empty source into `import.errorBody`; "Choisir un autre fichier" is `size="sm"`.
2. `mapping.tsx`: error `EmptyState` gets `body={t('import.errorBody', { source })}` and CTA `import.otherFile`; created custom exercises get `primaryMuscle: 'autre'`.
3. `MappingCard.tsx`: the suggestion line is a `Pressable` (accept on tap); chips exclude the chosen suggestion, max 2.
4. `progress.tsx`: Réessayer restarts `startImport` with the stored `parsed` + `decisions`; use the `Progress` primitive with `accessibilityValue`.
5. `PreviewStats.tsx`: `space.sm` / `space.xs` instead of `gap: 8` / `gap: 2`.

## Acceptance criteria

- [x] `ls src/components/ui/Progress.tsx`; `grep -n "import.parsing\|import.startFresh\|back" src/app/import/index.tsx` ≥ 3.
- [x] `grep -n "gap: 8\|gap: 2" src/components/import/PreviewStats.tsx` → 0; `grep -n "corps_entier" src/app/import/mapping.tsx` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- All 5 items done; `bun run check` green (typecheck, eslint 0 warnings, 553 tests pass). New pure `visibleChips` helper in `src/import/mapping.ts` has tests; store gained `rowCount` for the PARSING state.
- Flag: `MUSCLES` in `src/domain/enums.ts` (locked, out of scope) has no `'autre'`, so mapping.tsx casts it and I added `muscles.autre` FR/EN keys; dashboard `byMuscle`/`MUSCLE_GROUPS` bucketing and the silhouette have no entry for it — a follow-up should add `'autre'` to the enum properly instead of the cast.
- // TODO(visual): human eye needed on the new source Cards (32-pt glyphs), the PARSING progress flash (in-memory parse, rarely visible), and the tappable suggestion line — verified only by reading JSX against spec 09, never on device.
