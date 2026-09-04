# G-015 · Logger celebration and share screens to spec

- **Status:** doing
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

- [ ] `grep -n "TODO" src/app/logger/share.tsx` → 0; `grep -n "workout.share.instagram" src/app/logger/share.tsx` ≥ 1.
- [ ] `grep -n "session_volume" src/domain/records.ts src/domain/records.test.ts` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
