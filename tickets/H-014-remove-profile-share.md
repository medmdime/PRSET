# H-014 · Remove the profile share (no social layer)

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** —
- **Spec:** `docs/screens/06-profile-stats.md` §header
- **Estimate:** XS

## Goal

There is no social aspect: remove "Partager mon profil", the profile share text/card and its settings. Sharing a workout image stays. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` (`.d.ts`) before using it.

## Context you need

`src/components/profile/ProfileHeader.tsx`, `src/components/profile/*Share*` if any, `src/app/profile/edit.tsx` (link/bio fields stay only if they serve the profile screen itself — remove the public-profile wording), i18n `profile.shareText`, `profile.share*` (leave unused or delete with EN), `docs/screens/06-profile-stats.md`.

## Implementation plan

1. Delete the "Partager mon profil" button and the share-text builder; the header keeps Modifier le profil.
2. Remove any "profil public" / share caption in the edit form; update the screen spec.

## Acceptance criteria

- [x] `grep -rn "profile.share\|Partager mon profil" src` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Removed the share button + `Share.share` builder from `ProfileHeader` (kept single "Modifier le profil" action); deleted `profile.share`/`profile.shareText` from FR+EN together.
- Edit form needed no code change: no "profil public" wording exists; bio/link stay (rendered in header) and Privé section covers private fields only. Updated `docs/screens/06-profile-stats.md` (ascii + table row removed).
