# G-056 · Dev seed data screen (/dev/seed) for testing populated screens

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/ARCHITECTURE.md` §repositories, `src/db/repo/*`
- **Estimate:** S

## Goal

Give testers a one-tap realistic dataset so every screen can be checked with data, all through the repositories. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

new `src/app/dev/seed.tsx` (registered like `dev/kit` in `src/app/_layout.tsx`, `__DEV__` only, no Fragment in Stack), new `src/dev/seed.ts` (+ test on the pure generator), `src/db/repo/{workouts,routines,measurements,records,...}.ts`, `src/data/exercises` catalogue index.

## Implementation plan

1. `src/dev/seed.ts`: `buildSeedPlan(now)` (pure, tested) describing 14 workouts over 8 weeks (3 routines: Push / Pull / Legs in a folder "PPL", 4–6 exercises each, 3–4 sets with realistic progressive weights so several records exist, one workout with a note and a superset), 30 daily body-weight entries with a slow downward trend, 2 waist measurements, a weight goal, and a program-derived routine; `applySeed(db, plan)` inserts everything through the repositories only (never raw SQL) and recomputes records through the existing record functions.
2. `src/app/dev/seed.tsx`: `Screen title="Seed"` with two buttons: "Seed demo data" (runs `applySeed`, toast with counts) and "Wipe demo data" (soft-deletes what the seed created; tag seeded rows via a note/id prefix so the wipe is exact). Dev-only strings may be hardcoded English here (this screen is never shipped; add an eslint-disable comment only if the i18n rule fires).
3. Add a row in `src/app/dev/kit.tsx` linking to `/dev/seed`.

## Acceptance criteria

- [x] `ls src/app/dev/seed.tsx src/dev/seed.ts src/dev/seed.test.ts`; `grep -n "dev/seed" src/app/_layout.tsx` = 1 and no Fragment around Stack.Screen.
- [x] `grep -n "db.run\|sql\`" src/dev/seed.ts` → 0 (repos only).
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Seed tags every row with `[SEED]` (titles for workouts/routines/folders, notes for measurements); wipe soft-deletes exactly those rows and derived records recompute via the existing repo functions. Weight goal (76 kg) lives in settings: the screen sets it on seed and clears it on wipe only if unchanged.
- The program-derived routine is Full Body A from `debutant-full-body-3j`, copied through `setRoutineExercises` (not the whole program, to keep the wipe to one folder). Re-seeding wipes first so one tap always yields a clean dataset.
- No i18n keys added: dev-only strings are hardcoded English (no i18n lint rule fires). Skills read: expo-router (one conditional Stack.Screen per dev screen), react-native-best-practices (no memoisation added, thin route).
- // TODO(visual): a human should open /dev/seed, tap both buttons, and confirm toasts and populated screens (no device check possible here).
