# G-001 · Kit additions needed by the completeness pass (icons, Screen back, Field prefix, Button loading, Stepper a11y)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** —
- **Spec:** `docs/DESIGN.md` §"Board values (2026-09-03)", `docs/screens/01-onboarding.md`, `docs/screens/08-settings.md`
- **Estimate:** S

## Goal

Add the small kit capabilities that the G-0xx screen tickets rely on. Pure additions: no existing call site
changes behaviour. Every item is independent; do them all.

## Context you need

`src/components/ui/icons.tsx`, `src/components/ui/IconButton.tsx` (the `IconName` map), `src/components/ui/Screen.tsx`,
`src/components/ui/Field.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Stepper.tsx`, `src/theme/tokens.ts`,
`src/i18n/fr.json` + `en.json` (`common.*`).

## Implementation plan

1. `icons.tsx`: add 24-pt stroke icons in the same style as the existing ones (stroke 1.9, round caps):
   `IconChevronLeft`, `IconBell`, `IconSettings` (gear), `IconEye`, `IconEyeOff`, `IconPlay`, `IconExternalLink`,
   `IconInfo`, `IconStar`, `IconPhone`, `IconFileText`, `IconHeart`, `IconLock`, `IconArrowUp`, `IconArrowDown`.
   Register each in the `IconName` map of `IconButton.tsx` with kebab-case names (`chevron-left`, `bell`, `settings`,
   `eye`, `eye-off`, `play`, `external-link`, `info`, `star`, `phone`, `file-text`, `heart`, `lock`, `arrow-up`, `arrow-down`).
2. `tokens.ts`: add `export const BRAND = { googleBlue: '#4285F4', googleRed: '#EA4335', googleYellow: '#FBBC05', googleGreen: '#34A853' }`.
   New file `src/components/ui/GoogleMark.tsx`: the official 4-colour Google "G" drawn with `react-native-svg` paths
   (`size` prop, default 20) using only `BRAND` colours. Export it from `src/components/ui/index.ts`.
3. `Screen.tsx`: add `back?: boolean | (() => void)`. When set, render an `IconButton icon="chevron-left" size={44}`
   with `accessibilityLabel={t('common.back')}` at the start of the title row (before the title); `true` calls
   `router.canGoBack() ? router.back() : router.replace('/(tabs)')`, a function is called as is. Works with and without a title.
4. `Field.tsx`: add `left?: React.ReactNode` rendered before the `TextInput` (same treatment as the existing `right` slot).
5. `Button.tsx`: add `loading?: boolean`. When true, render an `ActivityIndicator` (colour = the text tone) in place of
   `leading`, set `disabled`, keep the title visible.
6. `Stepper.tsx`: add `accessibilityLabel?: string`; the visible value is always `format ? format(value) : String(value)`
   and the a11y label is `accessibilityLabel ?? that`. Replace the hardcoded `"Diminuer"` / `"Augmenter"` labels with
   `t('common.decrease')` / `t('common.increase')` (add both keys to fr.json and en.json).

## Acceptance criteria

- [x] `grep -c "export function Icon" src/components/ui/icons.tsx` ≥ 40 and `grep -n "chevron-left\|eye-off\|file-text" src/components/ui/IconButton.tsx` shows the map entries.
- [x] `grep -n "BRAND" src/theme/tokens.ts src/components/ui/GoogleMark.tsx` — the mark uses only BRAND colours; `grep -n "#" src/components/ui/GoogleMark.tsx` → 0 hex literals.
- [x] `grep -n "back" src/components/ui/Screen.tsx` shows the prop and the `common.back` label.
- [x] `grep -n "left" src/components/ui/Field.tsx` shows the slot; `grep -n "loading" src/components/ui/Button.tsx` shows the prop; `grep -n "common.decrease\|common.increase" src/components/ui/Stepper.tsx` → 2 matches.
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Changing any screen. Do not touch files outside `src/components/ui/`, `src/theme/tokens.ts`, `src/i18n/`.

## Notes (filled by the implementer)

- 40 icons total (15 new, stroke 1.9 round caps); Screen `back` uses IconButton `label` prop (its a11y-label API) since IconButton takes no `accessibilityLabel` prop.
- GoogleMark paths use only BRAND fills, zero literals; Button spinner colour = text tone (`textColor ?? c[tone]`); Stepper a11y falls back to the visible value.
- All five criteria verified by the grep commands above plus a green `bun run check` (525 pass, 0 fail). No visual (human) check possible in this environment.
- Status: done.
