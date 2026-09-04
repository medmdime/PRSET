# I-003 · Sheets are opaque design surfaces; the keyboard goes down easily

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** H-012
- **Spec:** `docs/DESIGN.md` (surfaces `s2`, hairline `line`), https://docs.expo.dev/versions/latest/sdk/ui/drop-in-replacements/bottomsheet/
- **Estimate:** S

## Goal

On the phone the bottom sheets are see-through: the drop-in ignores `backgroundStyle` on iOS ("iOS uses a
system-provided backdrop", `types.d.ts` line ~250) and shows the system material. Sheets must be the design's
opaque `s2` surface with the hairline, in both themes. Separately the keyboard is hard to dismiss: dragging the
content or tapping outside a field must close it, on screens and inside sheets.

## Context you need

`src/components/ui/Sheet.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/Screen.tsx` (only the ScrollView props —
do not touch its inset/glow logic), `node_modules/@expo/ui/build/community/bottom-sheet/types.d.ts`
(`backgroundComponent`, `handleIndicatorStyle`, `keyboardBehavior`/`keyboardBlurBehavior` if present).

## Implementation plan

1. `Sheet`: pass `backgroundComponent` = a `View` filling the sheet with `backgroundColor: c.s2`, top radius
   `radius.sheet`, hairline border `c.line`; `handleIndicatorStyle` uses `c.t4`. Verify the prop exists in the
   installed types; if the drop-in does not render it on iOS, wrap the children in an opaque `View` with the same
   style instead and say so in Notes.
2. Keyboard: `Screen` ScrollViews get `keyboardDismissMode="interactive"` (iOS) / `"on-drag"` (Android) and keep
   `keyboardShouldPersistTaps="handled"`; `SheetScrollView` the same. `Field` defaults `returnKeyType="done"` and
   `blurOnSubmit`; multiline fields get `inputAccessory`-free behaviour (drag dismiss is enough).
3. A tap on the sheet's empty area dismisses the keyboard: wrap the `Sheet` content in a `Pressable`
   (`onPress={Keyboard.dismiss}`, `accessible={false}`) that does not swallow child presses.

## Acceptance criteria

- [x] `grep -n "backgroundComponent\|handleIndicatorStyle" src/components/ui/Sheet.tsx | wc -l` ≥ 2.
- [x] `grep -c "keyboardDismissMode" src/components/ui/Screen.tsx src/components/ui/Sheet.tsx | awk -F: '{s+=$2} END {print s}'` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- The installed drop-in documents `backgroundComponent` and `handleIndicatorStyle` as no-ops on native, so the real opaque surface is the `BottomSheetView` wrapper in `s2` (+ `backgroundStyle` colour, which iOS does apply); `backgroundComponent`/`handleIndicatorStyle` (handle 36×4 `t4`) are still passed for web/compat.
- Drag-dismiss is `interactive` on iOS / `on-drag` on Android on both `Screen` scrolls and `SheetScrollView`; single-line `Field`s default to done+blur, multiline keeps newline with no accessory, and a tap on sheet empty area dismisses via `Pressable`.
- // TODO(visual): on a real iPhone check the sheet is fully opaque `s2` with hairline in both themes, and flick/drag + empty-area tap dismiss the keyboard in a sheet with a field.
