# G-032 · Programs grid and program detail to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/04-routines.md` lines 225-260, `docs/DESIGN.md` board table
- **Estimate:** S

## Goal

Make the programs explorer and detail match the spec. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/routine/programs.tsx`, `src/app/routine/program/[id].tsx`, `src/components/routines/{ProgramCard,ProgramFilterSheet}.tsx`, `src/db/repo/routines.ts` (add `listFolders(db)`), `src/lib/kv.ts` (`kvGetJSON/kvSetJSON`), `src/components/ui/Screen.tsx` (`back`).

## Implementation plan

1. `programs.tsx`: `Screen back`; filters start empty (`level`/`goal` = null; settings feed only `suggestPrograms`); `ProgramFilterSheet` is multi-select (arrays for goals/equipment) with `common.clear` and closes only on explicit validate/close; remove the horizontal part of `padding` on `chips` and `paddingHorizontal` on `grid` (Screen owns 20).
2. `ProgramCard.tsx`: `minHeight: 140`, Card default padding (no `space.md` override).
3. `program/[id].tsx`: `Screen back`; unknown id → `EmptyState` `common.error` + `common.back`; "Voir" merges into `routines.expandedFolders` instead of replacing it; folders through `listFolders(db)` from the repo (no drizzle in the screen); content `paddingHorizontal: screenMargin, paddingVertical: space.md`, footer `paddingHorizontal: screenMargin`, no `padding: space.md` on `sessionCard`.

## Acceptance criteria

- [ ] `grep -n "drizzle-orm\|from(folders)" src/app/routine/program/\[id\].tsx` → 0; `grep -n "listFolders" src/db/repo/routines.ts` ≥ 1.
- [ ] `grep -n "minHeight: 140" src/components/routines/ProgramCard.tsx` = 1; `grep -n "back" src/app/routine/programs.tsx src/app/routine/program/\[id\].tsx` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Filters now start empty (settings feed only suggestPrograms); filter sheet is multi-select with toggle chips, Effacer per kind, Valider to close; chips/grid no longer carry horizontal padding (Screen owns 20).
- Program detail reads folders via new repo listFolders (no drizzle in screen), merges Voir into existing routines.expandedFolders, unknown id shows EmptyState error + back CTA.
- Added listFolders unit test; bun run check green (543 pass). Visual polish (grid density, sheet feel) left to human eye.
- [x] `grep -n "drizzle-orm\|from(folders)" src/app/routine/program/\[id\].tsx` → 0; `grep -n "listFolders" src/db/repo/routines.ts` ≥ 1.
- [x] `grep -n "minHeight: 140" src/components/routines/ProgramCard.tsx` = 1; `grep -n "back" src/app/routine/programs.tsx src/app/routine/program/\[id\].tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.
