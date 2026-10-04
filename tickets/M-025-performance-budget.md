# M-025 · Performance budget, measured on release builds

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020, M-021, M-022, M-023, M-024
- **Spec:** `docs/PERFORMANCE.md` (M-001 baseline), F-010, G-057 → G-060
- **Estimate:** M

## Goal

"Smooth" becomes a number that fails a check. Measure on release configuration only (dev builds lie).

## Budgets (write into `docs/PERFORMANCE.md`; adjust once with a reason, then hold)

| Metric | Budget |
|---|---|
| Cold start to interactive Home (mid-range Android, iPhone 12) | ≤ 1.5 s |
| Tap "start workout" → sheet at rest | ≤ 400 ms, 0 dropped frames |
| ✓ on a set → visual response | same frame as touch-down |
| Sheet drag, list scroll with 12 exercises / 60 sets | 0 dropped frames at 60 Hz, ≤ 1 % at 120 Hz |
| JS thread during any gesture | idle (gesture and animation fully on the UI thread) |
| Exercises list (300+ rows) scroll | no blank cells |
| JS bundle (hbc) | ≤ baseline + 5 % |
| Memory after 10 min of logging | flat (no growth trend) |

## Implementation plan

1. Tools, none added to the app: Xcode Instruments (Time Profiler, Hitches) via `xcrun xctrace`; Android
   `adb shell dumpsys gfxinfo` + Perfetto; React DevTools profiler for render counts; Reanimated's FPS monitor in dev only.
2. `.maestro/perf/*.yaml`: scripted scenarios (open logger, 20 ✓, drag sheet 5×, scroll lists) so every
   measurement replays the same input. `scripts/perf-android.ts` reads `gfxinfo` after a scenario and prints janky-frame %.
3. Fix what misses budget. Usual suspects here: store selectors that re-render whole blocks, `FlatList` window
   settings on the logger, images without fixed size, work in `useEffect` at mount of the overlay, `active-workout.ts`
   writes on the JS thread during a gesture (defer with `requestIdleCallback`/after-interaction).
4. React Compiler: confirm it is on for `src/` and note the components it bails out on.

## Acceptance criteria

- [ ] Every budget row has a measured value, device and command in `docs/PERFORMANCE.md`.
- [ ] Rows measured only on a simulator are marked so; device rows are left ☐ for M-050 with the exact procedure.
- [ ] `scripts/perf-android.ts` runs on an emulator and exits non-zero above the jank budget.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
