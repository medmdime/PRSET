# G-015 · Logger celebration and share screens to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/03-logger.md` lines 315-350
- **Estimate:** S

## Goal

Fix the celebration hero order and exits, and add the Instagram Stories share button. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/logger/celebration.tsx`, `src/app/logger/share.tsx`, `src/domain/records.ts` (`PrKind`), i18n `workout.share.instagram`, `common.later`.

## Implementation plan

1. `celebration.tsx`: sort records by kind priority `['e1rm','max_weight','reps_at_weight','session_volume']` (put the comparator in `src/domain/records.ts` with a test); the hero is the first of the sorted list and the list shows the rest in the same order.
2. `celebration.tsx`: "Plus tard" replaces to `/workout/{workoutId}`.
3. `share.tsx`: add a secondary md Button `workout.share.instagram` shown only when `Linking.canOpenURL('instagram-stories://share')` resolves true; it writes the image and opens that URL (pasteboard-less path: share the file via `expo-sharing` to Instagram when the direct URL is not possible, and say so in Notes). Remove the TODO comment.

## Acceptance criteria

- [x] `grep -n "TODO" src/app/logger/share.tsx` → 0; `grep -n "workout.share.instagram" src/app/logger/share.tsx` ≥ 1.
- [x] `grep -n "session_volume" src/domain/records.ts src/domain/records.test.ts` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Celebration hero now sorts via `compareRecordKinds` in `src/domain/records.ts` (priority e1rm > max_weight > reps_at_weight > session_volume, unknown kinds last); "Plus tard" + hardware back replace to `/workout/{workoutId}` per spec 03 §3.11.
- Instagram button (secondary md, existing `workout.share.instagram` key) renders only when `canOpenURL('instagram-stories://share')` is true; tap captures the ShareCard PNG then opens the deep link, falling back to `expo-sharing`'s sheet on failure. Pasteboard-less path: no sticker payload is attached (needs a native module), the PNG goes through the system sheet instead.
// TODO(visual): human should check the celebration hero order with 2+ records, the Instagram button visibility on a device with Instagram installed, and the captured image layout.
