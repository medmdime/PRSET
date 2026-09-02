# T-002 · UI primitives: Sheet, Toast+Undo, Chip, Segmented, Field, Toggle, Stepper, IconButton, EmptyState, Skeleton, ConfirmDialog

- **Status:** done
- **Epic:** E0 Base
- **Depends on:** T-001
- **Spec:** `specs/11-design-system.md` §11.4 (grid, radii, touch), §11.5 (materials: sheets materialise, scrim pushes background back), §11.6 (component list), §11.7 (springs, interruptible), §11.8 (haptics), §11.10 (a11y, reduced motion); `specs/13-maquettes-logger.md` §13.3 (toast "Série supprimée — Annuler" 5 s), §13.6 (modal)
- **Board:** design-system cards "Boutons", "Saisie", "Sheets & popovers", "Feedback" (`design/ds-manifest.json`, sources `design/ds-components-core.mjs`)
- **Estimate:** L

## Goal

Every later screen is assembled from a small, consistent kit. After this ticket, a developer never
writes a raw `Pressable` with ad-hoc colours: they use `Chip`, `SegmentedControl`, `Field`, `Toggle`,
`Stepper`, `IconButton`, `Sheet`, `Toast`, `EmptyState`, `Skeleton`, `ConfirmDialog` from
`src/components/ui`. All of them read colours from `useTheme()`, sizes from `tokens`, animate with
`spring()` and give haptic feedback on press-down.

## Context you need

- Existing: `src/components/ui/{Text,Button,Card,Screen}.tsx`, `src/theme/{tokens,motion,ThemeProvider}.ts(x)`,
  `src/lib/haptics.ts`. Read them first; copy their style (theme via `useTheme()`, `StyleSheet.create`,
  no hex literals).
- **Foundation = rn-primitives (installed, `docs/STACK.md` §3).** Behaviour and accessibility come from
  `@rn-primitives/*` (headless, unstyled); looks come from tokens + `StyleSheet`. `<PortalHost />` is
  already mounted in `src/app/_layout.tsx`. Mapping for this ticket: `Toggle` → `@rn-primitives/switch`;
  `Chip` (selectable) → `@rn-primitives/toggle` / `toggle-group`; `SegmentedControl` → `@rn-primitives/tabs`
  (List/Trigger) with our sliding thumb; `ConfirmDialog` → `@rn-primitives/alert-dialog`; `Popover`
  (anchored menus for ⋯, set type, timer quick-set — export it too) → `@rn-primitives/popover`;
  `Menu` (⋯ menus) → `@rn-primitives/dropdown-menu`; `Field` → `TextInput` + `@rn-primitives/label`;
  `Stepper` → plain `Pressable`s; `Skeleton`/`EmptyState`/`Toast`/`Sheet` → ours. Read
  `node_modules/@rn-primitives/<name>/dist/index.d.ts` for the exact props (Root/Trigger/Content/…,
  `asChild`, `onOpenChange`). React Native Reusables' component sources are the reference to copy
  from (structure, a11y props), re-styled with tokens — **no NativeWind / Tailwind classes**.
- `@gorhom/bottom-sheet` 5.2 → use `BottomSheetModal` + `BottomSheetModalProvider` (must wrap the app
  in `src/app/_layout.tsx` inside `GestureHandlerRootView`). Reanimated 4.5 / Gesture Handler 2.32.
- Rules: dark register = white veils; a sheet is `c.s2` with hairline `c.line`, top radius
  `radius.sheet` (24), a 36×4 handle in `c.t4`. Modal tasks get a scrim (`rgba(0,0,0,.6)`) and the
  background scales to 0.96 (spec 11.5). Non-modal panels (numeric keyboard, T-015) have **no scrim**.
- Springs: `spring('sheet')` for sheets, `spring('ui')` for toggles/chips. Reduced motion is handled
  by `spring()` (ReduceMotion.System).
- Scope fence: no screens, no business logic. No icons library — icons are inline SVG via
  `react-native-svg` (add `src/components/ui/icons.tsx` with the handful needed here: close, check,
  chevron-down, chevron-right, plus, minus, more-horizontal, trash, search, lock-none).

