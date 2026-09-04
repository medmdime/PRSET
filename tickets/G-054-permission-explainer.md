# G-054 · Permission explainer for photos and camera (P2) wired into photo pickers

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/09-support-import-backup.md` lines 265-285
- **Estimate:** S

## Goal

Make the shared explainer handle photos and camera and use it everywhere a picker opens. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/permissions/PermissionExplainer.tsx`, `src/store/permissions.ts` (add `photos` / `camera` kinds), `src/components/body/photo-pick.ts`, `src/app/body/compare.tsx` (only the permission call at ~line 82), `src/components/logger/summary/SummaryPhotos.tsx` (if it opens a picker), i18n `permissions.photos.*`, `permissions.camera.*`.

## Implementation plan

1. `PermissionExplainer` renders `permissions.photos.*` / `permissions.camera.*` for the new kinds (same component, same layout).
2. `photo-pick.ts` and `compare.tsx` call `request('photos')` / `request('camera')` through the store instead of ad-hoc `confirm()` dialogs.

## Acceptance criteria

- [x] `grep -n "camera\|photos" src/store/permissions.ts` ≥ 2; `grep -n "confirm(" src/components/body/photo-pick.ts` → 0.
- [x] `grep -n "permissions.camera" src/components/permissions/PermissionExplainer.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- PermissionHost now renders notifications/photos/camera via pure `explainerKeys()` in the store (same sheet/layout); only notifications prompts inline, photos/camera resolve true so the caller triggers the OS prompt. No new i18n keys needed (FR+EN already had them).
- `pickProgressPhoto` dropped its `t` param (explainer owns the copy); updated its sole caller `ProgressPhotoSheet.tsx` one line (outside Context but required to typecheck). `SummaryPhotos.tsx` opens no picker itself (delegates via `onPick`), so no change there.
- `bun run check` green (lint 0 warnings, 559 pass / 0 fail); new `src/store/permissions.test.ts` covers `explainerKeys`.
// TODO(visual): human should open the explainer sheet for photos and camera once (deny path → Later dismisses; allow path → OS prompt follows).
