# M-002 · Test strategy, `docs/TESTING.md`, and the test-ID registry

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-001
- **Spec:** `docs/CONVENTIONS.md` §Tests, `docs/HAPPY-PATH.md`, `docs/SCREENS.md`
- **Estimate:** S

## Goal

Three layers, each with one job, and no new runtime dependency:

| Layer | Tool | Covers | Runs |
|---|---|---|---|
| Unit | `bun test` (exists, 672 tests) | `src/domain`, parsers, merge engine, formatters | every commit, CI |
| Workflow | `bun test` on `createTestDb()` + the real stores | a whole user journey without UI (M-003) | every commit, CI |
| End-to-end | Maestro (CLI, already installed; not an npm dependency) | the real app on a simulator: taps, navigation, what is on screen (M-030 → M-033) | before merge to `main`, CI on macOS |

No Jest / React Native Testing Library: components here are thin, and mocking Reanimated 4 worklets, `@expo/ui`
and Skia costs more than the Maestro flow that exercises the real thing.

The app has 4 `testID`s today. Maestro needs selectors that survive FR/EN and copy changes. The screens are about
to be restructured (M-011 → M-019), so this ticket only builds the registry and the kit plumbing; **each structure
ticket adds the ids of the screens it touches**, and M-030 sweeps what is left.

## Implementation plan

1. `src/testing/ids.ts`: one typed constant tree (`ids.tabs.history`, `ids.session.finish`,
   `ids.setRow(block, set).check`, …), pure TypeScript. A bun test asserts every static id is unique and kebab-case.
2. Kit components (`src/components/ui/*`) accept and forward `testID` to the pressable/field that receives the touch.
3. ESLint rule (`no-restricted-syntax`) forbidding a string literal in a `testID` attribute outside `src/testing/`.
4. `docs/TESTING.md`: the table above, how to run each layer, how to write a workflow test, the id naming rule, what
   is deliberately manual (Google, Strava, purchases, Health — real accounts and system dialogs).
5. Add Maestro to `docs/STACK.md` under development tooling.

## Acceptance criteria

- [x] `src/testing/ids.ts` exists; `bun test src/testing` passes.
- [x] Every kit component that receives touches forwards `testID` (list in Notes).
- [x] A literal `testID="x"` in `src/app` fails `bun run lint` (shown once in Notes, then reverted).
- [x] `docs/TESTING.md` exists and is linked from README and CONTRIBUTING.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Registry: `ids` (tabs, toast, sheet, keyboard, session) plus the builders `ids.block(i)` and `ids.setRow(block, set)`;
  `subId(base, part)` for kit components with several touch targets. `ids.test.ts` checks kebab-case and uniqueness.
- Forwarding: `Button` (already), `Chip`, `IconButton`, `Toggle`, `NumberDisplayField`, `EmptyState` (per action),
  `SegmentedControl` (`<testID>-<key>`), `Stepper` (`<testID>-minus` / `-plus`), `Toast` action (fixed id);
  `Field`, `PressableScale`, `Card`, `Screen` already spread their props.
- Lint: `no-restricted-syntax` on a `testID` attribute holding a string or template literal. Probed with a throwaway
  file: `testID="x"`, `testID={"x"}` and ``testID={`x-${1}`}`` each give the warning (an error under `--max-warnings 0`),
  `testID={ids.toast.root}` gives none. The one existing literal (`NumericKeyboard`) now uses `ids.keyboard.dismiss`.
- Ids for screens are added by the tickets that rework them (M-011 → M-019); M-030 sweeps the rest.
