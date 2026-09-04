# G-014 · Logger summary screen to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/03-logger.md` lines 270-300
- **Estimate:** S

## Goal

Fix the summary header, save flow, date row, record lines, photos tile and routine-update rows. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/logger/summary.tsx`, `src/components/logger/summary/SummaryRecords.tsx`, `SummaryPhotos.tsx`, `src/components/logger/UpdateRoutineSheet.tsx`, i18n `workout.summary.*`, `workoutDetail.recordLine/recordDelta`, `workout.updateRoutine.row`.

## Implementation plan

1. Header: ghost sm `common.back` (`router.back()`, nothing saved) on the left of the title row; Save buttons get `disabled={saving}` + `loading={saving}`.
2. Save with no records goes to `/workout/{id}` (dismissAll then replace), not the hub.
3. Date row renders `t('workout.summary.dateTime', { date, time })`.
4. `SummaryRecords.tsx`: rows are `t('workoutDetail.recordLine', { exercise, kind, value })` + `t('workoutDetail.recordDelta', { delta })` when a delta exists.
5. `SummaryPhotos.tsx`: one 72×72 dashed "+" tile opening an action sheet (`workout.summary.photoCamera` / `photoGallery`), thumbnails 72 with long-press → `common.remove`; no pair of ghost buttons.
6. `UpdateRoutineSheet.tsx`: diff rows use `t('workout.updateRoutine.row', { exercise, from, to })`.

## Acceptance criteria

- [x] `grep -n "workout.summary.dateTime\|loading={saving}" src/app/logger/summary.tsx` ≥ 2.
- [x] `grep -n "workoutDetail.recordLine\|workout.updateRoutine.row" src/components/logger/summary/SummaryRecords.tsx src/components/logger/UpdateRoutineSheet.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Header is a ghost sm `common.back` (`router.back()`, nothing persisted) left of the title with Save `disabled`+`loading` while saving; no-record save now `dismissAll` + replace to `/workout/{id}`.
- Record rows render `recordLine` + ` (recordDelta)` via new pure `formatRecordDelta` (null on first records); photos use one dashed 72×72 "+" tile opening a Sheet action sheet, long-press (rigid haptic) or ✕ removes.
- `bun run check` green (528 pass, 0 fail); `formatRecordDelta` covered in `records.test.ts`. No i18n keys added (all existed).
- // TODO(visual): human should check the summary title row (back + title + Save fit), the dashed "+" tile, and the photo action sheet on device.
