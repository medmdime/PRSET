# G-065 · Logger opens in past-log mode from `/logger?pastDate=1`

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-010, G-021
- **Spec:** `docs/screens/02-home.md` (empty state ghost link → `/logger?pastDate=1`), `docs/screens/03-logger.md` §past log (T-024)
- **Estimate:** S

## Goal

G-010 routes the Accueil ghost link "Enregistrer une séance passée" to `/logger?pastDate=1`, but the logger never reads that param, so the past-log date sheet (built in T-024) no longer opens from Accueil. Wire it. Only touch the files listed in Context.

## Context you need

`src/app/logger/index.tsx`, the past-log date sheet component from T-024 (grep `LogPast` / `pastDate` / `startPast` in `src/components/logger` and `src/store/active-workout.ts`), `src/app/(tabs)/index.tsx` (read only), `docs/screens/03-logger.md` §past log.

## Implementation plan

1. `src/app/logger/index.tsx`: read `useLocalSearchParams<{ pastDate?: string }>()`; when `pastDate === '1'` and there is no active workout, present the T-024 past-log date sheet on mount (same sheet the home menu used to open); confirming starts the past workout exactly as before (frozen chrono "—", no rest timer), cancelling returns to Accueil.
2. When there is no active workout and no `pastDate` param, `router.replace('/(tabs)/workout')` instead of `router.back()` (guard against the unhandled GO_BACK at cold start) — skip if G-021 already did it (check the file).
3. Keep the home ghost link as G-010 left it (`router.push('/logger?pastDate=1')`); do not reintroduce the sheet on the home screen.

## Acceptance criteria

- [x] `grep -n "pastDate" src/app/logger/index.tsx` ≥ 2.
- [x] `grep -n "router.back()" src/app/logger/index.tsx` shows no call on the no-active-workout path.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Logger reads `useLocalSearchParams pastDate`; `pastDate==='1'` + no workout presents the T-055 `LogPastWorkoutSheet` on mount (confirm path untouched: `startPast` mode 'past'). Dismiss without a workout replaces to `/(tabs)` (Accueil).
- Cold-start `router.replace('/(tabs)/workout')` was already in place (G-021), so plan item 2 was a no-op except skipping the replace for past requests. Home ghost link untouched (owned by G-010; still opens the sheet directly in this worktree).
- Added only an optional `onDismiss` passthrough on `LogPastWorkoutSheet` (other callers unaffected). Sheet auto-present on mount follows the existing `StaleWorkoutSheet` pattern.
// TODO(visual): human should check `/logger?pastDate=1` opens the date sheet over an empty logger, confirm starts a past workout, and cancel returns to Accueil.
