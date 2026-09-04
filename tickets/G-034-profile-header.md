# G-034 · Profile header to spec (3 counters, streak chip, avatar, share text, in-app browser, icon gear, shortcut tone)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/06-profile-stats.md` lines 25-60
- **Estimate:** S

## Goal

Make the profile header match the spec. Keep the 2×2 shortcut grid from F-012 (do not turn it into chips). Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/profile/ProfileHeader.tsx`, `src/components/profile/Shortcuts.tsx`, `src/app/(tabs)/profile.tsx`, `src/components/home/StreakBadge.tsx` (reuse), `src/domain/calc.ts` (`formatWeight`, `formatDurationHuman`), `expo-web-browser`, i18n `profile.counters.*`, `profile.shareText`, `profile.edit.changePhoto`.

## Implementation plan

1. Counters `Card`: three columns Séances · Volume total · Durée moyenne (`numLg` + `micro t3` labels `profile.counters.workouts/volume/avgDuration`), volume `formatWeight(…, { tonnes: true, locale })`, average `formatDurationHuman(durationS / workouts)`; only the Séances column pushes `/profile/history`.
2. Streak: render `<StreakBadge />` on the header row, hidden when the streak is 0; remove the `· {{streakWeeks}}` concatenation from the username line.
3. Avatar 64 inside a `Pressable` (`accessibilityLabel` `profile.edit.changePhoto`) pushing `/profile/edit`.
4. Share text interpolates `{{volume}}` (`profile.shareText` FR+EN updated) with the tonnes value.
5. The bio link opens `WebBrowser.openBrowserAsync(url)`.
6. `(tabs)/profile.tsx`: the gear is `IconButton icon="settings" size 44` (a11y `profile.settings`), no emoji.
7. `Shortcuts.tsx`: label tone `t1` (not the disabled `t5`).

## Acceptance criteria

- [x] `grep -n "⚙" src/app/\(tabs\)/profile.tsx` → 0; `grep -n "tone=\"t5\"" src/components/profile/Shortcuts.tsx` → 0.
- [x] `grep -n "profile.counters.volume\|profile.counters.avgDuration\|StreakBadge\|openBrowserAsync" src/components/profile/ProfileHeader.tsx` ≥ 4.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Header now shows 3 counters (Séances pushes /profile/history; volume via formatWeight tonnes, avg via formatDurationHuman), StreakBadge gated on streak > 0, avatar 64 → /profile/edit, bio link via WebBrowser.openBrowserAsync, shareText carries {{volume}}, gear is IconButton settings 44, shortcut labels use tone t1. No new pure logic (inline avg + existing tested domain fns), so no new test needed.
// TODO(visual): eyeball the header on device — 3-column counters fit at 390pt, avatar 64 + streak chip row wrapping with long names, tonnes volume string not truncating.
