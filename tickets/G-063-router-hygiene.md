# G-063 · Router hygiene from the expo-router skill (modals, duplicate route, typed hrefs, native intent, not-found, Protected, dismissAll, param validation, anchors, dev guard, ROUTES.md)

- **Status:** doing
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-010, G-011, G-015, G-021, G-025, G-029, G-031, G-032, G-033, G-041, G-050, G-051, G-053
- **Spec:** `.agents/skills/expo-router/SKILL.md`, `docs/ROUTES.md`
- **Estimate:** S

## Goal

Make navigation structurally correct without changing any screen design. Every numbered item is independent; do them all. Only touch the files listed in Context. Check the real API in `node_modules` before using a function from memory.

## Context you need

`src/app/_layout.tsx`, `src/app/logger/_layout.tsx`, `src/app/settings/_layout.tsx`, `src/app/import/_layout.tsx`, `src/app/onboarding/_layout.tsx`, `src/app/index.tsx`, new `src/app/+native-intent.tsx`, new `src/app/+not-found.tsx`, `src/lib/use-deep-links.ts`, `src/lib/links.ts` (`parseAppLink` / `routeFor`), `src/app/logger/{index,pick-exercise,celebration,share}.tsx`, `src/app/exercise/pick.tsx`, `src/app/settings/danger.tsx`, `src/app/import/progress.tsx`, `src/app/exercise/[id].tsx`, `src/app/routine/[id].tsx`, every file with `as never` on an href (`grep -rn "as never" src/app src/components`), `docs/ROUTES.md`.

## Implementation plan

1. Logger stack: `pick-exercise` and `reorder` get `presentation: 'modal'`; delete the duplicate `logger/pick-exercise.tsx` if `exercise/pick.tsx` is the same screen (update callers to `/exercise/pick?mode=add`), otherwise delete the other one — one route per screen.
2. Remove every `as never` on an href: use the object form `router.push({ pathname: '/routine/[id]', params: { id } })` so typed routes validate (run `expo start` or `bunx expo customize`-free check: `bun run typecheck` must still pass on a checkout with regenerated `.expo/types/router.d.ts`; if the typed file is stale in your worktree, say so in Notes).
3. `+native-intent.tsx` exporting `redirectSystemPath({ path })` that maps `prset://…` through `parseAppLink`/`routeFor`; `useDeepLinks` keeps only the Strava-code side effect (no second `router.push`).
4. `+not-found.tsx`: `EmptyState` + link to `/(tabs)/workout`.
5. `_layout.tsx`: `Stack.Protected guard={onboardingDone}` around `(tabs)` and `guard={!onboardingDone}` around `onboarding` (verify `Stack.Protected` exists in `node_modules/expo-router`); `index.tsx` keeps only the resume-step redirect. Guard `dev/silhouette` like `dev/kit` (one conditional `Stack.Screen`, no Fragment).
6. `celebration.tsx` and `danger.tsx`: `router.dismissAll()` before `router.replace(...)` to a root route.
7. Remove `animation: 'slide_from_right'` from the onboarding and import stacks (platform default).
8. Param validation: `celebration.tsx` (`workoutId`), `share.tsx`, `exercise/[id].tsx`, `routine/[id].tsx` guard `typeof x === 'string'` and render the not-found `EmptyState` otherwise; `import/progress.tsx` whitelists the return targets.
9. `logger/index.tsx`: hardware back calls `minimise()` (same transition as ✕).
10. `export const unstable_settings = { anchor: 'index' }` in the logger, settings and import layouts.
11. `docs/ROUTES.md` matches the filesystem (list every route file).
12. Unknown `prset://` paths (for example `prset://dev/seed`) must never throw: `src/lib/use-deep-links.ts` line ~23 reads `link.kind` when `parseAppLink` returned null → guard it (and let `+native-intent` return the path unchanged so expo-router resolves it or shows `+not-found`).

## Acceptance criteria

- [ ] `grep -rn "as never" src/app src/components` → 0; `ls src/app/+native-intent.tsx src/app/+not-found.tsx`.
- [ ] `grep -n "Stack.Protected" src/app/_layout.tsx` ≥ 2; `grep -n "unstable_settings" src/app/logger/_layout.tsx src/app/settings/_layout.tsx src/app/import/_layout.tsx` = 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
