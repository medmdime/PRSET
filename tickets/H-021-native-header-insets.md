# H-021 · Content sits too low under the native large titles; stale profile-photo label in onboarding

- **Status:** done
- **Epic:** E13 Polish before the device test (2026-09-04, afternoon)
- **Depends on:** H-013, H-004
- **Spec:** `docs/DESIGN.md` §"Board values", `docs/screens/*`
- **Estimate:** XS

## Goal

After H-013 every screen showed an ~80 pt empty band between the large title and the first card:
`Screen` still added the status-bar inset to its content while the transparent native header already
insets scroll views through `contentInsetAdjustmentBehavior="automatic"`. The onboarding avatar tile
kept H-004's pre-removal accessibility label ("Photo de profil, toucher pour choisir une photo").

## Implementation plan

1. `src/components/ui/Screen.tsx`: read the stack's live header height from `HeaderHeightContext`
   (`expo-router/react-navigation`, vendored — no new dependency). Scroll variants keep only `space.sm`
   above the content when a header is present; the `fixed` variant carries `headerHeight + space.sm`;
   chromeless screens (no header: onboarding, logger, custom app bars) keep `insets.top + 8`.
2. `src/i18n/{fr,en}.json` `onboarding.profile.avatarA11y` → "Avatar avec tes initiales" / "Avatar with your initials".

## Acceptance criteria

- [x] `grep -c "HeaderHeightContext" src/components/ui/Screen.tsx` ≥ 2; `grep -c "insets.top + 8" src/components/ui/Screen.tsx` = 1.
- [x] `grep -n "toucher pour choisir une photo" src/i18n/fr.json` → 0.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass. `HeaderHeightContext` is provided by expo-router's vendored native stack for every screen (`headerShown !== false ? headerHeight : parent ?? 0`), so chromeless screens read 0 and keep the old inset.
- // TODO(visual): fixed screens whose inner list uses `contentInsetAdjustmentBehavior="automatic"` (home, routines, records, calendar, photos, exercises list) must still collapse the large title on scroll — checked on the simulator by the tester after the merge (see the Notes of the wrap-up).
