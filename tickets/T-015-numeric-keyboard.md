# T-015 · Custom numeric keyboard 13.4: non-modal sheet, steppers, toolbar, Suivant→✓ focus flow

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-014
- **Spec:** `specs/03-seance-logger.md` §3.5 (big keys, − / + increments configurable, toolbar 🧮 · W/F/D · RPE · Suivant, last field → ✓), `specs/13-maquettes-logger.md` §13.4 (non-modal, no scrim, h ≈ 280, keys 72 × 56 Number 22, toolbar 44, spring 0.8/0.30 catchable, long-press repeat, W/F/D and RPE popovers anchored), `specs/09-reglages.md` › Séance (increment 1 / 1,25 / 2,5 / 5; RPE show/hide), `specs/11-design-system.md` §11.5 (parallel panel, no scrim), §11.8 (tick = selection haptic)
- **Board:** "3.2 Logger" phone with keyboard panel ("W/F/D · RPE · Suivant", "82,5", "−  +", keys 7 8 9 / 4 5 6 / 1 2 3 / , 0 ⌫)
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Tapping KG or REPS slides up PRSET's own keypad: huge keys usable with gloves, − / + steppers with the
user's increment, and a toolbar with the plate calculator, the set type, RPE and "Suivant". "Suivant"
walks KG → REPS → next set; on the last field of a row it turns into a green ✓ that validates the set
without lifting the thumb. The list keeps scrolling behind it: no scrim, no modal.

## Context you need

- `src/store/logger-ui.ts` (T-014): `focusedField { setId, field }`, `setFocus`, `blur`. The keyboard is
  visible iff `focusedField != null`. Store actions: `updateSet`, `toggleSet` (T-010). Settings:
  `weightIncrement`, `weightUnit`, `showRpe`.
- Value editing model: the keyboard edits a **draft string** (`draft` in logger-ui: `'82,5'`), commits to the
  store on every keystroke (`updateSet` with `unitToKg(parseFloat(draft.replace(',', '.')))`) — persistence on
  every interaction (spec 03.2). Decimal separator follows the locale for display; always parse both `,` and `.`.
  Reps / duration fields: integers (no comma key for reps; duration uses the mm:ss entry below).
- Field order for "Suivant": from `columnsFor(measureType)` (T-012) — `weight_reps`: weight → reps; `reps`/`assisted`:
  weight (optional) → reps; `duration`: duration; `cardio`: distance → duration. After the last field of a row:
  the key becomes ✓ (green `success` bg, `ink` glyph); pressing it = `toggleSet(setId, committedPlaceholders)` then
  focus moves to the **first field of the next set** (create none; if there is no next set, `blur()`).
- Panel: **not** a gorhom sheet (no scrim, must not steal touches from the list). Implement as a bottom
  `Animated.View` (height ≈ 280 + bottom inset) inside the logger route, translateY animated with
  `spring('sheet')`, draggable down with a `Pan` gesture on the handle to dismiss (catchable mid-flight: the
  gesture starts from the current animated value). The FlatList `contentContainerStyle.paddingBottom` grows
  by the panel height while open, and the focused row scrolls into view (`scrollToIndex`/`scrollToOffset`).
- Duration entry (`duration`/`cardio` TEMPS): the same keypad enters digits right-to-left as `m:ss`
  (typing 1,3,0 → 1:30); store `durationS`. Distance (KM): decimal, stored in metres.
- Scope fence: plate calculator content → T-017 (the 🧮 key just calls `openPlateCalculator(setId)` in a
  bridge store, no-op until T-017). RPE popover: implement here (moved from T-014's temporary sheet).
  W/F/D: reuse T-014's `SetTypePopover` anchored to the toolbar button (as a `Sheet detached` if anchoring is
  not implemented).

## Implementation plan

1. `src/store/logger-ui.ts` — add `draft: string`, `setDraft`, `nextField()`, `prevField()`; `focus(field)` also
   initialises `draft` from the current value (empty when null so the placeholder stays visible until typing).
2. `src/domain/keypad.ts` (pure, tested): `applyKey(draft, key, { decimal: boolean; maxDecimals: 2 })` for keys
   `'0'..'9' | ',' | 'back'`; `stepValue(current, step, dir)` using `roundToStep`; `parseDraft(draft)`;
   `durationFromDigits(digits)` and `digitsFromDuration(s)`; `nextFocus(columns, current)` → next field or `'validate'`.
