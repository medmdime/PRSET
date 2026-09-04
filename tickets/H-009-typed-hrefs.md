# H-009 · Typed hrefs: remove the last as-never casts on navigation calls

- **Status:** todo
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** G-063
- **Spec:** `.agents/skills/expo-router/SKILL.md` (typed routes)
- **Estimate:** XS

## Goal

G-063 left nine `as never` casts on router calls in hooks; typed routes must validate every href. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

every file from `grep -rn "as never" src | grep -E "href|router\.(push|replace|navigate)"`, `src/hooks/use-workout-actions.ts`.

## Implementation plan

1. Replace each cast with the object form or a literal typed path; `bun run typecheck` must pass on a checkout whose `.expo/types/router.d.ts` is fresh (run `bunx expo start` once if needed, or say so in Notes).

## Acceptance criteria

- [ ] `grep -rn "as never" src | grep -E "href|router\.(push|replace|navigate)"` → 0.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
