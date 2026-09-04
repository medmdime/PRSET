# G-044 · Progress photos grid, tile, viewer and add sheet to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/07-body.md` lines 165-215
- **Estimate:** S

## Goal

Make B5 / B6 and the viewer match the spec. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/body/photos.tsx`, `src/components/body/{PhotoTile,PhotoViewer,ProgressPhotoSheet}.tsx`, `src/components/ui/{SyncedImage,IconButton,Screen}.tsx`, `src/store/settings.ts` (`photosPrivateNoteSeen`, `lastPhotoPose`), i18n `photos.*`, `body.emptyCtaKind`.

## Implementation plan

1. `photos.tsx`: `Screen back`; content `paddingHorizontal: screenMargin`; in selection mode the accessory is `photos.compareNow` (sm, disabled unless exactly 2 selected) + `photos.cancelSelection`; delete the bottom `compareBar`; the privacy caption shows only on first open (`photosPrivateNoteSeen`); skeleton tiles while loading.
2. `PhotoTile.tsx`: radius `radius.sm` (8); date + weight bottom-left over a 40 % black scrim (`withAlpha`), pose chip 20 top-right (F/P/D).
3. `PhotoViewer.tsx`: `SyncedImage` (restore path), swipe between photos (list + index), ✕, and a ⋯ `IconButton` menu with `photos.changePose` / `photos.changeDate` / `common.delete`; drop the inline destructive delete button.
4. `ProgressPhotoSheet.tsx`: pose defaults to the last used (persisted) and is reset in `open()`; when there is no weigh-in that day show `photos.noWeight` + ghost sm `body.emptyCtaKind` opening B2 for weight; changing the picked photo is a small ✕ `IconButton` (`common.remove`) overlaid on the 3:4 preview, no ConfirmDialog.

## Acceptance criteria

- [x] `grep -n "compareBar" src/app/body/photos.tsx` → 0; `grep -n "photos.compareNow\|screenMargin\|photosPrivateNoteSeen" src/app/body/photos.tsx` ≥ 3.
- [x] `grep -n "SyncedImage\|photos.changePose" src/components/body/PhotoViewer.tsx` ≥ 2; `grep -n "photos.noWeight" src/components/body/ProgressPhotoSheet.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- All 4 plan items done; settings gained `photosPrivateNoteSeen` (v11 migration) and `lastPhotoPose`; new pure `poseShortLabel()` (F/P/D) tested in `domain/photos.test.ts`.
- Viewer uses an inline ⋯ menu (no portal, Modal-safe) instead of DropdownMenu; pose/date editors reveal inline; swipe is a paging FlatList.
- Scrim uses `withAlpha(c.bg, 0.4)` (hex literals warn) so it is exact 40 % black in dark and adapts in light.
// TODO(visual): check B5 grid density, tile scrim legibility, viewer swipe paging, and sheet ✕ overlay placement on device.
