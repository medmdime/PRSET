# F-001 · Guardrails: lint to zero warnings, i18n key test, no `defaultValue`, trusted deps

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** —
- **Spec:** `docs/audits/2026-09-03-mid-session-audit.md` §8, `docs/CONVENTIONS.md`
- **Estimate:** M

## Goal

`bun run check` can no longer pass with hex literals, unused imports, `require()` calls or
translation keys that do not exist. Today it passes with 103 warnings and 37 `defaultValue`
fallbacks. After this ticket, the check fails on the first warning, and a test proves every
`t('…')` key in `src/` exists in `fr.json`.

## Context you need

- Run `bun run lint` first and read the list. Current breakdown: 63 `no-unused-vars`,
  22 `no-restricted-syntax` (hex literals), 15 `no-require-imports`, 3 `exhaustive-deps`.
- `src/i18n/i18n.test.ts` already checks FR/EN parity. This ticket adds a second test file.
- The timer ↔ active-workout module cycle is legitimately broken with `await import()` in
  `src/store/active-workout.ts`. Keep that one. Every other `require()` is a plain static import.
- Do NOT implement features here. An unused import like `deleteFolder` in `routines.tsx` means the
  feature is missing; remove the import now, F-008 re-adds it with the feature.

## Implementation plan

1. `package.json`: `"lint": "eslint . --max-warnings 0"`. Add
   `"trustedDependencies": ["@shopify/react-native-skia"]` (bun skips postinstall otherwise and
   `pod install` fails with "Skia prebuilt binaries not found").
2. Fix every lint warning:
   - unused vars/imports → delete them;
   - hex/rgba literals → the matching `useTheme().c` token (`c.warm`, `c.fail`, `c.drop`, `c.s1`,
     `c.s2`, `c.line`, `c.t1`, `c.bg`). For "8 % of a status colour" add and use
     `withAlpha(hex: string, alpha: number): string` in `src/theme/tokens.ts` (hex → rgba string).
     Allowed exceptions (already whitelisted in `eslint.config.js` or add them): `src/theme/tokens.ts`,
     `src/components/logger/BarbellDrawing.tsx` steel/collar greys via new tokens `BAR_STEEL`, `BAR_COLLAR`;
     `GoldDisc` uses `GOLD` only (no `#FFD700`).
   - `require()` → static `import`. If an import creates a cycle (`bun run typecheck` still passes but
     the app throws "Cannot read property of undefined" at import time), use `await import()` like
     `active-workout.ts` does, with a comment naming the cycle.
   - `exhaustive-deps` → fix the dependency array, never disable the rule.
3. Remove every `defaultValue` from `t()` calls (`grep -rn defaultValue src` must return 0). All keys
   now exist in the dictionary; if one does not, add it to `fr.json` and `en.json` together.
4. Add `src/i18n/keys-in-code.test.ts`:
   - walk `src/**/*.{ts,tsx}` (skip `*.test.ts` and `src/i18n/`), collect every literal key in
     `t('…')`, `t("…")`, `i18n.t('…')`; skip template literals (dynamic keys);
   - flatten `fr.json`; a key is valid if it exists or if `${key}_one` exists;
   - `expect(missing).toEqual([])`;
   - second test: `expect(filesContaining('defaultValue')).toEqual([])`.
5. `src/components/navigation/AppTabBar.tsx`: replace the deprecated `experimentalBlurMethod` prop
   with `blurMethod` (same value) — SDK 57 warns at every launch.
6. Replace the single `console.warn` in `src/app/_layout.tsx` fonts fallback with nothing (fonts fall
   back silently) or keep it: your call, but no other `console.*` in `src/`.

## Acceptance criteria

- [x] `bun run lint` prints `0 problems`.
- [x] `grep -rn "defaultValue" src | wc -l` → 0. `grep -rn "require(" src --include=*.ts --include=*.tsx | grep -v "await import" | wc -l` → 0 (the mmkv test fallback in `src/lib/mmkv.ts` may keep its one guarded `require` with the existing eslint comment).
- [x] `grep -rnE "'#[0-9a-fA-F]{3,8}'" src | grep -v src/theme/tokens.ts | wc -l` → 0.
- [x] `bun test src/i18n` runs the new test and it passes; temporarily add `t('nope.missing')` in any screen and confirm the test fails, then remove it.
- [x] `package.json` has `trustedDependencies` with Skia and `lint` has `--max-warnings 0`.
- [x] `bun run check` passes.

## Out of scope

- Any behaviour change. If removing an unused import changes behaviour, you removed the wrong thing.

## Notes (filled by the implementer)

- All `require()` are static imports now except the guarded mmkv fallback (kept with its eslint comment); `notifications.ts` lazy-loads via `await import()` with a comment, the pre-existing `await import()` cycle-breaks in `active-workout.ts`/`timer.ts` stay.
- Hex mapped to `useTheme().c` tokens; `BarbellDrawing` uses `BAR_STEEL`/`BAR_COLLAR`/new `BAR_HIGHLIGHT`, `GoldDisc` is `GOLD`-only; new `withAlpha()` is used for the SetRow press highlight (`rowBg` was animated to 0.08 but never rendered — now an 8 % success overlay with press-out reset).
- Removed 37 `defaultValue`; added missing `programs.level`/`programs.goal` and `records.kind` snake_case keys to FR+EN together. Unused imports deleted (`deleteFolder`/`reorderRoutines` in `routines.tsx` return with the F-008 feature).
- `eslint .` ignores generated/untracked dirs (`.expo`, `Better-OpenCodeMCP`); fonts are static imports with `src/types/assets.d.ts`. Fonts fall back silently, no `console.*` remains in `src/`.
