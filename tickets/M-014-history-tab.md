# M-014 · Historique tab: months, workout cards, calendar and detail sheets

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-012
- **Spec:** `docs/STRONG-PARITY.md` §3, `docs/screens/02-home.md`, `docs/screens/06-profile-stats.md` (calendar, history)
- **Estimate:** M

## Implementation plan

1. Native large title "Historique". Header right action "Calendrier" → `profile/calendar` sheet; picking a day
   scrolls the list to that day's workout (or offers "log a past workout", existing G-065 entry).
2. The journal list is sectioned by month ("MARS 2025", locale-formatted, sticky headers). Pagination stays.
3. Card anatomy: title + ⋯ · date line · duration, volume, PR count on one line · two columns "Exercice" /
   "Meilleure série" (`3 × Bench Press` — `75 kg × 6`), truncated to the card.
4. ⋯ = native menu: edit, save as routine, repeat, share, delete (soft, with undo toast). All five exist (T-024).
5. Card tap → `workout/[id]` sheet: date and time, stats, per exercise the sets with the estimated 1RM column,
   "Modifier" top-right (opens the session sheet in edit mode).
5b. Seen in M-012 / M-026: the stat tiles of the workout detail collide; they use `adjustsFontSizeToFit`
   (`DetailBlocks.tsx`), unreliable on iOS — size them with `fitScale` (`src/components/ui/fit-text.ts`) or a fixed size.
6. The streak badge stays in the header area. The duplicate `profile/history` screen is removed; anything linking
   to it goes to this tab.
7. Empty state unchanged (first-workout prompt). Update `docs/screens/02-home.md` (renamed section "Historique"); ids.

## Acceptance criteria

- [ ] Month sections, card anatomy and the five menu actions as above.
- [ ] Calendar opens as a sheet from the header; selecting a day with a workout scrolls to it.
- [ ] Detail opens as a sheet with a 1RM column per set (value from `src/domain`, not computed in the component).
- [ ] No route left pointing to a removed screen (`bun run typecheck` with typed hrefs).
- [ ] FR + EN strings, ids, screen spec updated.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
