# T-032 · Routine detail 2.3: targets, silhouette, estimated duration, Démarrer

- **Status:** done
- **Epic:** E2 Routines
- **Depends on:** T-031, T-043
- **Spec:** `specs/04-routines-programmes.md` §4.3 (durée estimée ≈ nb de séries × (45 s + repos moyen)), §4.1 (menu ⋯ identique à la carte), `specs/05-exercices.md` §5.2 a (silhouette: primaires pleins, secondaires hachurés)
- **Board:** routine cards on "3.1 Hub Séance"; silhouette block of "Résumé"
- **Screen spec:** `docs/screens/04-routines.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

A read-only page for a routine: title, note, a mini silhouette of the targeted muscles, the
estimated duration, the full list of exercises with their target sets, a primary **Démarrer la
séance** CTA and the same ⋯ menu as the card.

## Context you need

- Route `src/app/routine/[id].tsx`; data `getRoutine(db, id)` (tree) via `useLiveQuery` or a
  focus-refetch hook from `src/store/routines.ts` (T-030).
- Duration: `estimateRoutineDurationS(setCount, avgRestS)` in `src/domain/calc.ts`; `avgRestS` =
  mean of each block's `restSeconds ?? settings.restDefaultS`.
- Muscles: aggregate primary/secondary muscles of all exercises (`resolveExercise`);
  `Silhouette` component from T-043 (`src/components/charts/Silhouette.tsx`, props `{ primary:
  Muscle[]; secondary: Muscle[]; size }`). If T-043 is not done, render muscle `Chip`s instead and
  note it.
- Target formatting: write `formatTarget(set: RoutineSet, measureType, unit)` in
  `src/domain/targets.ts` (pure, tested): "8", "8–12", "8–12 × 80 kg", "1:00", "5 km · 25:00",
  "RPE 8" suffix when present; warm-up rows prefixed "W".
- Menu actions reuse the handlers of T-030 (extract them into `src/components/routines/useRoutineActions.ts`
  if they are inline in the tab).
- Primitives: `Screen`, `Card`, `Button` (lg primary), `IconButton`, `Sheet`, `Text`.

## Implementation plan

1. `src/domain/targets.ts` + `targets.test.ts`.
2. `src/app/routine/[id].tsx`: header (back, title `title`, ⋯), note (`body` `t2`), row of two
   `Card`s: silhouette (left) and « Durée estimée ≈ 48 min » + « 24 séries · 6 exercices » (right),
   then one `Card` per exercise: name `headline`, superset pill, rest caption « Repos 1:30 », note,
   rows "1 · 8–12 × 80 kg", "2 · …". Sticky bottom CTA « Démarrer la séance » → `startFromRoutine`
   (guard: if a workout is active, dialog « Une séance est déjà en cours » Reprendre / Annuler).
3. Tap an exercise name → exercise page `/exercise/{id}` (T-041) if the route exists.
4. i18n: `routines.detail.estimated` ("Durée estimée ≈ {{duration}}"), `routines.detail.counts`
   ("{{sets}} séries · {{exercises}} exercices"), `routines.detail.rest` ("Repos {{time}}"),
   `routines.detail.start`, `routines.detail.activeExists.*` — FR then EN.

## Acceptance criteria

- [x] Opening a routine from its card shows title, note, silhouette (or chips fallback), estimated duration matching the formula, and every exercise with its target rows formatted by `formatTarget`.
- [x] « Démarrer la séance » starts the pre-filled workout and opens the logger; with an active workout it asks first.
- [x] ⋯ menu offers the same actions as the card and they work (edit, duplicate, share if available, move, archive, delete → back to the tab).
- [x] `formatTarget` tested for the five measure types, fixed/range, with/without weight and RPE.
- [x] `bun run check` passes.

## Out of scope

- Editing (T-031), programs (T-033), sharing (T-034), placeholder semantics on start (T-035).

## Notes (filled by the implementer)

Implemented `targets.ts` `formatTarget` with tests, `routine/[id].tsx` with title/note, silhouette, estimated duration via `estimateRoutineDurationS`, exercise target rows, start with active guard, `bun run check` 165 pass.


