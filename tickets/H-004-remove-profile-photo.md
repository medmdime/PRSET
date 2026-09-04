# H-004 · Remove the profile photo: local-only app, initials avatar only

- **Status:** doing
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** —
- **Spec:** `docs/screens/01-onboarding.md` §profile, `docs/screens/06-profile-stats.md` §header
- **Estimate:** XS

## Goal

There is no account, so a profile photo makes no sense to the user. Keep the initials disc everywhere and drop the photo pickers. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` before using it.

## Context you need

`src/app/onboarding/profile.tsx`, `src/app/profile/edit.tsx`, `src/components/profile/ProfileHeader.tsx`, `src/store/settings.ts` (`avatarUri` stays in the store for backward compatibility but is never read), i18n keys for the photo actions (leave unused), `docs/screens/01-onboarding.md` and `06-profile-stats.md` (mark the photo as removed).

## Implementation plan

1. Onboarding profile: the 96-pt disc shows the initials of the pseudo (or "?"), no "Ajouter une photo" button, no picker.
2. Profile edit: remove the photo row/picker; header avatar = initials 64, tappable → edit (unchanged).
3. Any `avatarUri` read in UI removed; the share card uses initials.

## Acceptance criteria

- [ ] `grep -rn "avatarUri" src/app src/components` → 0; `grep -rn "changePhoto\|addPhoto" src/app/onboarding/profile.tsx src/app/profile/edit.tsx` → 0.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
