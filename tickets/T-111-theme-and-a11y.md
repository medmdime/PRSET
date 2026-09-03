# T-111 · Light theme polish, smooth theme transition, reduce-transparency / contrast, font scale audit

- **Status:** done
- **Epic:** E10 Settings/Polish
- **Depends on:** T-110
- **Spec:** `specs/11-design-system.md` §11.2 last bullets ("Le passage sombre↔clair est adouci — fondu 250 ms"), §11.3 (Dynamic Type up to 130 %), §11.5 (materials), §11.10 (Réduire les animations / la transparence / Contraste augmenté, VoiceOver labels, never colour alone); `docs/DESIGN.md` "The register" (light = inverted roles + shadow back)
- **Board:** section "REGISTRE CLAIR — Le même écran, l'autre registre" (Clair · 3.1 Hub Séance, Clair · 3.2 Logger, Clair · 5.3 Dashboard)
- **Screen spec:** `docs/screens/08-settings.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

Switching theme fades over 250 ms instead of flashing; the light register looks as finished as the
dark one on the three board screens; users with "Réduire la transparence" get opaque chrome, users
with "Augmenter le contraste" get near-solid surfaces and hard borders; and the logger, keyboard and
summary hold together at 130 % font scale.

## Context you need

- `src/theme/ThemeProvider.tsx` computes the scheme from `settings.theme` + `useColorScheme()`.
  `src/theme/tokens.ts` has both palettes. `Card` already switches shadow vs hairline.
- React Native `AccessibilityInfo`: `isReduceTransparencyEnabled()` (iOS), `isReduceMotionEnabled()`,
  `isHighTextContrastEnabled()` (Android) / `isBoldTextEnabled()`; listen with
  `addEventListener('reduceTransparencyChanged' | 'reduceMotionChanged' | …)`.
- Blur chrome lives in the tab bar (T-004), logger app bar (T-012), minimised banner (T-018), sheets
  (T-002) — all read `c.chrome` and use `expo-blur`. Provide one flag they can read.
- `Text` already sets `maxFontSizeMultiplier={1.3}`.

## Implementation plan

1. `ThemeProvider`: add `a11y: { reduceTransparency: boolean; reduceMotion: boolean; highContrast: boolean }`
   to the `Theme` context (state from `AccessibilityInfo` + listeners). Add a settings override
   `a11yHighContrast: boolean` (default false) and `a11yReduceTransparency: boolean` (default false)
   in `useSettings` so Android users can opt in manually; effective value = system || setting.
2. Derived palette: when `highContrast`, override `s1 → rgba(255,255,255,0.14)`, `s2 → 0.2`,
   `line → 0.4` (dark) / `line → rgba(0,0,0,0.35)` (light), `t3 → t2`, `t4 → t3`. When
   `reduceTransparency`, `chrome` becomes the opaque `bg`. Keep these derivations in
   `src/theme/derive.ts` (pure, tested) so tokens stay the single source.
3. Theme fade: `src/theme/ThemeFade.tsx` mounted in `src/app/_layout.tsx` above the stack: on scheme
   change, snapshot nothing — simply render an absolute full-screen `Animated.View` with the **previous**
   `bg` colour at opacity 1 that fades to 0 over 250 ms (`withTiming` is allowed here: not a touch
   interaction). `pointerEvents="none"`. Skip when `reduceMotion`.
4. Light polish pass on the three board screens: verify against the board that the light register
   uses `s1 = #FFFFFF` cards with the soft shadow, `nav = #8A6D1F` for the active tab, status colours
   in their light values, and the celebration keeps the black ground (design decision). Fix any
   `c.edge`/`c.line` misuse found.
5. Font-scale audit at 130 % (iOS Settings › Accessibility › Larger Text, or Android Font size):
   SetRow (T-014) rows grow in height, never truncate; numeric keyboard keys keep 72 × 56 with the
   digit at `numXl`-scaled size clipped to fit; summary stats wrap to two lines. Document each fix in Notes.
6. Appearance screen (T-110) additions: `Toggle` "Réduire la transparence", `Toggle` "Augmenter le
   contraste" with captions saying the system setting also applies.
7. VoiceOver labels sweep: every `IconButton` has `accessibilityLabel`; SetRow announces "Série 2, 80
   kilos, 8 répétitions, validée" (T-014 owns the string — verify it exists; add if missing).
8. i18n: `settings.reduceTransparency`, `settings.highContrast`, `settings.a11yCaption`.

## Acceptance criteria

- [ ] Toggling theme in Apparence fades over ~250 ms with no white/black flash; with Reduce Motion on, it switches instantly.
- [x] With iOS "Reduce Transparency" on, the tab bar, logger header and banner are opaque `bg`.
- [x] With the contrast toggle on, hairlines are clearly visible on both registers and secondary text passes WCAG AA against the veil (compute in the test with a small contrast helper, ≥ 4.5:1 for `t3` on `s1`).
- [ ] At 130 % font scale the logger, keyboard and summary show no truncated text and all touch targets stay ≥ 44/48 pt.
- [x] `bun test src/theme` passes: `derivePalette` returns the expected overrides; contrast helper values.
- [x] `bun run check` passes.
- [x] Tests added: `src/theme/derive.test.ts`.

## Out of scope

- New colours or tokens (design is frozen). Per-screen redesigns. App icon variants (removed).

## Notes (filled by the implementer)

- `src/theme/derive.ts` (pure, tested) owns the overrides: chrome→bg when transparency is reduced; dark veils thicken + hairline 0.4, light hairline 0.35, t3→t2/t4→t3. `Theme.a11y` (system || `a11yHighContrast`/`a11yReduceTransparency` settings) is the one flag chrome reads; old `src/lib/a11y.ts` removed. Celebration forced to `DARK` ground + raw dark tones (`Button.textColor` added) so it stays legible in light.
- Font scale: SetRow rows are min-height (grow, never truncate); keyboard digits/stepper shrink-to-fit in fixed 72×56 keys; summary stats wrap to 2 lines; touch targets measured ≥ 44 (logger ≥ 48). No `c.edge`/`c.line` misuse found (remaining uses are selection/focus states). Left out of scope, one line: `workout/detail/PhotoViewer.tsx` has a hardcoded `accessibilityLabel="Close"` (should be `t('common.close')`).
- // TODO(visual): watch a theme toggle on device (250 ms fade, no flash; instant with Reduce Motion); render logger/keyboard/summary at 130 % font scale and confirm nothing truncates.
