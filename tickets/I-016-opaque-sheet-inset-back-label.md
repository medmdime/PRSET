# I-016 · Sheets fully opaque (handle zone too), bottom inset without the tab bar on pushed screens, back label

- **Status:** doing
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** I-001, I-003, I-009
- **Spec:** `docs/DESIGN.md` (surfaces), https://docs.expo.dev/versions/latest/sdk/ui/drop-in-replacements/bottomsheet/
- **Estimate:** S

## Goal

Three things the tester still sees after I-003 / I-009: (1) the sheet's top band (grabber zone and corners) is
still the system material — the content behind shows through above the title — because the native drop-in
ignores `backgroundComponent` / `backgroundStyle` on iOS and only the content wrapper is `s2`; (2) screens pushed
on the root stack (routine detail, settings pages, exercise modal) reserve the tab-bar height at the bottom
although no tab bar is there, so their floating CTA hovers ~80 pt too high; (3) the native back button's
accessibility label is the raw route name ("(tabs)").

## Context you need

`src/components/ui/Sheet.tsx` (I-003 state), `src/components/navigation/BannerSlot.tsx` (`useBottomInset`), `src/app/(tabs)/_layout.tsx`,
`src/app/_layout.tsx` (root `screenOptions`), `src/components/ui/Screen.tsx` (read only — it consumes `useBottomInset`),
`src/app/routine/[id].tsx` (floating CTA), `node_modules/@expo/ui/build/community/bottom-sheet/types.d.ts`.

## Implementation plan

1. `Sheet`: the opaque `s2` wrapper covers the whole sheet — extend the content wrapper over the native grabber
   zone (negative top margin equal to the handle area, measured with `onLayout` of the sheet or the documented
   handle height) with the top corners rounded `radius.sheet` and draw our own 36 × 4 grabber in `c.t4` inside it;
   if the native grabber cannot be covered, hide it (`handleComponent={null}` / the documented prop) and say so in Notes.
2. `useBottomInset()`: a `TabBarPresenceContext` (boolean) provided by `src/app/(tabs)/_layout.tsx`; outside it the
   hook returns `insets.bottom + bannerHeight` only (the floating mini workout card from I-001 counts as banner
   height when it is mounted there). Pushed screens' CTAs and `Screen` paddings follow automatically.
3. Root and nested stacks: `headerBackTitle: t('common.back')` in `screenOptions` (display mode stays `minimal`, so
   nothing is drawn, but VoiceOver reads « Retour » instead of the route name).

## Acceptance criteria

- [ ] `grep -n "TabBarPresence" src/components/navigation/BannerSlot.tsx "src/app/(tabs)/_layout.tsx" | wc -l` ≥ 2.
- [ ] `grep -rn "headerBackTitle" src/app --include=_layout.tsx | wc -l` ≥ 1.
- [ ] `grep -n "grabber\|handleComponent" src/components/ui/Sheet.tsx | wc -l` ≥ 1.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

-
