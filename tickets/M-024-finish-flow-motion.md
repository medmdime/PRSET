# M-024 · Finish flow: sheet → summary → celebration as one continuous movement

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020
- **Spec:** `docs/MOTION.md` §3, `docs/screens/03-logger.md` (13.6 / 13.7), `src/app/logger/summary.tsx`, `celebration.tsx`
- **Estimate:** S

## Implementation plan

1. Terminer → the summary takes the sheet's place without the sheet dropping first (shared container, content cross-fade).
2. Enregistrer → the overlay leaves downwards while the tab bar returns (the reverse of M-020 step 2), then the
   celebration appears if there is a record; otherwise Home with the new card entering at the top of the list.
3. Abandon: the sheet drops, no celebration, tab bar returns.
4. `summary.tsx` is 277 lines: extract to components while here (route ≤ 150 lines, CLAUDE.md).
5. Reduce motion: cross-fades only.
7. Seen in M-028: the start / end pickers of the summary ask for "date + time"; on Android that dialog only gives
   the date. Use `DateTimeField` (`src/components/ui/`), which picks both.
6. Seen in M-026: `type.numXl` (48 pt glyphs, 43 pt line box) is cut at the top on iOS; `celebration.tsx` uses it —
   check the number there and give it a line box it fits in. `SummaryStats.tsx` uses the unreliable `adjustsFontSizeToFit`.

## Acceptance criteria

- [ ] Workflow tests (M-003) pass unchanged.
- [ ] `wc -l src/app/logger/summary.tsx` ≤ 150.
- [ ] `docs/MOTION.md` §5 box for finish and cancel ticked.
- [ ] `bun run check` passes with 0 warnings.
- [ ] // TODO(visual): device check of the whole finish sequence with and without a PR.

## Notes (filled by the implementer)
