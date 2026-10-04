# M-015 · Séance tab: quick start, routines as templates, preview sheet

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-012
- **Spec:** `docs/STRONG-PARITY.md` §4, `docs/screens/03-logger.md` §3.1, `docs/screens/04-routines.md`
- **Estimate:** L

## Goal

One tab to start anything. The Routines tab is merged here; PRSET's word stays "routine" (Strong says "template").

## Implementation plan

1. Native large title "Séance". Header search → a search sheet over routines and bundled programs (name and
   exercise names), results in the same card grid.
2. "Démarrage rapide": the full-width primary button "Commencer une séance vide" is the first element.
3. Section "Routines" with three header actions: "+ Routine" (editor), new folder (native prompt on iOS, kit
   dialog on Android), ⋯ (reorder, import a routine file, browse programs).
4. Folders are collapsible groups "{{name}} ({{count}})" with their own ⋯ (rename, delete, new routine here).
   Routines without a folder come first under "Mes routines".
5. Routine cards in a 2-column grid: name, ⋯ (native menu: edit, duplicate, move, share file, delete), exercise
   summary on three lines, last-performed date. Long-press drag to reorder stays if the kit `DragList` supports a grid;
   otherwise reorder lives in the ⋯ → reorder screen (say which in Notes).
6. Last group: bundled programs ("Programmes ({{count}})"), hidden when the setting "show example routines" is off (M-017).
7. Card tap → `routine/[id]` as a `fit` sheet: last performed, exercise rows (thumbnail, "4 × name", muscle, "?"
   opening the exercise sheet above), primary "Démarrer la séance", "Modifier" top-right.
8. Starting while a workout is active keeps the existing confirm dialog.
9. Remove the `(routines)` screen and its route; redirect its deep links. Update both screen specs; ids.

## Acceptance criteria

- [ ] Everything a user could do on the old Routines tab is reachable from Séance (table old action → new place in Notes).
- [ ] Empty workout starts in one tap from the tab root.
- [ ] Preview sheet starts the routine; "?" opens the exercise sheet and returns to the preview.
- [ ] Search finds a routine by exercise name (pure filter function with a test).
- [ ] Folder collapse state persists.
- [ ] FR + EN strings, ids, screen specs updated; no dead route.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