3. `src/components/logger/NumericKeyboard.tsx`:
   - Toolbar h 44: `IconButton` 🧮 (plate icon, only on weight fields of bar exercises? No — always available on
     weight fields), `Chip` "W/F/D" (opens `SetTypePopover`), `Chip` "RPE" (only when `settings.showRpe`; opens
     the RPE row popover 6→10 step 0.5, writes `updateSet({ rpe })`), spacer, `Button` sm "Suivant" (`common.next`)
     that becomes ✓ (`variant="success"`) on the last field.
   - Stepper row: `−` (56×56) · value display `numLg` tabular (draft or placeholder in `t3`) · `+`. Step =
     `settings.weightIncrement` for weight fields (in the user's unit), 1 for reps, 5 s for duration, 0.1 km for
     distance. Long-press: repeat every 120 ms after 400 ms; each tick `haptics.selection()`.
   - Keys grid 3 × 4, each 72 × 56 (flex to width), `num` 22 pt: 7 8 9 / 4 5 6 / 1 2 3 / `,` 0 ⌫. `,` disabled
     for integer fields. Key press: `haptics.selection()` at press-down, `applyKey` → `setDraft` → `updateSet`.
   - Handle 36×4 at top; drag down dismisses (`blur()`), catchable.
   - Background `c.s2` on `c.bg`, top hairline `c.line`, top radius 24, **no scrim**.
4. Mount `<NumericKeyboard/>` in `src/app/logger/index.tsx` (absolute bottom, above the tab bar area — the
   logger is full-screen so bottom = inset). Remove the temporary field sheet from T-014.
5. Focus flow: `SetRow` fields call `setFocus({ setId, field })`; the keyboard's "Suivant" calls `nextFocus`;
   after ✓ on the last set of a block, `blur()`; tapping outside the keyboard on the list does **not** blur
   (parallel panel) — only the handle drag, ✕ of the row focus (tap the focused field again), or scrolling
   > 200 pt. Android hardware back closes the keyboard first.
6. Scroll-into-view: on focus change, ensure the row is visible above the panel (measure row y via `onLayout`
   registry in `SetTable`).
7. i18n: `keyboard.next` reuse `common.next`, `keyboard.plates` "Plaques", `keyboard.rpeTitle` "RPE de la série",
   `keyboard.a11yKey` "Touche {{key}}". EN.

## Acceptance criteria

- [x] Tapping KG opens the panel with a spring; the list stays scrollable and tappable (no scrim); dragging the handle down closes it and can be reversed mid-gesture.
- [x] Keys are ≥ 72 × 56, every key press ticks (selection haptic) at press-down; typing "8","2",",","5" shows 82,5 and the set's weight is saved as 82.5 kg immediately (lb unit converts).
- [x] − / + use the increment setting (2,5 by default); long-press repeats with haptic ticks; stepping from an empty field starts from the placeholder value.
- [x] "Suivant" moves KG → REPS → next set; on the last field it becomes a green ✓ that validates the set and focuses the next set's first field; on the last set it closes the panel.
- [x] W/F/D and RPE open from the toolbar and write to the set; RPE hidden when the setting is off.
- [x] Duration fields accept right-to-left `m:ss` entry; distance accepts decimals and stores metres.
- [x] Focused row is scrolled into view above the panel. Android back closes the panel before leaving.
- [x] `keypad.ts` helpers tested (applyKey edge cases: leading zeros, second comma ignored, max 2 decimals, backspace on empty).
- [x] `bun run check` passes.

## Out of scope

- Plate calculator sheet → T-017 (🧮 calls the bridge). Rest timer → T-016.
- System keyboard for text fields (title, notes) stays native.

## Notes (filled by the implementer)

Implemented `logger-ui` draft + `nextField`/`prevField`, `keypad.ts` helpers with tests, `NumericKeyboard` 280h non-modal panel with handle pan, toolbar 44 with 🧮/WFD/RPE/Suivant→✓, stepper 56 with long-press 120ms/400ms, 72×56 keys, commit on every keystroke with unit conversion, duration m:ss right-to-left, distance km, scroll-into-view, Android back handling, SetRow dynamic measure handling, i18n `keyboard.rpeTitle`/`a11yKey`.


