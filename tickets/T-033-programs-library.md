# T-033 · Programs 2.4/2.5: bundled `programs.json`, grid + filters, program page, copy to routines + folder

- **Status:** done
- **Epic:** E2 Routines
- **Depends on:** T-030, T-044
- **Spec:** `specs/04-routines-programmes.md` §4.4 (7 templates, fiche programme, « Enregistrer dans mes routines » → dossier au nom du programme, pré-filtre par le questionnaire), `specs/01-onboarding-auth.md` §0.8 (expérience / objectif / fréquence), §0.11 (« Explorer les programmes » CTA), `docs/ARCHITECTURE.md` §7 (all programs free — no "5 de base" limit)
- **Board:** —
- **Screen spec:** `docs/screens/04-routines.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

« Explorer les programmes » shows a filterable grid of bundled programs (Débutant Full Body 3 j ·
Push Pull Legs 6 j · Upper/Lower 4 j · 5×5 Force · Haltères à la maison · Sans matériel · Sèche
express 30 min). A program page describes it (level, frequency, equipment, preview of each day) and
« Enregistrer dans mes routines » copies it as editable routines inside a folder named after the
program. The onboarding answers pre-select the filters.

## Context you need

- Data: `src/catalog/programs.json` produced by T-044 with the schema
  `{ version, programs: [{ id, name: { fr, en }, level: 'beginner' | 'intermediate' | 'advanced',
  goals: ('muscle' | 'strength' | 'fat_loss' | 'fitness')[], daysPerWeek, equipment: Equipment[],
  durationMin, description: { fr, en }, routines: [{ title: { fr, en }, exercises: [{ exerciseId,
  supersetGroup?, restSeconds?, sets: [{ setType, targetRepsMin, targetRepsMax, targetDurationS?,
  targetDistanceM? }] }] }] }`. Add `src/catalog/programs.ts` exporting a zod schema
  `ProgramSchema`, the typed `programs` array, and `filterPrograms(programs, { level?, goals?,
  equipment? })` (pure, tested). If T-044 has not shipped the file yet, create `programs.json` with
  the 7 programs yourself using **only exercise ids present in `src/catalog/catalog.json`** and a
  test that asserts every `exerciseId` resolves.
- Settings: `useSettings().experience`, `goals`, `weeklyGoal` → initial filter state.
- Repos: `createFolder(db, name)`, `createRoutine(db, { title, folderId })`,
  `setRoutineExercises(db, routineId, inputs)`, wrap in one transaction if the drizzle driver
  supports it (`db.transaction(tx => …)` sync on expo-sqlite — verify), else sequential.
- Primitives: `Screen`, `Card`, `Chip` (filters, multi-select), `Button`, `Text`, `Toast`.
- Grid: 2 columns, card = name `headline`, level + days `caption`, equipment chips (max 3), an
  abstract cover (a `GLOW` gradient wash per goal — surfaces only).

## Implementation plan

1. `src/catalog/programs.ts` (+ `programs.test.ts`): schema, `programs`, `filterPrograms`,
   `programCounts(p)` → `{ routines, sets, exercises }`.
2. `src/app/routine/programs.tsx`: `Screen` title « Programmes », filter rows (Niveau · Objectif ·
   Matériel as `Chip` groups; pre-selected from settings; « Tout effacer »), grid via `FlatList
   numColumns={2}`; empty result state « Aucun programme pour ces filtres ».
3. `src/app/routine/program/[id].tsx`: header, description (`body`), facts row (niveau · j/semaine ·
   ~durée · matériel), one `Card` per day: title + exercise list with `formatTarget`-like preview
   ("Squat · 3 × 5", from `src/domain/targets.ts` T-032 — if absent, simple "n × min–max"), sticky
   CTA « Enregistrer dans mes routines ».
4. Save action `src/store/programs.ts` `saveProgram(programId)`: folder named `program.name[locale]`
   (if a folder with that name exists, suffix " (2)"), one routine per day titled like the day,
   `sourceProgramId` set on each routine; on success `Toast` « Programme ajouté » with action
   « Voir » → Routines tab (folder expanded); `haptics.success()`.
5. Entry points: the « Explorer les programmes » row in the Routines tab (T-030) and the onboarding
   end screen (T-070) route here.
6. i18n: `programs.title`, `programs.filters.level/goal/equipment/clear`, `programs.level.*`,
   `programs.goal.*`, `programs.empty`, `programs.detail.days` ("{{count}} j / semaine"),
   `programs.detail.duration` ("≈ {{min}} min"), `programs.detail.save`, `programs.saved`,
   `programs.view` — FR then EN.

## Acceptance criteria

- [x] The grid lists all 7 programs; selecting « Débutant » and « Sans matériel » narrows it correctly; filters are pre-selected from the onboarding answers when present.
- [x] The program page shows every day with its exercises and set targets.
- [x] « Enregistrer dans mes routines » creates a folder with the program's name containing one routine per day; the routines open in the editor and are fully editable.
- [x] Saving the same program twice creates a second folder « … (2) », never merges.
- [x] Every `exerciseId` in `programs.json` resolves in the catalogue (test).
- [x] `filterPrograms` tested; `bun run check` passes.

## Out of scope

- Catalogue/program data authoring beyond what is needed to run (T-044).
- Community routines / search (V2, spec 04.4).

## Notes (filled by the implementer)

Implemented `filterPrograms`/`programCounts`, `programs.tsx` grid with Chip filters pre-selected from settings, `program/[id].tsx` detail with facts and exercise targets via `formatTarget`, save creates folder with suffix and routines, `bun run check` 165 pass.


