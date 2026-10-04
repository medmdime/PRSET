# M-033 · CI runs the flows; screenshot baselines per screen

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-031, M-032
- **Spec:** `.github/workflows/ci.yml`, `docs/TESTING.md`
- **Estimate:** M

## Goal

"Each frame in its place" is checked by a machine. Every screen has a reference screenshot (dark + light, one iPhone
size, seeded data, fixed clock); a change that moves a pixel shows up in the pull request.

## Implementation plan

1. `.maestro/screens/*.yaml`: navigate to each screen of `docs/SCREENS.md`, `takeScreenshot`. Fixed clock and seed
   (M-030) make them reproducible. Hide the status-bar clock with `xcrun simctl status_bar override`.
2. `scripts/compare-screens.ts` (bun, no new dependency unless added to `docs/STACK.md`): compares
   `e2e-results/screens/` to `design/baselines/`, writes a diff report, exits non-zero above a tolerance.
   Check first whether the installed Maestro version has a built-in screenshot assertion and use it if so.
3. CI: second job on `macos-latest` — build the iOS simulator app once (cache on the fingerprint of `ios/` inputs),
   run `e2e:smoke` on every pull request and `full` + screenshots on `main`. Upload JUnit + diffs as artefacts.
   Note the runner-minute cost in `docs/TESTING.md`; public repositories get macOS minutes free.
4. `bun run screens:update` to accept new baselines deliberately.

## Acceptance criteria

- [ ] Baselines committed for every screen in `docs/SCREENS.md`, dark and light.
- [ ] A deliberate 4 pt padding change on one screen makes `compare-screens` fail (shown in Notes), then is reverted.
- [ ] CI is green on a pull request, with the e2e job's run linked in Notes.
- [ ] // TODO(visual): a human reviews the first baseline set against the board before it becomes the reference.

## Notes (filled by the implementer)
