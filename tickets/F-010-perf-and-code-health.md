# F-010 · Performance and code health: queries, N+1 hooks, route size, tokens everywhere

- **Status:** doing
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-005, F-009
- **Spec:** `docs/CONVENTIONS.md`, `docs/audits/2026-09-03-mid-session-audit.md` §5–6
- **Estimate:** M

## Goal

No screen runs one query per row, no hook rebuilds on the wrong dependency, no route file exceeds
150 lines, and every radius/space/colour comes from tokens.

## Context you need

- F-005 already turned the repository loops into joins and typed `db`. This ticket is the UI side.
- Do NOT change behaviour. If a refactor changes what the user sees, stop and write it in Notes.

## Implementation plan

1. Hooks: `useRoutines` (`src/hooks/routines-query.ts`) loads routines and their exercises in two
   queries (routines, then `routine_exercises where routine_id in (…)`) instead of `getRoutine` per
   routine. `useExerciseIndex`/`useUsageStats` memo keys: the index rebuilds when custom exercises
   change; usage stats when `workouts` change (live query on `workouts`).
2. Lists: every `FlatList` has a stable `keyExtractor`, `getItemLayout` when rows are fixed-height,
   memoised row components (`React.memo`), and lives at screen level (never inside a `ScrollView`).
3. Route files: split everything over 150 lines (`wc -l src/app/**/*.tsx`): summary, exercise page,
   logger index, routines tab, workout detail, celebration. Extracted components go under
   `src/components/<area>/`.
4. Tokens: replace the ~49 `borderRadius` literals with `radius.*`; spacing literals that are
   multiples of 4 with `space.*`; `grep -rnE "borderRadius: [0-9]+" src --include=*.tsx | grep -v tokens` → 0.
5. Locale: every `i18n.language === 'en' ? 'en' : 'fr'` copy replaced by `useLocale()`/`getLocale()`
   from F-006.
6. Media: `ExerciseThumb` failed-key set is module-level (fine), but cap the disk cache directory at
   200 MB in `clearMediaCache`/`ensureCacheBudget` (pure size check, tested with a fake list).
7. Delete dead code flagged by the audit: `routines.ts:62-66` never-true query,
   `WorkoutCard.tsx` `null : null`, `exercises.tsx` triple `return list`, `SegmentedControl` dead props,
   `icons.tsx` unused `IconLock` if still unused.

## Acceptance criteria

- [ ] `find src/app -name "*.tsx" | xargs wc -l | awk '$1>150 && $2 != "total"'` → empty.
- [ ] `grep -rnE "borderRadius: [0-9]+" src --include=*.tsx | grep -v src/theme` → 0 matches.
- [ ] `grep -rn "i18n.language ===" src | wc -l` → 0.
- [ ] `grep -rn "getRoutine(" src/hooks` → 0 (no per-routine query in the hook).
- [ ] `bun run check` passes with 0 warnings; test count not lower than before.

## Out of scope

- New features. Anything visual beyond what tokens change.

## Notes (filled by the implementer)

-
