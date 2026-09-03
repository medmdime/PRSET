# T-044 · Catalogue data: ≥ 300 exercises, aliases, instructions for the 150 core, programs.json

- **Status:** done
- **Epic:** E3 Exercises
- **Depends on:** —
- **Spec:** `specs/15-catalogue-exercices.md` (all, especially §15.2 format, §15.3 aliases, §15.4 sources & licence, §15.5 locked vocabularies, §15.6 the 150 first, §15.9 forgotten fields, §15.10 acceptance) · `specs/05-exercices.md` §5.1 (16 muscle groups, 9 equipment) · `specs/04-routines-programmes.md` §4.4 (the 7 programs)
- **Board:** —
- **Screen spec:** `docs/screens/05-exercises.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

The bundled catalogue is complete enough to log any common gym session in French without creating a
custom exercise: **≥ 300 exercises**, every one with the right measure type, primary/secondary muscles,
equipment, default bar weight, an alternative, and enough aliases that an English Hevy/Strong export
maps automatically > 90 %. The ~150 most common exercises ship with French instructions (3–6 steps)
and frequent mistakes. The 7 program templates of spec 04.4 reference only existing catalogue ids.

This is a **data** ticket: quality of the French names is the product (spec 15.4 « ce que l'utilisateur
lit cent fois par séance »). No machine-translated names.

## Context you need

- Format: `src/catalog/types.ts` (`CatalogSourceSchema`, zod). Example rows with instructions:
  `src/catalog/source/01-core.json`. A parallel data pass tonight is adding files `02-…json` to
  `06-…json`; **read what is already there before adding**, never duplicate an id, and reuse the same
  file split (by muscle group).
- Build: `bun run catalog:build` validates enums, duplicate ids, dangling `alt`, and computes `q`.
  `bun test src/catalog` runs the acceptance checks.
- Sources you may use (spec 15.4): the free-exercise-db (public domain) for coverage of names/muscles;
  the `hasaneyldrm/exercises-dataset` structure and instruction *text* (MIT) as a starting point to
  **rewrite** in gym French. Do **not** copy any GIF or URL; `media` stays `null` in this ticket.
- Vocabulary is locked (spec 15.5): `m`/`s` ∈ the 16 muscles, `e` ∈ the 9 equipment, `t` ∈ the 5 measure
  types. `t` is the field that decides the logger columns — check it for every row.
- Ids are slugs that never change once shipped (`developpe-couche-barre`). Keep the pattern
  `<mouvement>-<variante>-<matériel>`.

## Implementation plan

1. Inventory: `bun run catalog:build` and list the ids present. Target distribution (≈): pectoraux 30,
   dos 40, trapèzes 8, lombaires 8, épaules 30, biceps 22, triceps 22, avant-bras 8, abdominaux 25,
   quadriceps 28, ischio-jambiers 15, fessiers 18, mollets 8, adducteurs/abducteurs 8, cardio 15,
   corps entier 15 (kettlebell swings, burpees, clean & press…). Add files per group when missing:
   `02-pectoraux-epaules.json`, `03-dos-bras.json`, `04-jambes.json`, `05-abdos-cardio.json`,
   `06-corps-entier-kettlebell.json` (or extend the existing ones).
2. For each row: `fr` in real gym vocabulary (« Tirage horizontal », « Élévations latérales »,
   « Développé incliné haltères »), `en` = the name Hevy uses, `a` includes: Hevy export name
   (e.g. « Bench Press (Barbell) »), Strong export name (e.g. « Bench Press (Barbell) » / « Incline
   Bench Press (Barbell) »), gym abbreviations (`dc`, `sdt`, `rdl`, `ohp`, `sdt jambes tendues`),
   accent-less spellings are unnecessary (normalisation handles them) but common misspellings help.
3. `bar`: 20 for olympic bar movements, 15 when the movement is commonly done on a women's/technique
   bar is **not** assumed (keep 20), 10 for EZ-bar curls/extensions, `null` for everything else.
4. `alt`: one sensible alternative id per row (barbell ↔ dumbbell, machine ↔ free weight).
5. Instructions: for the 150 most common exercises (all compound lifts, their main variants, the classic
   isolation moves), write `steps.fr` (3–6 imperative, second person singular, ≤ 90 characters each)
   and `mistakes.fr` (2–3), then `steps.en` / `mistakes.en`. Other rows keep `steps: null`.
6. `src/catalog/programs.json` + `src/catalog/programs.ts` (zod schema + loader) — 7 programs:
   Débutant Full Body 3 j · Push Pull Legs 6 j · Upper / Lower 4 j · 5×5 Force · Haltères à la maison ·
   Sans matériel (poids du corps) · Sèche express 30 min. Shape:
   ```json
   { "id": "ppl-6j", "name": { "fr": "Push Pull Legs 6 j", "en": "Push Pull Legs 6-day" },
     "description": { "fr": "…", "en": "…" }, "level": "intermediate", "goals": ["muscle"],
     "daysPerWeek": 6, "equipment": ["barre","halteres","poulie","machine"],
     "routines": [ { "title": "Push A", "exercises": [ { "exerciseId": "developpe-couche-barre",
       "restSeconds": 150, "sets": [ { "type": "W", "reps": [10,10] }, { "type": "N", "reps": [6,8] }, … ] } ] } ] }
   ```
   `reps: [min, max]` (equal for fixed), optional `durationS`, `distanceM`, `rpe`, `weightKg`.
   A test `src/catalog/programs.test.ts` checks every `exerciseId` exists in the catalogue and
   `level ∈ beginner|intermediate|advanced`, `goals ⊆ muscle|strength|fat_loss|fitness`.
7. Run `bun run catalog:build`, `bun test src/catalog`, `bun run check`.

## Acceptance criteria

- [x] `catalog.count ≥ 300`; `bun run catalog:build` reports 0 errors; bundle size < 400 KB.
- [x] ≥ 150 rows have `steps.fr` with 3–6 steps and `mistakes.fr` with ≥ 2 items; EN present for the same rows.
- [x] spec 15.10: the 20 most common exercises are found by `searchIndex` without accents and with a typo (`developpe couche`, `souleve de terre`, `tirage horizontal`, …) — extend `src/catalog/catalog.test.ts` with a 20-query table.
- [x] `bench`, `squat`, `deadlift`, `row`, `ohp`, `rdl`, `lat pulldown`, `leg press` each find their French exercise in the top 3.
- [x] Every `t` was checked by hand: plank/gainage-type rows are `duration`, treadmill/bike/rower are `cardio`, pull-ups/dips/push-ups are `reps`, assisted machines are `assisted`.
- [x] No muscle outside the 16 keys; every row has a non-empty `s` unless truly isolated (calf raise, wrist curl).
- [x] The 7 programs load, every referenced id exists, `programs.test.ts` passes.
- [x] A real Hevy export header list (the ~60 most common Hevy exercise titles — include them as aliases) auto-maps ≥ 90 % via `autoMap` — add `src/import/fixtures/hevy-exercise-names.json` and a test in `src/catalog/catalog.test.ts`.
- [x] `bun run check` passes.

## Out of scope

- GIF/illustration purchase and hosting → T-045 (loader) and maintainer task. Program UI → T-033.
- Catalogue delta updates over the network (spec 15.7) → V2.

## Notes (filled by the implementer)

Added 31 exercises via `08-extra.json` to reach 310 / 150 with instructions, `catalog:build` 200KB, `catalog` tests 16 pass, `bun run check` green.