## Implementation plan

Create each file under `src/components/ui/` and export it from `src/components/ui/index.ts`.

1. `Sheet.tsx` — wraps `BottomSheetModal`.
   ```ts
   export interface SheetProps { snapPoints?: (string|number)[]; /* default ['50%'] */ detached?: boolean; /* default false */ scrim?: boolean; /* default true: modal task */ title?: string; onDismiss?: () => void; children: React.ReactNode; }
   export interface SheetHandle { present(): void; dismiss(): void; }
   export const Sheet = forwardRef<SheetHandle, SheetProps>(…)
   ```
   Background `c.s2` on a `c.bg` base (veil over canvas), handle indicator `c.t4`, `backdropComponent`
   only when `scrim` (use `BottomSheetBackdrop` with `appearsOnIndex={0}`, `disappearsOnIndex={-1}`,
   opacity 0.6). `enablePanDownToClose`, `keyboardBehavior="interactive"`. Also export
   `SheetScrollView` = `BottomSheetScrollView` re-export. Note in the file header: the "background
   pushed back 0.96" effect is applied by the screen (wrap content in `Animated.View` and scale on
   `onChange`), provide the hook `useSheetPushBack(sheetIndexSharedValue)` returning an animated style.
2. `Toast.tsx` + `src/store/toast.ts` — global toast queue (zustand):
   `showToast({ message, action?: { label: string; onPress: () => void }, durationMs = 2500 })`;
   with an action the duration defaults to 5000 (spec 13.3 undo). `<ToastHost/>` rendered once in
   `_layout.tsx` above the navigator: a `Card level={2}` at the bottom (above tab bar: bottom inset +
   88), enters/leaves with `spring('ui')` translateY + opacity, one toast at a time, tap on the action
   dismisses immediately. Accessibility: `accessibilityLiveRegion="polite"`.
3. `Chip.tsx` — `{ label; selected?; onPress?; leading?; size?: 'md'|'sm' }`. Pill radius, height 32
   (sm 28), border hairline `c.line`, selected = `c.primary` background + `ink` text. Selection haptic.
4. `SegmentedControl.tsx` — `{ options: { key: string; label: string }[]; value: string; onChange(key) }`.
   Height 36, track `c.s1`, thumb `c.s2` with hairline `c.edge` at 30 % opacity sliding with
   `spring('ui')` (measure widths with `onLayout`). Used for periods (8S · 3M …), visibility
   (Publique · Abonnés · Privée), Free-vs-Pro is gone.
5. `Field.tsx` — text input wrapper: `{ label?; value; onChangeText; placeholder?; keyboardType?; error?; right?: ReactNode; multiline?; maxLength? }`.
   Background `c.s1`, radius `radius.md`, height 48 (multiline grows), focus border 1 pt `c.edge`,
   placeholder `c.t3`, error text `tone="fail"`. Also export `NumberDisplayField`: a **non-editable**
   pressable field showing a value (or a placeholder in `c.t3`) that the custom keyboard (T-015) drives —
   props `{ value: string | null; placeholder?: string; focused: boolean; onPress: () => void; width?: number; align?: 'center' }`,
   text variant `num`, focused border `c.edge`. SetRow (T-014) uses it for KG/REPS.
6. `Toggle.tsx` — `{ value: boolean; onValueChange; label?; description? }` as a settings row (48 pt),
   uses RN `Switch` with `trackColor={{ true: c.success, false: c.s2 }}`, `thumbColor` white.
7. `Stepper.tsx` — `{ value: number; onChange(n); step; min?; max?; format?(n): string }`. Two 44-pt
   IconButtons (minus/plus) around a `num` text; long-press repeats every 120 ms after 400 ms; each tick
   = `haptics.selection()`.
8. `IconButton.tsx` — `{ icon: React.ReactNode; onPress; label: string (a11y); size?: 44|36; variant?: 'ghost'|'veil' }`
   with press-down scale 0.97 like `Button`.
