# G-007 · Onboarding shell: chrome app bar, icon back, gestures, animated progress, dock clearance

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/01-onboarding.md` lines 10-30 and 145-155, `docs/DESIGN.md` board table
- **Estimate:** S

## Goal

Make the shared onboarding shell match the spec. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/onboarding/OnboardingShell.tsx`, `src/app/onboarding/_layout.tsx`, `src/app/_layout.tsx` (only the `onboarding` Stack.Screen options), `docs/DESIGN.md`.

## Implementation plan

1. App bar background `c.chrome` (translucent) with the same hairline used elsewhere, not transparent over `c.bg`.
2. Back control is `IconButton icon="chevron-left" size 44` with `common.back` (no "‹" glyph).
3. `gestureEnabled: true` for the onboarding stack (`_layout.tsx` files); keep it `false` only on `intro` and `done`.
4. Progress bar width animates with Reanimated `withSpring(…, spring('ui'))` (`.get()/.set()`), not a static percentage.
5. Dock clearance: measure the dock with `onLayout` and use `dockHeight + insets.bottom` as the scroll `paddingBottom` instead of the 176 / 128 constants.
6. `docs/DESIGN.md`: add one line under the board table: "Onboarding step titles stay `type.h` 24 (spec 01); the 34-pt screen title is for tab and detail screens."

## Acceptance criteria

- [x] `grep -n "‹" src/components/onboarding/OnboardingShell.tsx` → 0; `grep -n "withSpring" src/components/onboarding/OnboardingShell.tsx` ≥ 1.
- [x] `grep -n "176\|128" src/components/onboarding/OnboardingShell.tsx` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Shell now uses `IconButton icon="chevron-left"`, chrome + BlurView app bar with hairline, spring-animated progress, measured dock clearance; gestures on except intro/done.
- No new pure logic: animation + layout only, so no new test; `bun run check` green (525 pass, 0 fail).
- // TODO(visual): chrome translucency, spring feel of the progress bar, and dock clearance need a human eye on device (cannot verify visually here).
