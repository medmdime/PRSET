# T-011 · Hub Séance 3.1: start empty, in-progress card, routines with Démarrer, folders, repeat last

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-010, T-002
- **Spec:** `specs/03-seance-logger.md` §3.1, `specs/13-maquettes-logger.md` §13.1 (anatomy, cotes, behaviours, empty state), `specs/04-routines-programmes.md` §4.1 (card content: title, 3 exercises, last use)
- **Board:** "3.1 · Hub Séance" (Parcours 1, first phone) and "Clair · 3.1 Hub Séance"
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

The centre tab is the fastest way into a workout: one primary button "Démarrer une séance vide", a
ghost "Répéter la dernière séance", then "MES ROUTINES" as cards with a "Démarrer" button, folders
collapsible. If a workout is in progress, the primary button is replaced by the "Séance en cours"
card with a live chrono and Reprendre / Abandonner.

## Context you need

- Store (T-010): `useActiveWorkout` (`workout`, `startEmpty`, `startFromRoutine`, `repeatLast`, `abandon`), `useChrono`.
- Repos: `listRoutines(db)` (RoutineTree[], ordered), `listFolders` is part of `listRoutines`'s ordering —
  if T-003 did not expose folders separately, add `listFolders(db)` to `routines.ts` (allowed: extends the contract).
  `lastCompletedWorkout(db)` to enable/disable "Répéter".
- Reactive reads: `useLiveQuery` from `drizzle-orm/expo-sqlite` on `db.select().from(routines)…` and
  `folders`, or a `useRoutines()` hook in `src/store/routines-query.ts` that wraps `useLiveQuery` on the two
  tables and assembles the tree client-side (keeps T-030 reusing it).
- UI kit: `Screen`, `Card`, `Button`, `Text`, `EmptyState`, `IconButton`, `confirm()` (T-002). Exercise
  names via `resolveExercise(id, customExercises)` from `src/catalog`.
- Anatomy (spec 13.1): primary button full width − 32, h 56, radius 16, press scale 0.97; routine card
  Surface 1 radius 16 padding 16, gap 12: title `headline`, one line of exercise names `caption` ellipsised
  ("Développé couché · Dips lestés · …"), footer: relative last use `caption` `t3` left ("il y a 3 j") +
  secondary Button sm "Démarrer" right; folder row h 48 with chevron rotating (`spring('snappy')`) and content
  expanding from its displayed height (`Animated.View` with measured height, interruptible); in-progress card:
  border 1 pt `c.primary`, chrono `num` tabular live, buttons Reprendre (primary) / Abandonner (ghost destructive).
- Navigation: opening the logger = `router.push('/logger')` (route created by T-012; until then push to a
  placeholder `src/app/logger/index.tsx` you create with a single Text "Logger — T-012" so the flow is testable).
  Spec 13.1 says the logger opens as a push from the bottom: set `presentation: 'fullScreenModal'`, `animation: 'slide_from_bottom'` on the `logger` stack screen in `src/app/_layout.tsx`.
- Scope fence: no folder/routine editing, no drag & drop (T-030), no programmes.

## Implementation plan

1. `src/store/routines-query.ts` — `useRoutines(): { routines: RoutineTree[]; folders: Folder[]; loading }`
   built on `useLiveQuery` (two queries + `routine_exercises` for previews) — keep it cheap: preview names
   need only `routine_exercises.exerciseId` by position (first 3).
2. `src/lib/relative-time.ts` — `relativeDays(t, now, locale)` → "aujourd'hui", "hier", "il y a 3 j", "il y a 2 sem."
   (pure, tested in `relative-time.test.ts`).
3. `src/components/routines/RoutineCard.tsx` — `{ routine: RoutineTree; onStart(); onPress(); compact?: boolean }`
   as above. `onPress` (card body) → `router.push('/routine/[id]')` (route by T-032; until then no-op with a TODO).
4. `src/components/routines/FolderRow.tsx` — `{ folder; count; expanded; onToggle; children }` with the chevron
   spring and height animation.
5. `src/components/logger/InProgressCard.tsx` — reads `useActiveWorkout` + `useChrono`; Reprendre → push
   logger; Abandonner → `confirm({ title: 'Abandonner la séance ?', body: 'Rien ne sera enregistré.', destructive: true })`
   → `abandon()`.
6. `src/app/(tabs)/workout.tsx` — replace the stub: `Screen` title "Séance" (`workout.hubTitle`), then either
   `InProgressCard` or the primary Button (`workout.startEmpty` → `await startEmpty(); router.push('/logger')`),
   ghost Button `workout.repeatLast` (disabled when no completed workout; on press `repeatLast()` then push),
   `micro` label `workout.myRoutines`, folders (persist expanded set in MMKV `hub.folders.expanded`) then root routines.
   Empty state (no routine): `EmptyState` title "Crée ta première routine" (`workout.emptyRoutines`), cta →
   `router.navigate('/(tabs)/routines')`.
7. Starting from a routine card: `startFromRoutine(routine.id)`; if a workout is already active, `confirm()`
   "Une séance est déjà en cours" with buttons "Reprendre" / "Abandonner et démarrer" (`common` keys).
8. i18n keys: `workout.emptyRoutines`, `workout.abandonTitle`, `workout.abandonBody`, `workout.alreadyActiveTitle`,
   `workout.alreadyActiveResume`, `workout.alreadyActiveReplace`, `relative.today`, `relative.yesterday`,
   `relative.daysAgo` "il y a {{count}} j", `relative.weeksAgo`, FR + EN.

## Acceptance criteria

- [x] No active workout: primary "Démarrer une séance vide" (h 56) starts one and opens the logger route with the bottom-sheet-like push.
- [x] Active workout: the card replaces the button, chrono ticks every second, Reprendre opens the logger, Abandonner asks confirmation then removes the workout.
- [x] "Répéter la dernière séance" is disabled with no history; with history it starts a pre-filled workout.
- [x] Routine cards show title, first 3 exercise names, last use, and "Démarrer" starts from the routine (targets applied, per T-010).
- [x] Folders collapse/expand with the chevron spring; expanded state survives an app restart.
- [x] Empty state when there is no routine; no crash when custom exercises are archived (names still resolve).
- [x] Both registers render correctly (no hex literals). `relativeDays` tested.
- [x] `bun run check` passes.

## Out of scope

- Logger screen → T-012. Routines management (create/edit/reorder/folders CRUD) → T-030/T-031. Routine detail → T-032.
- "Aujourd'hui" planned routine section → V2 (spec 12).

## Notes (filled by the implementer)

Implemented hub with InProgressCard (chrono), RoutineCard (3 names, last use via relativeDays), FolderRow (chevron spring), Screen with expanded MMKV, startEmpty/repeatLast/startFromRoutine with confirm for active workout, empty state, logger placeholder with fullScreenModal push. Added relativeDays pure tests, routines-query hook, i18n keys, single-component files, sonner toast. `bun run check` green.
