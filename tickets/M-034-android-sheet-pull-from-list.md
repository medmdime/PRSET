# M-034 · Android: pull the session sheet down from its list

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020 (its Android TODO, confirmed on the emulator while checking M-027, 2026-10-05)
- **Spec:** `docs/MOTION.md` §2 ("where the drag starts"), `docs/screens/03-logger.md` §3.7
- **Estimate:** S

## Goal

On iOS the session sheet can be pulled down from its list when the list is at its top. On Android it cannot: a drag
that starts on the list never moves the sheet, even when the list has nothing to scroll (checked: 800 px pull on an
empty session, the sheet stays open). The sheet can still be docked with ✕, the back button and by dragging the header.

## Context you need

`src/components/logger/SessionSheet.tsx` (the pan; the relation with the list's native gesture is iOS-only since
M-020 because with it the pan never activated on Android), `LoggerExerciseList.tsx` (`Gesture.Native()` around the
list), `src/domain/session-sheet.ts` (`listDragMovesSheet`). Android's scroll view takes the drag as soon as it passes
the touch slop, whether or not it can scroll, and that cancels the pan.

## Implementation plan

1. Android only: the list's native gesture waits for the sheet's pan to fail, and the pan decides by itself on the
   first movement — it takes the drag when it started on the header, or when the list is at its top and the finger
   goes down; otherwise it fails at once and the list scrolls.
2. Keep iOS as it is (one movement can scroll the list to its top and then carry the sheet).
3. Check on the emulator with a short and a long session: pull at the top docks, a drag elsewhere scrolls, a set-row
   swipe still deletes.

## Acceptance criteria

- [ ] Android emulator: pulling down from the list at its top docks the sheet; scrolling and row swipes unchanged.
- [ ] iOS simulator: the M-020 flow still passes.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- 2026-10-05 — **Superseded, not implemented.** The owner asked for the opposite on both platforms: the sheet is dragged
  by its top zone only (grabber + header, or the docked bar) and a drag that starts on the list never moves it. The pan
  now has that zone as its hit area and no relation with the list's scroll (`SessionSheet.tsx`, `dragZoneHeight`;
  `listDragMovesSheet` and the `Gesture.Native()` around the list are gone), so what this ticket describes as the
  Android defect is now the intended behaviour everywhere. See `docs/MOTION.md` §2. Checked on the iOS simulator only;
  Android was not run for this change.