9. `EmptyState.tsx` — `{ title; body?; cta?: { title; onPress }; illustration?: ReactNode }` centred,
   `title` in `hSm`, body `t3`, primary Button. Default illustration: an empty bar (two plates outline)
   drawn with `react-native-svg` in `c.t4`.
10. `Skeleton.tsx` — `{ width?: number|string; height: number; radius?: number }` veil `c.s1` with a
    slow opacity pulse (`withRepeat(withTiming(…, 900))` — timing is acceptable here: not touchable).
11. `ConfirmDialog.tsx` + `src/store/dialog.ts` — imperative `confirm({ title, body?, confirmLabel, cancelLabel?, destructive?: boolean, secondary?: { label; onPress } }) → Promise<boolean | 'secondary'>`.
    `<DialogHost/>` in `_layout.tsx`: full-screen scrim, a `Card level={2}` centred (width 320), buttons
    stacked: confirm (primary or destructive), optional secondary, cancel ghost. Entrance
    `spring('ui')` scale 0.96→1 + fade. Destructive confirm = `haptics.rigid()`. This is the modal used
    by spec 13.6 (3 buttons) and every "Supprimer".
12. `icons.tsx` — small stroke icons (`stroke={color}`, `strokeWidth 1.8`), 24 px default.
13. Wire hosts + provider in `src/app/_layout.tsx`: `BottomSheetModalProvider` inside
    `GestureHandlerRootView`, `<ToastHost/>` and `<DialogHost/>` after the `Stack`.
14. Add a hidden dev route `src/app/dev/kit.tsx` (only rendered when `__DEV__`) that shows every
    primitive in both registers — used by humans to eyeball the kit. Register it in the root `Stack`.
15. i18n: `common.confirm` ("Confirmer" / "Confirm"), `common.ok`, keep existing `common.cancel`, `common.undo`.

## Acceptance criteria

- [x] All 11 components + `icons.tsx` exist, are exported from `src/components/ui/index.ts`, typed props as above.
- [x] No hex colour in any new file (lint clean); every colour from `useTheme().c`, every radius/space from tokens.
- [x] `Sheet` opens with the material animation (gorhom default spring; configure `animationConfigs` with
       `spring('sheet')` values), closes on pan-down, backdrop only when `scrim`.
- [x] `showToast({ message: 'Série supprimée', action: { label: 'Annuler', onPress } })` shows for 5 s; a toast
       without action for 2.5 s; a new toast replaces the current one.
- [x] `confirm()` resolves `true/false/'secondary'`; while open the background is dimmed; Escape/back gesture
       = cancel (`BackHandler` on Android).
- [x] `Stepper` long-press repeats and every tick fires `haptics.selection()`.
- [x] `NumberDisplayField` shows placeholder in `c.t3` when `value` is null and a focus border when `focused`.
- [x] Every interactive primitive has `accessibilityRole` and a label; touch targets ≥ 44 pt.
- [x] `/dev/kit` renders without errors in both themes (toggle via `useSettings.getState().set({ theme })` buttons on the page).
- [x] `bun run check` passes.

## Out of scope

- Numeric keyboard (non-modal panel) → T-015. Plate calculator sheet → T-017.
- Charts → T-052. Tab bar → T-004. Silhouette → T-043.
- Popover anchored menus: implement as a `Sheet` with `detached` for now; anchored popovers are a
  refinement inside T-014 (set-type selector) if time allows.

## Notes (filled by the implementer)

Implemented all 11 primitives + icons with tokens, springs and haptics. Sheet wraps BottomSheetModal with scrim toggle and handle, Toast queue (5 s with action, 2.5 s without), confirm dialog with BackHandler, Stepper repeat + haptics.selection, NumberDisplayField placeholder t3/focus edge, a11y roles and ≥44 pt targets. Added /dev/kit route with theme toggles, wrapped app in BottomSheetModalProvider + hosts. Added common.confirm i18n (FR/EN) and fixed Switch thumb to white (named color) to keep lint clean. `bun run check` green.

// TODO(visual): eyeball Sheet handle, thumb slide, dialog scale on device.
