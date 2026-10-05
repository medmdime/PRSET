# M-013 · Profil tab: header row, dashboard widgets, measurements entry

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-012
- **Spec:** `docs/STRONG-PARITY.md` §2, `docs/screens/06-profile-stats.md`, `docs/screens/07-body.md`
- **Estimate:** M

## Implementation plan

1. Native large title "Profil". Header buttons: settings (opens the settings sheet), measurements (opens the body
   sheet). Glass buttons on iOS 26 through the existing `IconButton variant="glass"` / native header items.
2. Header row: initials avatar, display name, "{{count}} séances" (i18n plural), chevron → `profile/edit` sheet.
   The editor holds name, goal and weekly target. No account block.
3. Section "Tableau de bord" with a "+ Widget" action: opens a sheet to show/hide and reorder the existing dashboard
   cards (`dashboardLayout` in `useSettings` already stores `order` and `hidden`). The in-place drag stays if it exists.
4. Every existing card keeps working (sessions vs goal, volume, reps, muscles, calendar heatmap, records, weight).
   Shortcuts that used to live on the profile (calendar, history, records) move: calendar and history belong to
   Historique (M-014); records stays reachable from the records card.
5. Measurements sheet: sectioned list (core measures, body parts) with a "+" per row opening the existing entry
   sheet; row tap opens the detail (`body/[kind]`) inside the sheet's stack. Progress photos stay as a row at the top.
6. Bug seen on the iOS simulator (M-011): the three counters of the header tile render at a few points high (values
   unreadable) while Android shows them at full size. Cause found in M-026: `adjustsFontSizeToFit` is unreliable on iOS.
   Use `fitScale` (`src/components/ui/fit-text.ts`) or a fixed size in `ProfileHeader.tsx`; do not keep the platform's shrink-to-fit.
7. Update `docs/screens/06-profile-stats.md` and `07-body.md`; add ids (`ids.profile.*`, `ids.body.*`).

## Acceptance criteria

- [ ] Layout matches §2 of the parity doc: title, two header buttons, header row, "Tableau de bord" + "+ Widget", cards.
- [ ] Hiding a widget and reordering persist across restart (workflow or store test).
- [ ] Measurements open as a sheet; adding a value from "+" updates the list without closing it.
- [ ] Every string through i18n (FR + EN); ids added.
- [ ] Screen specs updated.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
