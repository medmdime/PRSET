# H-019 · Polish fix-ups from the tester's E13 pass (accent, header blur, i18n boot, sheet dismiss)

- **Status:** done
- **Epic:** E13 Polish before the device test (2026-09-04, afternoon)
- **Depends on:** H-002, H-012, H-013
- **Spec:** `docs/DESIGN.md` §"Board values", `docs/screens/*`
- **Estimate:** S

## Goal

Close what the tester found on the simulator after the E13 merges: the H-002 branch never ran
(OpenCode died on "database is locked" and the empty branch was merged), the native headers log an
RNScreens warning on every screen, i18n initialises after the first render (NO_I18NEXT_INSTANCE
banner), and the shared sheet fires its dismiss callback twice.

## Implementation plan

1. H-002 as written: `nav` = `t1` in both palettes, `GOLD` deleted, done-screen disc / celebration
   disc / PR badge / confetti become ink-paper (`GoldDisc` keeps its name, gains `onDark`).
2. `src/components/navigation/native-header.ts`: `headerBlur(scheme)` returns `headerBlurEffect`
   only below iOS 26 (iOS 26 draws the scroll-edge effect itself; RNScreens 4.26 warns when both
   are set). All nine stacks use it.
3. `src/app/_layout.tsx`: `initI18n(useSettings.getState().language)` at module load so the root
   stack's `t()` titles have an instance on the first render; the effect keeps handling switches.
4. `src/components/ui/Sheet.tsx`: `onDismiss` wired once (`onDismiss` is an alias of `onClose` in
   the drop-in).
5. `ExerciseMenu`: saving a note or a bar weight closes the menu too (sub-sheet first, host 250 ms
   later) instead of dropping the user back on the ⋯ menu.

## Acceptance criteria

- [x] `grep -rn "GOLD\|#D9C58B\|#8A6D1F" src` → 0 (the 15 kg plate colour `#F2B92C` is a standard, kept).
- [x] `grep -rn "headerBlurEffect:" src/app` → 0; `grep -rn "headerBlur(scheme)" src/app | wc -l` = 9.
- [x] `grep -n "^initI18n(" src/app/_layout.tsx` = 1.
- [x] `grep -c "onDismiss={onDismiss}" src/components/ui/Sheet.tsx` = 0.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator (Claude) after the simulator pass, not by an OpenCode worker: H-002's run had died on OpenCode's "database is locked" at start and the merge loop had merged its empty branch — the loop now refuses branches with no code diff.
- `GoldDisc` keeps its export name (two call sites); the celebration passes `onDark` because its ground is always black (T-111).
- `headerBlur()` keys on `Platform.Version` ≥ 26: verified on the iOS 26.4 simulator that the RNScreens warning is gone; the blur path below 26 is unchanged from H-013.
- // TODO(visual): on an iOS 18 device confirm the transparent header still reads as chrome (blur path).
