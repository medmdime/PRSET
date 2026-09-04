# H-017 · Live Activity: mount the widget-action listener and finish the TS wiring

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** H-010, H-007, H-013
- **Spec:** `tickets/H-010-live-activity-native.md` Notes ("Left: mount useWidgetActions() next to useLiveActivity() in src/app/_layout.tsx")
- **Estimate:** XS

## Goal

H-010 shipped the native module and widget but could not touch `src/app/_layout.tsx`. Finish the wiring so the +15 s / Passer intents from the Dynamic Island reach the rest timer, and make the app-group polling stop when no activity is live. Only touch the files listed in Context.

## Context you need

`src/app/_layout.tsx`, `modules/prset-live-activity/src/index.ts`, the hooks H-010 created (`useLiveActivity`, `useWidgetActions` — grep `src/lib` / `src/hooks`), `src/store/timer.ts`.

## Implementation plan

1. Mount `useWidgetActions()` beside `useLiveActivity()` in the root layout (inside the providers, after the stores hydrate); it must be a no-op on Android and on iOS < 16.2.
2. The poll/observe of the App Group action runs only while an activity is live (start on `start`, stop on `end`), and each action is applied once (idempotent by timestamp).
3. Unit-test the action reducer (+15 s adds 15 s to `endsAt`, Passer ends the rest) with the existing timer store tests.

## Acceptance criteria

- [x] `grep -n "useWidgetActions\|useLiveActivity" src/app/_layout.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Mounted `useWidgetActions()` next to `useLiveActivity()` in `Root()` (`src/app/_layout.tsx`); hook now polls only while a rest is live (`hasActive` gate, stops on end/skip) and no-ops off iOS 16.2+ via `isLiveActivitySupported`.
- Tap application routes through `routeSurfaceAction` (extend → `adjust(15)`, skip → `skip()`); idempotency by `at` timestamp unchanged.
- New composition test in `native.test.ts` covers the reducer (+15 s → adjust(15), Passer → skip, replay ignored); the zustand timer store itself is not bun-testable (expo-sqlite import chain), so handlers stand in for it.
- // TODO(visual): on a physical iPhone, start a rest, tap +15 s / Passer in the island and confirm the in-app timer follows; background the app and confirm the poll applies on foreground.
