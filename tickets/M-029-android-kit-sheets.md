# M-029 · Android: the kit bottom sheet has no surface and sits at the top of the screen

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-012 (found on the Android emulator while checking M-028, 2026-10-05)
- **Spec:** `docs/DESIGN.md` (sheets), `docs/STACK.md` (bottom sheet drop-in)
- **Estimate:** M

## Goal

`src/components/ui/Sheet.tsx` (the `@expo/ui` bottom-sheet drop-in) is used by about forty sheets (38 files): plate calculator,
rest quick-set, notes, start time, forgotten workout, measurement entry… On Android it draws its content with **no
background**, starting at the **top** of the screen, over whatever is behind (seen on "Start time" and "Forgotten
workout?": the title lands on the session header, the buttons on the list). On iOS it is a normal sheet.

## Context you need

`src/components/ui/Sheet.tsx` (read the comments: on native the drop-in ignores `backgroundComponent` and
`handleComponent`; the opaque surface is the `BottomSheetView` wrapper), the drop-in's Android source under
`node_modules/@expo/ui/src/community/bottom-sheet/`, and the Compose `ModalBottomSheet` it wraps.

## Implementation plan

1. Reproduce on the emulator with the smallest sheet; read the drop-in's Android implementation to see what it does
   with `snapPoints`, `backgroundStyle` and the content wrapper.
2. Fix in the kit component only (no call site changes): an opaque `s2` surface with the top radius, anchored at the
   bottom, at the requested height.
3. If the drop-in cannot do it on Android, say so in Notes and use the documented fallback of `docs/STACK.md` — do
   not add a library that is not listed there.
4. Check three sheets of different sizes on Android and that iOS is unchanged.

## Acceptance criteria

- [ ] Android emulator: a kit sheet has an opaque surface, sits at the bottom, and its content does not overlap the
      screen behind (three sheets, screenshots described in Notes).
- [ ] iOS simulator: the same three sheets unchanged.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
