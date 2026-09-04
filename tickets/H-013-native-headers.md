# H-013 · Native stack headers with large titles on every screen

- **Status:** done
- **Epic:** E13 Polish before device test (2026-09-04)
- **Depends on:** H-006, H-007, H-012
- **Spec:** `.agents/skills/expo-router/SKILL.md` (native Stack, page titles, headers and toolbars, header search bars), `docs/DESIGN.md` board table (screen title Cabinet Grotesk 34)
- **Estimate:** L

## Goal

The custom header row feels non-native and buggy. Use the native stack header everywhere: large titles that collapse on scroll, native back buttons, header buttons, blur material, the search bar on the exercises tab — styled with our fonts and tokens. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing, and `docs/STACK.md` if a dependency changes). Check every API in `node_modules` (`.d.ts`) before using it.

## Context you need

`src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx` + one nested `Stack` per tab (`src/app/(tabs)/(home)/_layout.tsx` style groups or `unstable_settings` anchors — pick the expo-router-recommended structure and document it in `docs/ROUTES.md`), every route under `src/app/**` (replace `Screen title=…`/`back` with `Stack.Screen options`: `title`, `headerLargeTitle: true`, `headerLargeTitleStyle` { fontFamily Cabinet Grotesk Medium, fontSize 34 }, `headerTitleStyle`, `headerTransparent` + `headerBlurEffect` per theme, `headerTintColor`, `headerRight` for accessories, `headerSearchBarOptions` on the exercises tab, `headerBackTitleVisible: false`), `src/components/ui/Screen.tsx` (keeps margins, glow, scroll with `contentInsetAdjustmentBehavior="automatic"`; no title row anymore), `src/components/settings/*`, `docs/DESIGN.md`.

## Implementation plan

1. Structure: each tab hosts a native Stack so the tab root gets a large title and pushes keep native headers; modals (logger, editors) get `headerShown` with the compact native header (Annuler / Enregistrer as `headerLeft`/`headerRight`).
2. Styling: large title in Cabinet Grotesk 34 (`type.screenTitle` values), collapsed title 17/600, header background transparent with blur (`headerBlurEffect: 'systemChromeMaterialDark'` in dark, light equivalent), tint `c.t1`, back button chevron only; accessories (gear, folder, plus) as header buttons with our icons.
3. Scroll: lists use `contentInsetAdjustmentBehavior="automatic"` so content starts under the large title and the title collapses natively; the glow background sits behind the header.
4. Exercises tab: native `headerSearchBarOptions` (placeholder `exercises.searchPlaceholder`, `onChangeText` → the same search index), replacing the custom search field; cancel button label i18n.
5. Remove the custom title rendering from `Screen` (keep `glow`, margins, bottom inset); delete `SettingsBack` if still present; verify every route builds and no screen shows two titles.

## Acceptance criteria

- [x] `grep -rn "headerLargeTitle: true" src/app | wc -l` ≥ 8; `grep -rn "headerSearchBarOptions" src/app/\(tabs\)` ≥ 1.
- [x] `grep -n "screenTitle" src/components/ui/Screen.tsx` → 0 (no custom title row).
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Per-tab Stack groups (`(tabs)/(home|routines|workout|exercises|profile)/_layout.tsx`, expo-router recommended, URLs unchanged, structure documented in `docs/ROUTES.md`); shared styling per layout: transparent + `systemChromeMaterial(Dark|Light)` blur, `t1` tint, large Cabinet Grotesk 34 / collapsed 17 semibold, shadow off. Root + settings/import/logger layouts declare the rest; editors (exercise/routine/profile) and summary/share use compact native headers with Annuler/Enregistrer/close. `headerBackTitleVisible` does not exist in the installed native-stack types (checked `.d.ts`) — `headerBackButtonDisplayMode: 'minimal'` is the chevron-only equivalent.
- Kept custom chrome with `headerShown: false`: logger index/celebration/reorder (live LoggerHeader), routine detail app bar, exercise picker, routine import sheet, onboarding shell — a native header cannot host their stateful bars without a major refactor. Routines folder button and home streak badge stay in content (need local sheet refs); `Screen` title/back/accessory props are deprecated-ignored (40+ call sites left for follow-ups); deep-linking straight to a sub-screen loses the old replace-to-parent fallback. `SettingsBack` never existed. Out-of-scope one-liners this required: `AppTabBar` group-name mapping, `ExerciseListControls`/`ExerciseListView` (item 4's custom-field removal).
- // TODO(visual): large-title collapse + blur translucency on device, esp. fixed screens with inner lists; headerRight crowding in body/photos selecting mode; exercise page native large name vs in-content h name; settings sub-screens use large titles (iOS convention is compact) — confirm intended.
