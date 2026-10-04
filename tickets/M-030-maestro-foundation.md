# M-030 · Maestro foundation: deterministic app state, scripts, first flow

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-002, M-025
- **Spec:** `docs/TESTING.md`, `src/dev/seed.ts`, `src/app/+native-intent.tsx`
- **Estimate:** M

## Goal

`bun run e2e:ios` builds nothing, launches the installed dev/preview build on a booted simulator and runs every
flow in `.maestro/`. Each flow starts from a known state.

## Implementation plan

1. E2E entry points, compiled out of production builds (`APP_ENV !== 'production'`):
   `prset://e2e/reset` (wipe DB + MMKV, skip onboarding, locale from a param), `prset://e2e/seed?set=default`
   (reuses `src/dev/seed.ts`), `prset://e2e/clock?at=…` (fixed "now" through the M-003 clock seam).
   A bun test asserts the production route table does not contain `e2e/`.
2. `.maestro/config.yaml`, `.maestro/helpers/` (`reset.yaml`, `seed.yaml`, `start-empty-workout.yaml`), flows
   tagged `smoke` / `full`.
3. Scripts: `e2e:ios`, `e2e:android`, `e2e:smoke`. JUnit output to `e2e-results/` (gitignored).
4. First flow `smoke/first-workout.yaml`: reset → Séance → empty workout → add an exercise → log 3 sets →
   finish → summary → save → workout visible on Home. Selectors are ids from `src/testing/ids.ts` only.
5. Animations: flows must pass with normal motion; no global animation disabling (it would hide the bugs M-010+ fix).

## Acceptance criteria

- [ ] `bun run e2e:smoke` passes 3 times in a row on an iOS simulator (output quoted in Notes).
- [ ] The same flow passes on an Android emulator, or the failure is filed as a ticket and linked.
- [ ] Production bundle contains no `e2e/` route (test).
- [ ] `docs/TESTING.md` §End-to-end is filled (prerequisites, commands, how to debug with `maestro studio`).
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
