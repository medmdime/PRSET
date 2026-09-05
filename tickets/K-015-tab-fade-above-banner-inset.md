# K-015 · Tab bar fade runs above the bar; dev banner under the status bar

- **Status:** done
- **Epic:** E16 Device feedback round 3 (2026-09-05)
- **Depends on:** K-014, K-005
- **Estimate:** XS

## Goal

List text was still readable under the tab icons because the fade started at the bar's top edge. The gradient now
begins 40 pt above the bar (transparent → 92 % at the bar's top edge → solid at the bottom). The dev "missing native
modules" banner overlapped the status bar; it now pads by the top safe inset.

## Acceptance criteria

- [x] `grep -c "FADE_ABOVE" src/components/navigation/AppTabBar.tsx` ≥ 3.
- [x] `grep -c "insets.top" src/components/dev/NativeModulesBanner.tsx` = 1.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Implemented by the orchestrator after the simulator pass.
