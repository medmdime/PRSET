# T-056 · All records screen (filter by exercise / type)

- **Status:** done
- **Epic:** E4 Home, stats, profile
- **Depends on:** T-053
- **Spec:** `specs/06-profil-statistiques.md` §6.3 (7) « Tous mes records » · `specs/05-exercices.md` §5.2 d · `specs/03-seance-logger.md` §3.13 (record kinds)
- **Board:** "5.3 Dashboard" › « 🏆 Records récents » rows (exercise · kind · value · delta · date)
- **Screen spec:** `docs/screens/06-profile-stats.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** S

## Goal

A single page lists every personal record the user holds — poids max, 1RM estimé, volume séance,
reps à un poids — sortable by date, filterable by exercise and by kind. Tapping a row opens the
workout where it happened.

## Context you need

- `listRecords(db, { exerciseId?, kind?, limit? })` and `recentRecords` (T-003 `records.ts`) return
  `PersonalRecord` rows (`kind`, `value`, `weightKg` for `reps_at_weight`, `previousValue`, `workoutId`,
  `achievedAt`). Only the **current** best per (exercise, kind, weight tier) is stored — so the page
  lists current records, not the history of records.
- Names via `resolveExercise`. Value formatting: kg kinds → `formatWeight(value, unit)`; `reps_at_weight`
  → « {{value}} reps @ {{weightKg}} ». Delta: `value − previousValue` formatted with sign
  (« +2,5 kg », « +1 rep »); hidden when `previousValue` is null (first record).
- Kind labels: `records.kind.*` keys (T-054). Exercise filter: reuse the `EnumPicker`-style `Sheet`
  (T-042) but listing the exercises that have records (`distinct exercise_id` from `listRecords`).
- Route `src/app/profile/records.tsx` (shortcut from T-053, link from T-054).

## Implementation plan

1. i18n: `records.title` « Mes records », `records.filterExercise` « Exercice », `records.filterKind` « Type », `records.allExercises` « Tous les exercices », `records.allKinds` « Tous les types », `records.empty` « Pas encore de record. Termine une séance ! », `records.sortDate` « Plus récents », `records.sortValue` « Plus lourds », `records.first` « Premier record ».
2. `src/components/records/RecordRow.tsx` (reused by T-054's card): left 🏆 pill (filled, white on veil),
   `headline` exercise name, `caption t3` kind label (+ « @ 80 kg » for reps tier), right column `num`
   value + `caption` delta (or « Premier record » at `t4`) + date `caption t4`. Height 64, hairline.
3. `src/app/profile/records.tsx`:
   - header `Screen title` + two filter `Chip`s (exercise, kind) opening `Sheet`s; a sort `Chip`
     (date ↔ value).
   - `FlatList` of `RecordRow`s from `listRecords` (all, sorted client-side; volumes are small).
   - Tap → `/workout/[id]`.
   - Empty state.
4. Add `src/components/records/format.ts` (pure, tested): `formatRecordValue(record, unit)` and
   `formatRecordDelta(record, unit)` covering the 4 kinds, kg/lb, null previous.

## Acceptance criteria

- [x] All current records are listed newest first; sorting by value orders kg kinds by kg and reps kinds by reps within their group.
- [x] Filtering by « Développé couché » shows only its records; by « 1RM estimé » only that kind; both filters combine.
- [x] Deltas match `value − previousValue` in the user's unit; first records show « Premier record ».
- [ ] Tapping a row opens the workout in which the record was achieved.
- [x] `format.test.ts` covers the 4 kinds in kg and lb; `bun run check` passes.

## Out of scope

- Record history over time (only current bests are stored). Per-exercise records tab → T-041.

## Notes (filled by the implementer)

- Screen title uses new `records.title` (« Mes records »); spec's `profile.records` (« Tous mes records ») stays on the shortcuts. Value sort partitions kg kinds then reps kinds (units aren't comparable); `records.empty` now follows the ticket wording. Added one extra key `records.kind.reps` (« Reps ») as the weight-tier-agnostic kind-filter label, FR+EN.
- Verified with a temporary bun probe (since removed): `listRecords` newest-first, exercise/kind filters combine, `85−80=+5 kg`. `format.test.ts` (8 tests) covers all 4 kinds in kg/lb/fr/en including null-previous. `bun run check`: 297 pass, 0 fail, lint clean.
- // TODO(visual): tap-to-workout needs a human eye — the row pushes `/workout/[id]` (same pattern as RecordsTab) and pill/hairline/64-pt layout should be checked on device; portrait + light theme untested.
