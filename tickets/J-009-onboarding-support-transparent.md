# J-009 · « Reste dans le rythme » and « Tu utilises déjà Hevy ou Strong ? » painted their own ground; support hero nappe

- **Status:** done
- **Epic:** E15 Device feedback round 2 (2026-09-05)
- **Depends on:** J-001, J-005, J-008
- **Estimate:** XS

## Goal

Two onboarding screens that do not use `OnboardingShell` (permissions, import) still filled themselves with `c.bg`,
so the app background stopped there. Réglages › Soutenir PRSET drew its own pink nappe over the wash and its own ✕
under the native header.

## Implementation plan

1. `permissions.tsx` / `import.tsx`: fill and dock transparent.
2. `settings/support.tsx`: drop the SVG nappe and the close row (the native chevron is the way back).

## Acceptance criteria

- [x] `grep -n "backgroundColor: c.bg" src/app/onboarding/permissions.tsx src/app/onboarding/import.tsx | wc -l` = 0.
- [x] `grep -n "supportGlow\|closeRow" src/app/settings/support.tsx | wc -l` = 0.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the user's device report and the simulator pass.
