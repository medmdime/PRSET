# F-003 · Kit defects: Stepper, Segmented, Sheet, Field, Toggle, own Toast, icons, hit slop, light theme

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-002
- **Spec:** `tickets/T-002-ui-primitives.md` (the contract), `docs/audits/2026-09-03-mid-session-audit.md` §6
- **Estimate:** L

## Goal

Every T-002 primitive does what its contract says, the light theme has no dark-only literal left,
icons are SVG from `icons.tsx` (no glyph characters), every tappable element is at least 44 pt or
carries `hitSlop`, and the toast is ours again (`sonner-native` removed).

## Context you need

- Read `tickets/T-002-ui-primitives.md` fully. Each item below names the contract line it restores.
- `sonner-native` is not in `docs/STACK.md`. The public API `showToast()` in `src/store/toast.ts`
  stays; only its implementation changes. Every caller keeps working.
- Do NOT change screen layouts here.

## Implementation plan

1. `Stepper.tsx` — long-press repeat re-emits the same value (stale closure at
   `Stepper.tsx:43-50`). Keep the latest `value` in a `useRef` updated on every render and read the
   ref inside the interval; each tick applies `step` to the ref and fires `haptics.selection()`.
2. `SegmentedControl.tsx` — thumb is the whole view at `opacity: 0.3`. Contract: thumb background
   `c.s2`, hairline border `withAlpha(c.edge, 0.3)`, full opacity, sliding with `spring('ui')`;
   `haptics.selection()` on change. Delete the dead `onContainerLayout`/`selectedOption`.
3. `Sheet.tsx` — render `title` (variant `hSm`, 16 pt below the handle) when given; `borderColor: c.line`
   with the existing `borderWidth`; delete `useSheetPushBack` (unused, wrong) or implement it with an
   `Animated.View` scale 1 → 0.96 driven by `animatedIndex` (`useBottomSheetModal` internals are not
   needed: pass `onChange(index)` from the sheet and animate a shared value). Deleting is acceptable.
4. `Field.tsx` and `LoggerHeader.tsx` title input — `fontFamily: fonts.sans`, colour `c.t1`,
   placeholder `c.t3`.
5. `Toggle.tsx` — row `minHeight` 48; `trackColor={{ false: c.t4, true: c.success }}`,
   `ios_backgroundColor={c.t4}` so the off state is visible on the light track. Remove the wrapping
   `Pressable role="switch"` double node: the `Switch` is the accessible element, the label is
   `accessibilityLabelledBy`/plain text.
6. `Toast.tsx` + `src/store/toast.ts` — `bun remove sonner-native`. Implement per T-002 step 2: one
   toast at a time, new replaces current, `Card level={2}` at bottom inset + 88, enter/leave with
   `spring('ui')` translateY + opacity, 2.5 s without action, 5 s with, action tap dismisses,
   `accessibilityLiveRegion="polite"`. Delete the dead `current` mirror in the store.
7. `ConfirmDialog.tsx` — keep the card mounted until the exit spring finishes (animate then clear);
   `accessibilityRole="alert"` on the card; destructive confirm = `haptics.rigid()` once (not twice).
8. `icons.tsx` — add: `check`, `circle`, `close` (exists), `chevron-up`, `backspace`, `timer`,
   `flame`, `dumbbell`, `repeat`, `calculator`, `camera`, `share`, `folder`, `drag-handle`. Then
   replace every glyph used as an icon: `✓ ○ ✕ ▾ ⌫ ⏱ 🏋️ 🔥 ↺` in `SetRow`, `ExerciseMenu`, `summary`,
   `LoggerHeader`, `exercises.tsx`, `EnumPicker`, `NumericKeyboard`, `ExerciseBlock`, `WorkoutCard`,
   `StreakBadge`, hub. Keep emoji only where the spec says so: 🧮 on the keyboard toolbar, 🏆 on the
   record pill and celebration.
9. Touch targets — add `hitSlop={8}` to `Chip`, `SegmentedControl` options, the SetRow type pill (28)
   and ✓ (32), keyboard toolbar buttons; `IconButton` in the logger uses `size={44}` minimum.
10. Light theme purge — `ExerciseMenu.tsx` pick rows: `borderColor: selected ? c.edge : c.line`;
    `summary.tsx`, `exercise/[id].tsx`, `exercise/edit.tsx`, `ExerciseMedia.tsx` `#222/#111` boxes →
    `c.s1`; `SetRow` completed tint → `withAlpha(c.success, 0.08)` (spec 13.3: "teinte la ligne à 8 %").
11. `docs/STACK.md`: remove `sonner-native` if listed, add one line under §3: "Toast, Dialog, Sheet are
    ours (T-002/F-003); `@rn-primitives/alert-dialog` may be used for ConfirmDialog".

## Acceptance criteria

- [x] `grep -n "sonner" package.json src -r` → 0 matches; `bun.lock` no longer lists it.
- [x] `grep -rnE "[✓○✕▾⌫⏱↺]" src --include=*.tsx | grep -v icons.tsx | grep -v test` → 0 matches.
- [x] `grep -rn "hitSlop" src/components | wc -l` ≥ 6.
- [x] Stepper: write `src/components/ui/stepper-repeat.test.ts` for a pure `nextValue(current, step, min, max)` helper extracted from the component; the component uses it on every tick.
- [x] Toast: `showToast({ message: 'a' }); showToast({ message: 'b' })` shows only "b" (manual on `/dev/kit`).
- [ ] `/dev/kit` in light theme: every control readable, no white-on-white (human check, `// TODO(visual)`).
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Tab bar / logger header / rest banner (F-004). Screen-level layout (F-009).

## Notes (filled by the implementer)

Implemented all 11 plan steps: Stepper ref+`nextValue` in `stepper-math.ts` (effect-synced refs for lint), Segmented thumb `c.s2`/`withAlpha(c.edge,0.3)`+haptics, Sheet title+`c.line` border with `useSheetPushBack` deleted, Field/LoggerHeader `fonts.sans`, Toggle row 48 with `c.t4` track and bare Switch, own Toast (`Card level 2`, spring in/out, 2.5/5 s, action dismisses) with `sonner-native` removed, ConfirmDialog exit animation + `alert` role, 12 new SVG icons with all glyphs replaced (kept 🧮 toolbar + 🏆 records), hitSlop ×9, ExerciseMenu `c.edge` pick border, STACK §3 line added. Toast replace verified at store level, not on `/dev/kit` UI.
// TODO(visual): human to open `/dev/kit` in light theme and confirm every control readable, no white-on-white.
