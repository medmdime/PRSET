# M-027 · Tab bar: back to the custom bar with our icons, sliding away under the session sheet

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020 (owner request, 2026-10-05, after trying the native bar of M-011: "for the bottom tabs keep it
  as before i prefered the custom one with icones")
- **Spec:** `docs/DESIGN.md` (tab bar), `docs/MOTION.md` §2.1, `docs/ROUTES.md`
- **Estimate:** M

## Goal

The five tabs of M-011 stay (Profil · Historique · Séance · Exercices · Soutenir, Séance first), but the bar that
shows them is ours again: drawn icons, the centre disc for Séance, the fade above the bar. Because the bar is ours, it
can do what the reference does: slide down out of the screen as the session sheet rises.

## Context you need

`git show 0d3ccac^:src/components/navigation/AppTabBar.tsx` (and `TabCenterButton.tsx`, `TabItem.tsx`, `tab-icons.tsx`)
— the bar as it was. `src/app/(tabs)/_layout.tsx`, `src/components/navigation/BannerSlot.tsx` (`TAB_BAR_HEIGHT`,
`useBottomInset`), `src/components/logger/SessionSheet.tsx`, `src/domain/session-sheet.ts`.

## Implementation plan

1. `(tabs)/_layout.tsx`: `Tabs` from `expo-router` with `tabBar={AppTabBar}`; same five groups, same order, same
   initial route, same test ids (`ids.tabs.*`).
2. Restore the bar, the item and the centre disc; icons for the five tabs (history and support are new drawings).
3. The bar translates down with the sheet's `progress` (`docs/MOTION.md` §2: gone after about the first third of the
   travel) and comes back the same way. Rule as a pure function in `src/domain/session-sheet.ts`, with tests.
4. While the sheet is open the tabs stay hidden from assistive technologies and untouchable (M-020).
5. `TAB_BAR_HEIGHT` and `useBottomInset` follow the custom bar on both platforms; Android headers as in M-011.
6. Docs: `docs/DESIGN.md`, `docs/MOTION.md` §2.1, `docs/ROUTES.md`, `docs/STACK.md` if they name the native bar.

## Acceptance criteria

- [x] Five tabs on the custom bar, drawn icons, centre disc; each tab reachable by its test id.
- [x] The bar is off screen while the sheet is full and back when it docks (simulator check in Notes).
- [x] Pure test for the bar's offset.
- [x] Lists clear the bar and the docked session bar on iOS and Android.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- **Android, checked after M-028** (Pixel 9 emulator, API 37; the forgotten-workout dialog had blocked it): the bar
  renders with its five items and the disc, the docked session bar on it; Profil, Historique and Exercices open from
  their items; the sheet opens by tap and by dragging the bar up, docks with the back button, ✕ and by dragging the
  header; the bar is off screen while it is open. With the sheet open, an accessibility-only dump lists the session's
  elements and nothing else. The exercise list scrolled to its end shows its last row whole above the docked bar. Not
  working on Android, as before this ticket: pulling the sheet down from its list (M-034).
- **Android back button, fixed here.** Since M-020 the session content stays mounted while the sheet is docked, and
  its back handler always answered "handled": with a workout in progress the system back button did nothing anywhere
  (seen on an exercise sheet that would not close). It now acts only while the sheet is open and in front; otherwise
  the screen in front gets it. The tabs use `backBehavior="history"`: back goes through the tabs visited, then leaves
  the app, instead of jumping to the first tab of the bar. Checked on the emulator: back on a tab with the session
  docked changes tab; back on the open sheet docks it.
- One development reload happened on the emulator during these checks, with nothing in the log to explain it; it did
  not happen again on the same steps.
- **What was built.** `Tabs` from `expo-router` with `AppTabBar` (restored from before M-011: fade above the bar, items,
  centre disc) for the five tabs of M-011, same order, same first tab (Séance), same ids. New drawings for Historique
  (clock running backwards) and Soutenir (heart). `NativeTabs` and the code that made its layers transparent are gone.
- **With the sheet.** The bar is ours again, so it does what the reference does: it slides down as the sheet rises
  and is gone a third of the way up (`tabBarOffset`, `TAB_BAR_GONE_AT`, 4 tests), on the UI thread. Layers are now
  screens · dim · sheet · bar: the sheet is one tall view passing behind the bar, and the clip of M-020 is deleted
  (one transform per frame less). `TabChrome` in the tab layout renders both; `screenLayout` hides the tab screens
  from assistive technologies while the sheet is open, the bar hides itself.
- **Docked session bar.** The disc rises 13 pt above the bar, into the middle of the docked bar's lower edge. Title
  and time moved from the centre to the left, at the place the header shows them (● where the ✕ is), so the title holds
  still during the cross-fade instead of jumping from the centre.
- **Checked on the iOS simulator** (Maestro, assertions): each tab by its id; sheet opened by tap → no tab id
  reachable; docked by dragging the header, opened by dragging the bar, docked by pulling the list → tabs back; a
  recorded 1.6 s drag shows the bar leaving and returning with the sheet; the last routine of Séance is fully visible
  above the docked bar.
- `LogBox` ignores one more development-only message (React Native reports natively driven values of the tab
  navigator before JavaScript listens): it covered the tab bar with a banner on every launch.
- Seen, not from this ticket: the Exercices "A" header is still an opaque black band (M-016), the Profil counters are
  still tiny (M-013).
- // TODO(device): the feel of the bar's slide at 120 Hz (M-050).
