# G-064 · Design-system drift: every colour, font-size, radius and off-grid spacing literal moved to tokens

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-055, G-057, G-058, G-059, G-060, G-061, G-062, G-063
- **Spec:** `.agents/skills/expo-design-system/SKILL.md`, `docs/DESIGN.md` board table, `docs/CONVENTIONS.md`
- **Estimate:** S

## Goal

Zero literals outside tokens.ts. Run this last: it touches many files. Every numbered item is independent; do them all. Only touch the files listed in Context. Check the real API in `node_modules` before using a function from memory.

## Context you need

`src/theme/tokens.ts` (add `scrim`, `scrimStrong` colours via `withAlpha`; `radius.avatar = 48`, `radius.progress = 2`; `space.xxs = 2`, `space.s6 = 6`, `space.s10 = 10`, `space.s20 = 20`; `type.buttonXs` 12/700 if G-018 did not add `labelSm`), then every file found by: `grep -rnE "#[0-9A-Fa-f]{3,8}|rgba\(" src --include=*.tsx --include=*.ts | grep -v tokens.ts`, `grep -rnE "fontSize: [0-9]" src | grep -v tokens.ts`, `grep -rnE "borderRadius: [0-9]" src | grep -v tokens.ts`, `grep -rnE "(padding|margin|gap)[A-Za-z]*: (2|6|10|14|20|60|96|120)\b" src | grep -v tokens.ts`.

## Implementation plan

1. Colours: `ConfirmDialog` scrim, `workout/detail/PhotoViewer` scrim, `BarbellDrawing` shade (quarantined content token next to `BAR_STEEL`), `domain/profile.ts` `rgba(255,255,255,0.24)` → `withAlpha(...)`/tokens.
2. `fontSize` literals → a `type` step (`Field` body, `NumericKeyboard` timer, `LoggerHeader` headline, `TierPicker` emoji — keep the emoji size as a token or an explained comment).
3. `borderRadius` numerics → `radius.*` in every file the grep lists.
4. Off-grid spacing literals → the new `space` steps in every file the grep lists; `Screen.tsx` `marginBottom: 14` becomes a token (`space.titleGap = 14`, board value).
5. Re-run the four greps at the end and paste the counts in Notes (all must be 0 except documented exceptions inside `src/theme/`).

## Acceptance criteria

- [x] The four greps in Context return 0 lines outside `src/theme/` (paste the commands and counts in Notes).
- [x] `grep -n "scrim\|s10\|titleGap" src/theme/tokens.ts` ≥ 3.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Greps (all 0 outside `src/theme/`): colours 0, `fontSize: [0-9]` 0, `borderRadius: [0-9]` 0, off-grid spacing 0. Tokens grep hits 9 lines (`scrim`/`scrimStrong` in DARK+LIGHT, `s10`/`titleGap` in `space`).
- New tokens: `scrim`/`scrimStrong` (via `withAlpha`), `BAR_SHADE` (quarantined next to `BAR_STEEL`), `veilFromRgb`+`AVATAR_VEIL_ALPHA` (profile veil, byte-identical output), `radius.avatar/progress/check` (48/2/6), `space.xxs/s6/s10/s20/titleGap/s60/s96`, `type.emoji` (24/28, no family so emoji fall back). Full circles use `radius.pill` (pixel-identical); `buttonXs` skipped — `type.labelSm` already covers 12/700.
- `bun run check`: typecheck + eslint `--max-warnings 0` clean, `bun test` 575 pass / 0 fail. No visual check possible headless: pixel values unchanged except LoggerHeader title input now `type.headline` (600) per the ticket.
