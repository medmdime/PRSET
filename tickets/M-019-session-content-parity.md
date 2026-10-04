# M-019 · Session content: header, list ends, inline rest timer, warm-up sets

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-016, M-017
- **Spec:** `docs/STRONG-PARITY.md` §5, `docs/MOTION.md` §1 and §3, `docs/screens/03-logger.md`
- **Estimate:** L

## Goal

What is *in* the session matches the reference; how it *moves* is M-020 → M-024.

## Implementation plan

**Chrome**

1. Header: left = rest-timer button (opens the quick-set sheet; shows the countdown while running in `banner`
   mode) · centre = elapsed time, visible once the title block has scrolled under the header · right = "Terminer"
   (success tone). The ✕/minimise button goes away: minimising is the sheet gesture and the grabber (M-020), with an
   accessibility action "Réduire la séance" on the grabber.
2. Title block at the top of the list: title + ⋯ (workout menu), date line (opens the start-time sheet), elapsed line.
3. Exercise block header: name in the accent tone (opens the exercise sheet), link button (superset), ⋯.
4. End of list: "Ajouter des exercices" (tinted, full width) then "Annuler la séance" (destructive, full width,
   confirm). Done in M-020 (the sticky footer is gone); here only the tint of the first button remains.

**Rest timer modes** (`restTimerMode` from M-017)

5. `banner`: today's banner. `inline`: a bar under the validated row that empties, with the remaining time; the
   header button shows the same countdown. One timer, two views — `src/store/timer.ts` is not duplicated.
6. Per-type defaults (`restByType`) pick the duration from the validated set's type; exercise-level and
   set-level overrides keep priority (existing rule).
7. First start of a routine whose exercises have no rest time: one-time prompt "add the default rest timers to
   this workout?" — add / don't ask again / cancel; remembered in settings.

**Warm-up calculator**

8. `src/domain/warmup.ts`, pure and tested: given a working weight, the bar, a formula (list of
   `{ percent | 'bar', reps }`) and a rounding step, return the warm-up sets. Presets: default (40 % × 5,
   60 % × 5, 80 % × 3), with empty bar, variant; one custom formula editable. Rounding: 10 / 5 / 2.5 / 0.5 kg
   (20 / 10 / 5 / 0.5 lb). Dumbbell and bodyweight exercises: no bar step; the action is hidden when there is no working weight.
9. Settings page "Calculateur d'échauffement" (formula, rounding) under Journal d'entraînement.
10. Exercise ⋯ → "Ajouter des séries d'échauffement": inserts warm-up-type sets before the first working set,
    undoable with the toast.

**Previous column**

11. `previousSource` (M-017): `sameRoutine` looks up the last workout started from the same routine.

Update `docs/screens/03-logger.md`; ids for every element above.

## Acceptance criteria

- [ ] Header, title block, block header and list end as described; no footer bar; minimise still reachable by VoiceOver.
- [ ] Inline and banner modes show the same timer; switching the setting mid-timer keeps the countdown.
- [ ] `warmup.ts` tests: each preset, each rounding, kg and lb, bar heavier than a step, missing working weight.
- [ ] Workflow test: start routine → rest prompt → add warm-up sets → validate → finish; warm-up sets excluded from records.
- [ ] `previousSource` covered by a repository test.
- [ ] FR + EN strings, ids, screen spec updated.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
