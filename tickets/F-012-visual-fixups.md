# F-012 · Visual fix-ups from the simulator pass (profile, dashboard, exercises, charts)

- **Status:** doing
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** T-054, T-056, T-061, T-111
- **Spec:** `docs/DESIGN.md` §"Board values (2026-09-03)", `docs/screens/06-profile-stats.md`, `docs/screens/05-exercises.md`
- **Estimate:** S

## Goal

Close the visual defects the tester saw on the simulator after the feature wave. Each item is
independent; do them all.

## Implementation plan

1. `src/components/profile/Shortcuts.tsx` — the four tiles wrap their labels mid-word ("Calendri er",
   "Historiq ue de…"). Use a 2 × 2 grid (two rows of two tiles), label `caption` with
   `numberOfLines={2}` and normal word wrapping, and replace the emoji (📅 🗂 📏 🏆) with icons from
   `src/components/ui/icons.tsx` (`calendar`, `folder`, `ruler`, `trophy`; add the missing ones as
   24-pt stroke icons).
2. `src/app/(tabs)/profile.tsx` / `ProfileHeader.tsx` — the gear icon is rendered twice (screen
   accessory and inline row). Keep only the `Screen` accessory.
3. `src/components/exercises/ExerciseRow.tsx` — outside the picker (exercises tab), rows show an empty
   selection square on the right. Render the square only when the row is in selection mode
   (`selectable` prop); the tab shows a chevron-right icon instead.
4. `src/components/dashboard/*` — card reorder uses ↑/↓ buttons. Use the `DragList` from F-006
   (long-press drag, `spring('reorder')`) and keep the eye toggle; persist order as today.
5. `src/components/charts/BarChart.tsx` — verify the goal label background from F-011 also applies
   on the dashboard "Séances par semaine" card (label right-aligned above the dotted line, `c.bg` pill).
6. Temporary mounts left by tickets on the Profil tab (`GoogleAccountCard` from T-080, `DataRows`
   from T-072): move them to their final home in Réglages (`src/app/settings/backup.tsx` and
   `src/app/settings/data.tsx`), remove them from the profile screen.
7. Run every `// TODO(visual)` that can be reasoned from code for T-053 … T-111 and list in Notes the
   ones still needing a device.

## Acceptance criteria

- [ ] `grep -nE "📅|🗂|📏|🏆" src/components/profile/Shortcuts.tsx` → 0 matches.
- [ ] `grep -c "gear\|settings" src/app/\(tabs\)/profile.tsx` shows one settings entry point.
- [ ] `grep -n "GoogleAccountCard\|DataRows" src/app/\(tabs\)/profile.tsx` → 0 matches; both render under `src/app/settings/`.
- [ ] `grep -n "DragList" src/components/dashboard/*.tsx` ≥ 1 match.
- [ ] `bun run check` passes with 0 warnings.

## Out of scope

- Anything that needs a device: list it in Notes.

## Notes (filled by the implementer)

-
