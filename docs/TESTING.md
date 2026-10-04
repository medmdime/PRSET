# PRSET — Testing

Three layers. Each has one job; a behaviour is tested in the lowest layer that can prove it.

| Layer | Tool | What it proves | Where | When it runs |
|---|---|---|---|---|
| **Unit** | `bun test` | a formula, a parser, a merge, a formatter gives the right value | next to the file: `name.test.ts` in `src/domain`, `src/import`, `src/sync`, `src/catalog`, … | every commit, CI |
| **Workflow** | `bun test` | a whole user journey ends with the right rows in the database and the right store state, without rendering anything | `src/workflows/*.test.ts` | every commit, CI |
| **End-to-end** | [Maestro](https://maestro.dev) | the real app on a simulator: what is on screen, what a tap does, navigation, sheets | `.maestro/**/*.yaml` | before merging to `main`, CI on macOS |

There is no Jest and no React Native Testing Library. Components here are thin; rendering them in Node means
mocking Reanimated worklets, Skia and the native `@expo/ui` controls, and a mock that passes proves little. The
logic lives in `src/domain`, `src/db/repo` and `src/store`, where it is tested directly; the pixels are tested on
a simulator.

## Commands

```bash
bun run check                 # typecheck + lint + every bun test — the gate before each commit
bun test src/domain           # one folder
bun test src/workflows        # the user journeys
bun test --watch src/domain/records.test.ts
bun test --coverage
```

End-to-end commands (`bun run e2e:ios`, `e2e:android`, `e2e:smoke`) are added with the Maestro foundation
(ticket M-030) and documented in the section at the end of this file.

## Unit tests

- Pure TypeScript only: no `react-native` import, no Expo module. If a module needs one, the logic is in the wrong
  place — move it to `src/domain` and keep the component thin.
- Repositories are tested against a real SQLite database: `createTestDb()` from `src/db/test-db.ts` (bun:sqlite,
  the same migrations as the app).
- One behaviour per test, named as a sentence. Edge cases get their own test, not a branch in a loop.

## Workflow tests

A workflow test reads like the journey: start a workout, add an exercise, log three sets, finish, then assert
on what was saved. It calls the same store actions and repository functions the screens call.

- No sleeping and no real clock: time comes from the injectable clock, so a test can jump eight hours.
- Haptics, notifications and other device effects are replaced by recording fakes.
- Each journey has at least one failing path (cancel, undo, invalid input).

## Test IDs

Flows select elements by `testID`, never by text: text changes with the language and with copy edits.

- Every `testID` comes from `src/testing/ids.ts`. A string literal in a `testID` attribute fails `bun run lint`.
- Names are kebab-case and unique (`bun test src/testing` checks both).
- Repeated elements use a builder with on-screen positions: `ids.setRow(0, 2).check` is the check button of the
  third set of the first exercise. Never put a database id in a `testID`.
- Kit components forward `testID` to the element that receives the touch. Components with several touch targets
  derive theirs: `Stepper` → `<testID>-minus` / `<testID>-plus`; `SegmentedControl` → `<testID>-<optionKey>`.
- When you add an interactive element to a screen, add its id in the same change.

## What is tested by hand

Google Drive, Strava, in-app support purchases and Apple Health / Health Connect need real accounts and system
dialogs. Their logic is covered against fakes in unit and workflow tests; their screens are covered by the manual
checklist in `docs/HAPPY-PATH.md`, run on one real iPhone and one real Android phone before a release.

## End-to-end tests

Filled in by ticket M-030: prerequisites, how the app is put in a known state (reset, seed, fixed clock), how to
run and debug a flow, and the table mapping every screen specification to the flows that cover it.
