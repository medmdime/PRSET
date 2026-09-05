# K-002 · Done screen (« C'est parti ! »): no more canvas, no white disc

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** J-001
- **Estimate:** XS

## Goal

The done screen still draws its own pink SVG nappe (a visible canvas over the app background) and a white disc in
the middle. The user wants it clean: the app background, the title, the body, the two doors. Keep a spring on the
title only (fade + slight rise), nothing else.

## Context you need

`src/app/onboarding/done.tsx` (SVG `doneGlow`, `discWrap`/`disc`), `src/components/onboarding/OnboardingShell.tsx` (read only).

## Acceptance criteria

- [x] `grep -n "Svg\|doneGlow\|disc" src/app/onboarding/done.tsx | wc -l` = 0.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Removed the pink SVG nappe and the white slam, leaving the root app background, title, body and the two dock doors.
- Title entrance is opacity 0→1 + translateY 12→0 with spring('ui'); reduced motion starts at final values.
- `bun run check` green (667 pass, 0 fail); grep count 0. No visual check possible here — human should confirm the clean look on device.
