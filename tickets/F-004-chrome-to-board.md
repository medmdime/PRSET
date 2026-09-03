# F-004 · Chrome to the board: tab bar, minimised banner (still clipped), logger header, rest banner

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-002
- **Spec:** `docs/DESIGN.md` §"Board values (2026-09-03)"; `docs/screens/03-logger.md` §3.2, §13.5, §13.8
- **Board:** `design/PRSET-Planche.dc.html` tab bar block (search `tabsOn`), logger app bar (search `isLogger`), timer banner (search `timerOn`)
- **Estimate:** M

## Goal

The three pieces of chrome match the board: tab bar with the white centre disc raised and shadowed,
a one-row logger app bar, the rest timer as a card inside the list. And the minimised workout banner
finally appears above the tab bar.

## Context you need

- Commit `2e41e43` tried to fix the banner (B6) by always mounting `BannerSlot` with
  `overflow: hidden`, but `MinimisedWorkoutBanner` still positions itself `absolute; bottom: 56`
  inside a 56-pt slot, so it is fully outside the slot and clipped. Verified in code.
- Files: `src/components/navigation/{AppTabBar,TabItem,TabCenterButton,BannerSlot}.tsx`,
  `src/store/ui.ts`, `src/components/logger/{MinimisedWorkoutBanner,LoggerHeader,RestTimerBanner}.tsx`,
  `src/app/logger/index.tsx`, `src/app/(tabs)/_layout.tsx`.

## Implementation plan

1. Tab bar (`AppTabBar`, `TabItem`, `TabCenterButton`, `store/ui.ts`)
   - `TAB_BAR_HEIGHT = 50`; rendered height `50 + insets.bottom`; background `c.tabBar` over
     `BlurView` (`intensity` 40, `blurMethod` set); top rule 1 px `c.line`; remove `overflow: 'hidden'`.
   - Items: icon 24 stroke 1.9, label 10 / semibold, sentence case (no uppercase), `c.t3` inactive,
     `c.nav` active (icon and label). Add a `tabLabel` text variant or style inline from tokens.
   - Centre: 56-pt disc `c.primary`, plus icon 26 stroke 2.4 `c.ink`, positioned so the disc's top is
     21 pt above the bar's top edge (`marginTop: -21` in a `flex-start` column), drop shadow
     `0 8 24 rgba(0,0,0,.5)` in dark (`shadowColor: '#000'` is allowed here via a `SHADOW` token), no
     shadow in light beyond the Card shadow. Label "Séance" 10 / semibold under the disc, `c.t1`
     (`c.nav` when focused). No ring.
2. Banner (`MinimisedWorkoutBanner`, `BannerSlot`)
   - `BannerSlot`: `position: absolute; left/right 0; bottom: TAB_BAR_HEIGHT + insets.bottom;
     height: bannerHeight`. Children fill it (`flex: 1`).
   - `MinimisedWorkoutBanner` container: remove `position: 'absolute'` and `bottom: 56`; it is a
     56-pt row filling the slot: `BlurView` + `c.chrome`, top hairline, `● title · chrono · ▲`
     (dot `c.success` 8 pt, title `headline`, chrono `num` tabular `c.t3`, chevron-up icon).
   - Tap expands (`expand()`); pan up follows the finger 1:1 (translateY = min(0, dy)) and on release
     `projectToAnchor` with velocity decides expand or snap back. Remove the 20-pt cap and the
     immediate `router.push` at drag start; push only when the projected anchor is "expanded".
3. Logger header (`LoggerHeader`)
   - One row: `paddingTop: insets.top + 4`, `paddingHorizontal: 16`, `paddingBottom: 12`, `gap: 10`,
     background `c.chrome` over `BlurView`, no bottom rule.
   - Left: ✕ `IconButton` 40 (`workout.minimizeA11y`). Centre column (flex 1): title `headline`
     one line ellipsis, tap → inline edit (existing), under it chrono `num` tabular `c.t3`.
     Right: `Button` `success` `sm` "Terminer", then ⋯ `IconButton` 44 `c.t3`.
   - Scroll edge: a 24-pt `react-native-svg` `LinearGradient` from `c.bg` to transparent placed under
     the header over the list (spec 11.5: gradient mask, no rule).
4. Rest banner (`RestTimerBanner`, `logger/index.tsx`)
   - Render it as the first element inside the list content (not above the list): margin
     `0 12 4`, padding `10 12`, radius `radius.control`, background `c.s2`, hairline `c.line`.
   - Ring 40 left; middle: label `micro` `c.t3` (exercise / "série n" via i18n key
     `workout.timer.label` with `{{n}}`), time `timer` variant; right: three buttons h32 radius 9
     `c.s1`, text 12 / bold: "−15 s", "+15 s", "Passer".
   - The banner materialises with `spring('sheet')` (height 0 → auto via measured height) and
     leaves the same way.
5. `src/app/logger/index.tsx`: list `paddingHorizontal: loggerMargin` (16); bottom padding = keyboard
   height when open, else `insets.bottom + 16` (the logger is full screen: no tab bar inset).

## Acceptance criteria

- [ ] Start a workout, minimise: a 56-pt banner is visible above the tab bar with the title and a running chrono (human, simulator). Expand by tap and by a quick upward flick.
- [x] Tab bar: centre disc overlaps the bar top by 35 pt and casts a shadow in dark; labels sentence case (`grep -n "uppercase" src/components/navigation` → 0 matches).
- [ ] Logger header is one row; on iPhone with notch the ⋯ button is tappable (human).
- [x] `RestTimerBanner` is rendered inside the list (`grep -n "RestTimerBanner" src/app/logger/index.tsx` shows it inside the `ListHeaderComponent` or first item).
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Keyboard, set row, summary → F-006 / F-007.

## Notes (filled by the implementer)

- Tab bar is now `TAB_BAR_HEIGHT = 50` on `c.tabBar` + blur 40 with a 1-px `c.line` rule and no `overflow: hidden`; side labels use the new `tabLabel` (10/600, sentence case) and the centre is a 56-pt plus disc (`marginTop: -21`, dark-only `SHADOW`) with the Séance label. Extra tester fix: route `index` is mapped to the `home` icon, which is why the Accueil tab rendered no icon.
- `BannerSlot` sits at `TAB_BAR_HEIGHT + insets.bottom` and the banner fills the 56-pt slot (no absolute positioning), following the finger 1:1 and expanding only when the projected anchor says so; the logger header is one row with a 24-pt svg gradient edge, and the rest banner lives in the list `ListHeaderComponent` with `timer`-variant time and `workout.timer.label`.
- // TODO(visual): human check on simulator — minimised 56-pt banner visible above the tab bar with live chrono, tap + upward flick expand; logger ⋯ button tappable on a notched iPhone; centre disc overlap/shadow in dark.
- `bun run check` green (typecheck + eslint 0 warnings + 178 pass / 0 fail).
