# H-003 · Seed data with real names and an invisible marker

- **Status:** doing
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-056, G-066
- **Spec:** `tickets/G-056-dev-seed.md`
- **Estimate:** XS

## Goal

The demo data shows "[SEED]" in every title. Titles must look real; the wipe must still be exact. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

`src/dev/seed.ts` (+ test), `src/app/dev/seed.tsx`, `src/lib/mmkv.ts` (`kvGetJSON`/`kvSetJSON`).

## Implementation plan

1. Names: folder "PPL", routines "Push", "Pull", "Legs", "Full Body A"; workouts titled by their routine; notes without any tag.
2. Marker: `applySeed` records every created id (workouts, routines, folder, measurements) in MMKV under `dev.seed.ids`; `wipeSeed` deletes exactly those ids (soft delete through the repos) and clears the key; the seed screen shows how many seeded rows exist. Update the tests.
3. Seed screen copy: "Jeu de démo" wording without the word seed in user-visible text (dev-only screen, English allowed but no "[SEED]").

## Acceptance criteria

- [ ] `grep -rn "\[SEED\]" src` → 0; `grep -n "dev.seed.ids" src/dev/seed.ts` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
