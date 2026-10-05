# M-026 · Numeric keyboard: no crash on "Suivant", value not cropped, typing replaces

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-020 (owner request, 2026-10-05, taken before the tab tickets: "the keyboard is a bit buggy … when we
  press next also in keyboard we have a crash also the keyboard showing element cropped top as well in text")
- **Spec:** `docs/screens/03-logger.md` §3.4, spec 13 §13.4
- **Estimate:** M

## Goal

Typing a set is the most repeated action of the app. It must not crash, the value being typed must be fully visible,
and the keys must do what a person expects from a field they just tapped.

## Context you need

`src/components/logger/NumericKeyboard.tsx`, `src/store/logger-ui.ts`, `src/domain/keypad.ts`,
`src/components/logger/SetRow.tsx`, `src/store/active-workout.ts` (`queueSetWrite`), `src/monetisation/support/purchases.ts`.

## Implementation plan

1. **Crash.** Reproduce on the simulator, find the cause, fix it at the root, and add a guard so it cannot come back.
2. **Cropped value.** The big value of the stepper row is cut at the top. Give it a line box it fits in.
3. **Typing replaces.** A field that already holds a value behaves like selected text: the first digit replaces the
   value, backspace clears it, − / + still step from it. Rule in `src/domain/keypad.ts`, with tests.
4. **The cell shows what is typed.** The focused cell of the row displays the draft while it is typed, not the value
   saved before.
5. **Last field of a set that is already validated.** The key moves on; it does not un-validate the set.
6. Check the system keyboard too (title, notes): nothing it should show is hidden.

## Acceptance criteria

- [x] Typing a value then "Suivant" / "Valider la série" / dismiss does not raise an error (simulator, with the cause in Notes).
- [x] No `import('react-native')` left in `src/`; a lint rule forbids it.
- [x] The value of the stepper row is entirely visible (screenshot check in Notes).
- [x] Pure tests: first key replaces, backspace clears, decimal and duration cases; workflow tests pass.
- [x] The focused cell shows the draft.
- [x] "Suivant" on the last field of a validated set keeps it validated.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- **The crash.** Reproduced on the iOS simulator: the first value saved in a session (which "Suivant", "Valider" and
  closing the keyboard all do) ran `import('react-native')` in `src/store/active-workout.ts` to register a background
  listener. A lazy import of the whole package evaluates every one of its exports; `PushNotificationIOS` is not in the
  app binary and throws while loading (`new NativeEventEmitter() requires a non-null argument`), which the bundler's
  module loader reports as a **fatal** error — a red screen in development, a crash in a release build. Fix: the store no
  longer loads `react-native`; the listener is `useSaveOnBackground` (`src/hooks/`), mounted at the root. The same lazy
  import was in `monetisation/support/purchases.ts` (`configurePurchases`, run at launch as soon as RevenueCat keys
  exist — it would have crashed production at start-up); it now reads `process.env.EXPO_OS`. A lint rule forbids
  `import('react-native')` (checked: it fires on a probe file).
- **Cropped value.** `type.numXl` is 48 pt glyphs in a 43 pt line box; iOS cuts what is above the box. The stepper
  value is now `numLg` (30 / 34) in the same 48 pt row. The keyboard keeps its height.
- **Typing.** A field that already holds a value behaves like selected text (`applyKey(…, { replace })`,
  `applyDurationKey`, `pristine` in `logger-ui`): tapping "8" and typing "12" gave 812 before — the 820 reps found in
  the test data came from exactly that. The focused cell now shows the draft as it is typed (`draftDisplay`); only the
  focused row subscribes to it.
- **Found while verifying, fixed here.** (1) A value could be drawn at a few points high after its cell lost focus
  ("62,5" unreadable): the platform's shrink-to-fit (`adjustsFontSizeToFit`) is unreliable on iOS. The cells now compute
  their own scale (`fitScale`, `src/components/ui/fit-text.ts`, tested); the keyboard's value and keys do not shrink at
  all (they always fit). (2) The list padded its end by 280 pt while the keyboard is 376 pt, and scrolled the *block*
  into view, not the row: after "Suivant" the next row was behind the keyboard. The padding is the keyboard's height and
  the row that takes the focus is brought to a third of the way down what stays visible (estimate of the row's place in
  its block: 90 + 52 × index).
- **Checked on the iOS simulator** (iPhone 17 Pro, iOS 26.5, Maestro, ids `keyboard-key-*`, `keyboard-value`,
  `keyboard-next` added): type in a filled field → replaced, cell and big value show it whole; "Valider la série"
  validates and moves to the next set; on a validated set the key reads "Suivant", saves the correction and the set
  stays validated; walking four rows with "Suivant" keeps the focused row above the keyboard; no error in the bundler
  log. 21 new tests (keypad rules, fit, journey 12 "typing a set").
- **Not checked.** Android (same code, emulator not run for this ticket). The *system* keyboard (title, notes): the
  simulator would not show its software keyboard, so what it covers was not looked at. // TODO(device): both in M-050.
- Follow-ups written into their tickets: M-013 and M-014 (the same shrink-to-fit defect on the Profil counters and the
  workout-detail tiles), M-024 (`numXl` on the celebration screen is cut the same way), M-031 (row and "Terminer" test
  ids are in the registry but not applied to the views).
