# G-027 · Exercise Records and History tabs to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/05-exercises.md` §Records, §History
- **Estimate:** S

## Goal

Fix the records cards, the reps table and the history tab keys. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/components/exercises/page/RecordsTab.tsx`, `src/components/exercises/page/HistoryTab.tsx`, `src/db/repo/records.ts` (`getBests` → add `achievedAt` + `workoutId`), `src/domain/records.ts` (`buildBests`, `repsByWeightTable`), `src/lib/date-caption.ts`, i18n `workout.columns.rpe` (add FR+EN), `common.today`, `common.ago`.

## Implementation plan

1. Record cards carry a third line `caption t3` (`common.today` / `common.ago`) from `achievedAt` and are `Pressable` → `/workout/{workoutId}` (extend `getBests`/`buildBests` to return both fields; update tests).
2. Reps table always renders tiers 1…12 and 13+; absent tiers show "—" in `t5` with no press handler.
3. Section title `exercises.records.tableTitle` is `micro t3`.
4. `HistoryTab.tsx`: RPE header uses `workout.columns.rpe` (add the key); the empty-history CTA pushes the hub `/(tabs)/workout`… **check**: the hub is the Séance tab (`src/app/(tabs)/workout.tsx`) — keep that target and drop the spec ambiguity in Notes.

## Acceptance criteria

- [x] `grep -n "achievedAt\|workoutId" src/components/exercises/page/RecordsTab.tsx` ≥ 2; `grep -n "13" src/components/exercises/page/RecordsTab.tsx` ≥ 1.
- [x] `grep -n "workout.columns.rpe" src/components/exercises/page/HistoryTab.tsx src/i18n/fr.json` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- `ExerciseBests` gained nullable `maxWeight/e1rm/sessionVolume` + `At`/`WorkoutId` provenance; `buildBests` takes optional `achievedAt`/`workoutId` per workout (backward compatible), `getBests` feeds `startedAt`+workout id. Cards show a third-line `caption t3` via `dateCaption` (today/ago/date) and are `Pressable` → `/workout/{workoutId}` only when a workout exists.
- Reps table renders tiers 1…12 + 13+ always; absent tiers are non-pressable rows with "—" in `t5`. Tier label now uses the spec key `exercises.records.thirteenPlus` (was `records.tier13Plus`, same "13+" string). Table title is `micro t3`.
- History RPE header uses new `workout.columns.rpe` (FR+EN "RPE", appended at end of `columns`); RPE cells carry an a11y label "RPE {{n}}" (second key usage, real VoiceOver value since headers aren't associated). Empty-history CTA already pushed `/(tabs)/workout`, the Séance hub (`src/app/(tabs)/workout.tsx`) — kept, spec ambiguity dropped as instructed.
- // TODO(visual): card grid wraps to 1 column at font scale 1.3 (maxFontSizeMultiplier caps at 1.3); verify 2×2 layout, empty-tier grey, and caption dates on device.
