# PRSET — Code conventions

Short, and enforced. When in doubt, look at an existing file in the same folder.

## Commands

```bash
bun install                 # once
bun run check               # typecheck + lint + bun test — MUST pass before a ticket is done
bun test src/domain         # only the pure suites
bun run db:generate         # after editing src/db/schema.ts → new migration in src/db/migrations
bun run catalog:build       # after editing src/catalog/source/*.json
bun run ios                 # dev build on the simulator (native modules ⇒ not Expo Go)
```

## TypeScript

- `strict` is on. No `any`. No `!` non-null assertions outside tests unless a comment says why.
- Prefer `type`-only imports (`import type { … }`).
- Enums are the string unions in `src/domain/enums.ts`. Never redeclare them.
- Exported functions in `src/domain` are pure and documented with a one-line JSDoc naming the spec §.

## Files & naming

- Files: `kebab-case.ts` for modules, `PascalCase.tsx` for components (one component per file).
- Routes (`src/app/**`): default-export the screen; keep them under ~150 lines; move logic to
  hooks (`use-xxx.ts` next to the route or in `src/store`).
- Repositories: `src/db/repo/<aggregate>.ts` exporting plain functions (`startWorkout`,
  `completeSet`, …) whose **first argument is `db: AppDb`** (`src/db/types.ts`). They never import
  `@/db/client` (so bun tests can pass `createTestDb()`); routes/stores pass the app `db`. The full
  contract is `docs/REPOSITORIES.md`.
- Tests: next to the file, `name.test.ts`, run by `bun test`. Only pure TS (no React Native
  imports). Repository tests use `createTestDb()` from `src/db/test-db.ts` (bun:sqlite, same
  migrations).
- Reanimated 4 shared values: `sv.get()` / `sv.set(v)`, never `sv.value = …` (React Compiler lint).
- Helpers used inside worklets (gesture callbacks, `useAnimatedStyle`, …) carry the `'worklet'` directive as their first line (H-016: `spring()` in `src/theme/motion.ts`).

## Data rules

- Time = `Date.now()` ms. Never store Date objects or ISO strings in SQLite.
- Weight in kg, distance in m, length in cm. Convert at the edge (`domain/calc.ts`).
- Every write: `updatedAt: now(), deviceId: deviceId()`; deletes set `deletedAt`, never `DELETE`.
- Every read filters `deletedAt IS NULL` (helper: `notDeleted(table)` in `src/db/repo/_util.ts`).
- Ids: `newId()` from `src/lib/ids.ts`.
- After any change to workout sets: call `recomputeRecords(exerciseIds)` (repo) so PRs stay derived.

## UI rules (spec 11 + tokens)

- Text only via `<Text variant tone>`. Buttons via `<Button variant size>`. Surfaces via `<Card>`.
- Anything that opens, anchors, selects or toggles is built on `@rn-primitives/*` (see `docs/STACK.md`
  §3) and styled with tokens + `StyleSheet`. No `className`, no Tailwind, no third-party styled kits.
- No hex colours in components (lint warns). No `withTiming(300)` on touchable elements —
  `withSpring(x, spring('sheet'))`.
- Feedback at pointer-DOWN (`onPressIn`), haptics from `src/lib/haptics.ts` (light / medium /
  rigid / success / selection).
- Touch targets ≥ 44 pt, 48 in the logger. Tabular numerals wherever numbers align.
- Every string through `useTranslation()`; keys grouped by screen in `src/i18n/fr.json` and mirrored
  in `en.json`. The dictionary is complete up front (`docs/SCREENS.md`): reuse the key the screen spec
  names; `bun test src/i18n` fails when FR/EN diverge.
- Every screen answers: where am I / where can I go / how do I get out (spec 11.6 wayfinding).
- No ads, ever. No analytics or tracking SDKs. The only network calls are Drive backup, Strava and RevenueCat (exercise illustrations are bundled).

## Git

- One branch per ticket: `ticket/T-0xx-short-name`. Conventional commits: `feat(logger): …`,
  `fix(sync): …`, `data(catalog): …`, `docs: …`, `chore: …`.
- A ticket's final commit message ends with `Closes T-0xx`.

## Definition of done (every ticket)

1. All acceptance criteria in the ticket checked.
2. `bun run check` green.
3. New pure logic has tests. New strings have FR + EN keys.
4. The ticket file's `Status:` line set to `done` with a 2–5 line "Notes" section (what was
   decided, what is left).
5. `tickets/INDEX.md` updated (status column).
