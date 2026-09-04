# H-004 · Remove the profile photo: local-only app, initials avatar only

- **Status:** done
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

- [x] `grep -rn "avatarUri" src/app src/components` → 0; `grep -rn "changePhoto\|addPhoto" src/app/onboarding/profile.tsx src/app/profile/edit.tsx` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Onboarding profile shows a non-tappable 96-pt initials disc (veil kept); edit screen shows `Avatar` initials-only with no picker sheet; `ProfileHeader` passes no `uri` and its tap a11y label is now `profile.edit.title`.
- `settings.avatarUri` kept untouched in the store (plus a deprecation comment) for backward compatibility; photo i18n keys left unused per ticket; `ShareCard` needed no change (its `photoUri` is the workout photo, not the profile avatar).
- // TODO(visual): human should confirm the onboarding initials disc and the centred 96-pt avatar on the edit screen look right at 1.0× and 1.3× font scale.
