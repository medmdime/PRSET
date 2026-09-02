# T-004 · Tab bar chrome: blur, raised centre Séance item, icons, banner slot

- **Status:** done
- **Epic:** E0 Base
- **Depends on:** T-001
- **Spec:** `specs/00-vision-navigation.md` §5 (5 tabs, persistent banner above the tab bar, one stack per tab), `specs/11-design-system.md` §11.5 (translucent chrome, 1 px light top edge, no permanent hard line), §11.6 (tab bar 5 items, centre item raised), §11.10 (reduce transparency → opaque chrome)
- **Board:** bottom of every phone mock ("Accueil · Routines · ◉ · Exercices · Profil"); design-system card "Navigation" (`design/ds-components-core.mjs`, search `Tab bar`)
- **Estimate:** M

## Goal

The tab bar looks and behaves like the board: a translucent blurred bar the content scrolls under,
five items, the centre "Séance" item raised in a filled circle (white on black), the active tab tinted
Warm Sand. A fixed slot sits above the bar where the minimised-workout banner (T-018) will live, so
adding the banner never shifts the tabs.

## Context you need

- `src/app/(tabs)/_layout.tsx` and `tab-icon.tsx` exist with placeholder icons and a plain bar.
- Tokens: `c.chrome` (blurred bar tint), `c.line` (hairline), `c.nav` (active tab ONLY), `c.t3`
  (inactive), `c.primary`/`c.ink` for the raised centre button. `expo-blur` 57 → `BlurView`
  (`intensity`, `tint="dark"|"light"`). On Android, `BlurView` needs `experimentalBlurMethod="dimezisBlurView"`
  or fall back to an opaque `c.bg` at 92 % — acceptable.
- `AccessibilityInfo.isReduceTransparencyEnabled()` (iOS) → render an opaque bar (`c.bg`).
- Expo Router `Tabs` accepts `tabBar={(props) => <AppTabBar {...props} />}` (custom bar receiving
  `state`, `descriptors`, `navigation`).
- The persistent banner (T-018) needs: `src/components/navigation/BannerSlot.tsx` rendering
  `children` above the bar, and a shared constant `TAB_BAR_HEIGHT` so screens pad their bottom.
- Scope fence: no gesture, no workout logic. Icons are final line icons (inline SVG), not an icon font.

## Implementation plan

1. `src/components/navigation/AppTabBar.tsx` — custom tab bar:
   - Container absolute bottom, height `TAB_BAR_HEIGHT = 56 + insets.bottom`, `BlurView` background
     (`tint` from `scheme`, `intensity 40`) overlaid with `c.chrome`; top hairline `c.line`; plus a
     1-pt top highlight `rgba(255,255,255,0.06)` in dark only (the "light catching the material").
   - Five items from `state.routes` in order index · routines · workout · exercises · profile. Each item
     = icon 24 + label `micro` (11 caps) below; active colour `c.nav`, inactive `c.t3`. Press-down
     scale 0.94 with `spring('ui')`, `haptics.selection()` on change.
   - Centre item ("workout"): a 56-pt circle `c.primary` with the bar icon in `c.ink`, raised by 14 pt
     above the bar (translateY −14), no label; when active, ring 2 pt `c.nav`.
   - `accessibilityRole="tab"`, `accessibilityState={{ selected }}`, label = tab title.
2. `src/components/navigation/tab-icons.tsx` — move icons from `tab-icon.tsx`, refine: home (house),
   routines (clipboard/list), workout (loaded bar: bar line + two plates each side), exercises (book/list),
   profile (person). 1.8 stroke, `strokeLinecap round`. Delete `src/app/(tabs)/tab-icon.tsx`.
3. `src/components/navigation/BannerSlot.tsx` + `src/store/ui.ts` (`bannerHeight: number`, set by T-018):
   `<BannerSlot>` is rendered by the tab layout **above** the bar; height 0 until T-018 mounts a banner.
   Export `useBottomInset()` = `TAB_BAR_HEIGHT + bannerHeight` for lists' `contentContainerStyle.paddingBottom`.
4. Update `src/app/(tabs)/_layout.tsx`: `tabBar={(p) => <AppTabBar {...p} />}`, keep `headerShown:false`,
   `sceneStyle` bg, `lazy: true`. Wrap in a `View` with `BannerSlot` positioned at `bottom: TAB_BAR_HEIGHT`.
5. Update `src/components/ui/Screen.tsx`: bottom padding uses `useBottomInset() + space.xl` instead of the
   hard-coded 120.
6. Reduce-transparency: `useReduceTransparency()` hook in `src/lib/a11y.ts` (subscribe to
   `AccessibilityInfo` `reduceTransparencyChanged`); when true render `c.bg` instead of `BlurView`.
7. Light register: `tint="light"`, chrome `c.chrome` (white 72 %), centre circle `c.primary` (black) with
   white icon — check contrast of `c.nav` on white (tokens already darkened it).

## Acceptance criteria

- [x] Five tabs in the spec order; labels from i18n (`tabs.*`); centre item is a raised filled circle without label.
- [x] Active tab colour is `c.nav` and nothing else on screen uses `c.nav`.
- [x] Content scrolls **under** the translucent bar (verify `Screen` bottom padding ≥ `TAB_BAR_HEIGHT`).
- [x] Reduce Transparency on → opaque bar; Android without blur support → opaque fallback, no crash.
- [x] Switching tab fires `haptics.selection()`; press-down scales the item.
- [x] `BannerSlot` exists, `useBottomInset()` returns bar height + banner height.
- [x] No hex literals except the two documented highlight rgba values (put them in tokens as `chromeHighlight` instead).
- [x] `bun run check` passes.

## Out of scope

- Minimised workout banner content and gesture → T-018.
- Deep links and app icon → T-112.
- Per-tab navigation stacks: Expo Router handles it; nested stacks are created by the feature tickets.

## Notes (filled by the implementer)

Implemented custom tab bar with BlurView (intensity 40, dimezisBlurView, chrome overlay, hairline + chromeHighlight), 5 tabs with i18n labels, centre workout raised 56-pt circle (-14 pt) with nav ring when active, inactive t3/active nav, press scale 0.94 + haptics.selection, a11y tab roles. Added tab-icons, BannerSlot + useBottomInset (TAB_BAR_HEIGHT 56 + insets + bannerHeight), update Screen padding, reduceTransparency hook via AccessibilityInfo, light/dark tint. Removed tab-icon.tsx. `bun run check` green.
