# K-002 · Done screen (« C'est parti ! »): no more canvas, no white disc

- **Status:** todo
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

- [ ] `grep -n "Svg\|doneGlow\|disc" src/app/onboarding/done.tsx | wc -l` = 0.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
