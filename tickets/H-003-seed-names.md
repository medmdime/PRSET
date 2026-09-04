# H-003 · Seed data with real names and an invisible marker

- **Status:** done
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

- [x] `grep -rn "\[SEED\]" src` → 0; `grep -n "dev.seed.ids" src/dev/seed.ts` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Titles are real now (folder "PPL", routines "Push"/"Pull"/"Legs"/"Full Body A" with the program entry's own note, workouts titled by routine, all notes untagged or null); `applySeed` stores every created id under `dev.seed.ids` and `wipeSeed` soft-deletes exactly those ids, so a user row titled "Push" survives (covered by a new test). Screen copy is French "Jeu de démo" with a live "lignes de démo enregistrées" count.
- Left untouched (out of scope, parallel mode): `src/app/dev/kit.tsx` still labels its link "Seed demo data".
- // TODO(visual): a human should open /dev/seed once to confirm the French copy and the count line render.
