# G-018 · Rest timer banner to the board (label 10 caps, radius 9, action type, context caption, custom names)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/DESIGN.md` board table "Rest banner", `docs/screens/03-logger.md` lines 50-58
- **Estimate:** S

## Goal

Snap the in-list rest banner to the board and fix its caption. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/logger/RestTimerBanner.tsx`, `src/theme/tokens.ts` (add tokens only: `type.microSm` 10 caps 700 tracking 6 %, `type.labelSm` 12/700, `radius.pillSm = 9`), `src/store/exercise-index` / `useExerciseIndex`, i18n `workout.timer.context`.

## Implementation plan

1. Add the three tokens listed in Context to `tokens.ts` (no other token changes) and use them: label `microSm`, −15 s / +15 s / Passer labels `labelSm`, action radius `radius.pillSm`; delete `styles.actionLabel` font literals.
2. The context caption uses `t('workout.timer.context', { exercise, n })`.
3. Custom exercises resolve their real name: pass the live custom exercise rows (or `useExerciseIndex()`) to `resolveExercise` instead of `[]`.

## Acceptance criteria

- [x] `grep -n "fontFamily\|fontSize" src/components/logger/RestTimerBanner.tsx` → 0.
- [x] `grep -n "microSm\|labelSm\|pillSm" src/theme/tokens.ts src/components/logger/RestTimerBanner.tsx` ≥ 6.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Added `type.microSm` (10 caps/700/6 % → ls 0.6), `type.labelSm` (12/700/lh 16) and `radius.pillSm = 9` to tokens; banner label uses `microSm`, actions use `labelSm` + `pillSm`, `styles.actionLabel` deleted.
- Caption now uses `workout.timer.context` (key already existed in FR/EN, same value as `label`); custom names resolve via live `useLiveQuery` custom rows instead of `[]`.
- No new pure logic (only token values + existing `resolveExercise` wiring), so no new test; `bun run check` green (525 pass, 0 fail, eslint 0 warnings).
