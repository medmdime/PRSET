# F-007 · Summary and celebration to spec

- **Status:** done
- **Epic:** E11 Audit fixes (2026-09-03)
- **Depends on:** F-005, F-006
- **Spec:** `docs/screens/03-logger.md` §3.4 (summary), routine-update sheet, celebration; `specs/13-maquettes-logger.md` §13.6, §13.7; `docs/DESIGN.md` "Summary", "Celebration"
- **Estimate:** M

## Goal

The summary shows real records with names and values, the silhouette of the muscles worked, the
Strava toggle only when Strava is connected, and sits under the status bar. The celebration fires
the success haptic at the moment of impact, shows "+2,5 kg depuis le 12 août" correctly, and the
routine-update path still ends on the celebration when there are records.

## Context you need

- Commit `2e41e43` made the routine sheet reachable (B3). Verify the flow end to end before changing it:
  finish → unvalidated dialog → save → (routine diff sheet) → celebration or hub, with a toast.
- Files: `src/app/logger/{summary,celebration}.tsx`, `src/components/logger/{UpdateRoutineSheet,GoldDisc,UnvalidatedSetsDialog}.tsx`,
  `src/store/active-workout.ts` (`prepareSummary`, `finish`), `src/db/repo/{workouts,records,routines}.ts`.
- `summary.tsx` is 280+ lines: extract `SummaryStats`, `SummaryRecords`, `SummaryPhotos`,
  `SummaryVisibility` into `src/components/logger/summary/`.

## Implementation plan

1. Summary layout: use `Screen` (top inset), title editable, date/time row, duration editable
   (`workout.summary.durationEdit` opens the datetime picker for `endedAt`), stats row `numLg`
   (Durée · Volume · Records).
2. Records: rows are `exerciseName · kind label · value` with 🏆 (`records.kind.*` keys for the label,
   `formatRecordValue(kind, value, unit)` helper in `src/domain/records.ts` with a test). Values come
   from the live `detectRecords` pass (already computed) — no more `value: 0`.
3. Muscles: `Silhouette` with primary/secondary from the exercises worked (`musclesOf(tree)` helper,
   tested), chips fallback only when the silhouette is unavailable.
4. Photos: ≤ 3 thumbnails 72 pt via `expo-image`, remove ✕ on each, "+ Photos" label from
   `workout.summary.photos`; `c.s1` placeholder, no `#222`.
5. Visibility segmented (`visibility.*`), Strava toggle rendered only when
   `useSettings().stravaConnected` (label `workout.summary.strava`, hint `stravaPrivateHint`).
6. Routine-update sheet path: after "Mettre à jour" or "Non", navigate exactly like the plain path
   (celebration when records > 0, else hub) and show the saved toast once.
7. Celebration (`celebration.tsx`, `GoldDisc.tsx`)
   - Success haptic at impact: fire `haptics.success()` from the slam spring at the frame where scale
     crosses 1.0 on the way down (use `useAnimatedReaction` on the shared value + `runOnJS`), not on
     completion.
   - Delta line: `workoutDetail.recordDelta` with the signed delta (`+2,5 kg` / `+1 rep`) and the
     **previous** record's date; never render the text twice; custom exercise names resolved.
   - Confetti: 14 pieces falling with `withSpring`/`withDelay` on translateY + rotate (reduced motion:
     none); colours `GOLD`, `c.t1`, `GLOW.pink`.
   - "Partager" → T-023 route when it exists; until then the button is hidden (no `common.soon`).
   - Screen background `c.bg` + `GLOW.pink`/`GLOW.mauve` nappe; text colours from tokens.

## Acceptance criteria

- [ ] Finish a workout with two exercises that both set a PR: the summary lists both records with names; the celebration lists both (human, after F-005's test guarantees the data).
- [ ] Finish a workout started from a routine with changed weights: the routine sheet appears; "Mettre à jour" then lands on the celebration when there are records (human).
- [x] `formatRecordValue` and `musclesOf` have tests.
- [x] `grep -n "Strava\|strava" src/app/logger/summary.tsx` shows the toggle guarded by `stravaConnected`.
- [x] `src/app/logger/summary.tsx` under 150 lines.
- [x] `bun run check` passes with 0 warnings.

## Out of scope

- Share image (T-023). Strava publish (T-101).

## Notes (filled by the implementer)

- Summary route rewritten on `Screen` (142 lines) with extracted `SummaryStats/Records/Photos/Visibility`; records carry live `detectRecords` values + `records.kind.*` labels; `Silhouette` from `musclesOf` with chips only when no muscles; Strava toggle guarded by new `settings.stravaConnected` (default false).
- Celebration: `useAnimatedReaction` fires `haptics.success()` as scale crosses 1.0; delta is a single `celebration.delta` render with the previous record's date (its template already holds the `+{{delta}}` shape, so nesting `recordDelta` would print `++`); confetti is 14 `withDelay`+`withSpring` pieces; share stays hidden for T-023.
- // TODO(visual): human should finish a 2-PR workout and check summary + celebration list both records with names.
- // TODO(visual): human should finish a routine-started workout with changed weights and check the update sheet lands on the celebration with one saved toast.
