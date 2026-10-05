# M-035 · Owner feedback round: toasts, native header buttons, routines, exercises list, session, finish flow

- **Status:** blocked
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020 (owner request, 2026-10-05, taken before the tab tickets)
- **Spec:** `docs/screens/03-logger.md`, `04-routines.md`, `05-exercises.md`, `docs/STACK.md`
- **Estimate:** L

## Goal

One pass over what the owner saw on the phone: see-through toasts and menus, a button inside the iOS 26 glass button
in every header, routine cards that show digits instead of exercises, an Exercises list that rebuilds on every visit,
a session without motion, and a finish flow that opened several summaries or nothing.

## Acceptance criteria

- [x] Toasts go through `sonner-native` behind the unchanged `showToast()`; opaque; one slot (simulator: « Série supprimée »).
- [x] iOS header buttons are native bar items through `headerActions` / `<HeaderActions>`; Android keeps the kit buttons (simulator, iOS: editor, summary, history streak, sheets).
- [x] Routine cards, program page, routine preview and editor show thumbnails and a readable summary; the program page no longer jumps on scroll (simulator).
- [x] Exercises list and picker on FlashList 2; shared index, no rebuild per visit; letter headers have no opaque block (simulator).
- [x] Set rows: validate / un-validate animation, full-row success tint, swipe-to-delete follows the finger, add / delete grow and collapse (simulator: validate, swipe-delete; the motion itself was seen in stills only).
- [x] Rest time: chip per exercise block opening the rest sheet, which now saves; floating rest banner (simulator).
- [x] Numeric keyboard can be dragged away; set-type and RPE menus are opaque with full labels (simulator).
- [x] Docked session bar uses the tab bar's surface, no hairline between them (simulator).
- [x] Finish: « Tout valider » validates then opens one summary; save → routine-update sheet → celebration / detail; closing the detail lands on the tabs; discard works from the ⋯ menu (simulator + `src/workflows/finish-and-discard.test.ts`).
- [x] Silhouette: grey body, visible muscle lines, worked muscles on a red scale (simulator).
- [x] « Séance passée » sheet opens (simulator, from the calendar); kit sheets are opaque on iOS too.
- [x] Screen margin 20 → 16.
- [ ] Android pass of all of the above (not run).
- [x] Exercise media without a white background (owner decision 2026-10-05: workout-guide SVG illustrations, see Notes).
- [ ] Exercise blocks add / remove / reorder motion (M-022, not started).
- [x] `bun run check` passes with 0 warnings.

## Notes

- Blocked on the three open boxes. Android was not launched in this pass: the keyboard drag against the sheet pan, the
  add-set growth (`maxHeight: 0` until `onLayout`), toast layering over `@expo/ui` sheets and the undo tap are the risks.
- Found on the simulator after the parallel work: expo-router wraps the app stack in a `__root` route, so the first
  `useReturnToTabs` never closed the logger modal and the saved workout opened over the summary; it now targets the stack
  holding `(tabs)` (`src/lib/nav-state.ts`, tested) and opens the next screen once the modal has left (450 ms).
  The summary got a compact title (the large one stayed drawn over the content); stat values shrink to one line.
- iOS header items carry no `testID` (react-native-screens reads only the accessibility label): flows select them by label.
- Exercise letters are no longer sticky (FlashList 2 pins them under the transparent iOS header, no offset prop).
- Toast sits at the top: it covers « Terminer » in the session header for its 3–5 s. // TODO(visual): owner to confirm.
- Media: the current GIFs are Gym Visual's, hot-linked from a third-party repository; their terms forbid redistribution
  and PRSET holds no licence. Candidates: RepDB Standard (paid, transparent animated WebP, private CDN only) or
  open-exercise-illustrations (CC0, dark background, two poses). Removing the white offline was tried: holes and halos.
- Media, decided 2026-10-05: the Gym Visual hot-link is gone. The pictures are the open SVG set bryllim/workout-guide
  (CC BY-SA 4.0, poses from Everkinetic), bundled in `assets/exercises` (175 drawings × 3 frames, 6.5 MB, cropped and
  optimised by `scripts/build-media-map.ts`, now the first step of `catalog:build`) and drawn by expo-image with
  `tintColor={c.t1}` on the `s2` / `s1` veils — transparent line art, no white tile, dark and light. 215 / 310 exercises
  are illustrated: the match is strict (same movement and equipment, `source/media-overrides.json` for the reviewed
  cases); the other 95 show the silhouette / initials rather than a wrong picture. Header: frames 1 → 2 → 3 → 2 loop on
  the UI thread, static with reduce motion. Credits: README, `assets/exercises/ATTRIBUTION.md`, licences screen, About tab.
  Verified in code and by rendering every bundled drawing to a contact sheet, not on a device.
  // TODO(visual): thumbnail legibility at 40–44 pt (thin lines), the header loop (frame 2 is drawn with a thicker
  line than frames 1 and 3 upstream), light theme, and an Android release build (SVG assets land in `res/raw`).
- Animation guidance: Software Mansion's agent skill (`software-mansion-labs/skills`, react-native-best-practices).
- Second pass (owner, same day): exercise art is now the bundled workout-guide SVGs (Bryl Lim, after Everkinetic,
  CC BY-SA 4.0; 215 / 310 mapped, the rest fall back to the silhouette), credited in the README, the licences screen and
  under each illustrated exercise. Session sheet: dragged from its top zone only, the list is a plain scroll view; it
  rises from below the screen after layout and slides away on discard. Set check is a rounded box like the cells; the
  record mark is the kit trophy in a `record` token (gold — contradicts H-002 "no warm accent", owner to confirm);
  rest ±15 s write the state before rescheduling the notification; the exercise page CTA is the kit button.
  Seen on the iOS simulator: list and page art, check boxes, rest banner and +15, list scroll, discard.
  // TODO(visual): record badge on a validated row, thumbnail legibility at 40 pt, frame 2 line weight in the loop.
