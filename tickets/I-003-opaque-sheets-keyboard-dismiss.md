# I-003 · Sheets are opaque design surfaces; the keyboard goes down easily

- **Status:** doing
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

- [ ] `grep -n "backgroundComponent\|handleIndicatorStyle" src/components/ui/Sheet.tsx | wc -l` ≥ 2.
- [ ] `grep -c "keyboardDismissMode" src/components/ui/Screen.tsx src/components/ui/Sheet.tsx | awk -F: '{s+=$2} END {print s}'` ≥ 2.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
