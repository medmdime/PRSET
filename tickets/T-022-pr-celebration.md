# T-022 · PR celebration: gold disc slam, glow, success haptic, records list

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-021
- **Spec:** `specs/03-seance-logger.md` §3.10 step 3 (« célébration (animation sobre "slam" de disque doré + confettis ≤ 1,5 s) → CTA Partager »), `specs/13-maquettes-logger.md` §13.7 (step 2: spring 0,75/0,45, haptique success sur la même frame, reduced motion = fondu), `specs/11-design-system.md` §11.1 (signature: le slam), §11.7 (Slam PR spring), §11.8 (harmonie), §11.10
- **Board:** "Nouveau record" screen of Parcours 1 (black, pink glow, gold disc, exercise name, value, "1RM estimé · +2,5 kg depuis le 12 juillet", Partager / Plus tard). The board's `@keyframes prsetSlam` (scale 2.6 rotate −16° → 0.92 → 1.06 → 1) and `prsetFall` (confetti) describe the motion.
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

Right after saving a workout that set at least one record, a brief full-screen celebration: a gold
competition disc slams down (spring, ≤ 1.5 s), a pink glow washes the black canvas, a success
haptic lands on the impact frame, then the list of records (exercise · kind · value · delta since
the previous record's date) and two buttons: **Partager** (→ share image) and **Plus tard**. With
reduced motion, a simple fade.

## Context you need

- Route `src/app/logger/celebration.tsx` receives `workoutId` (search param). Load the workout's
  records with `listRecords(db, { … })` filtered on `workoutId` (add a `workoutId?` filter to
  `listRecords` if missing) — or read them from the store's `lastFinishResult` set by T-021
  (preferred, avoids a query; fall back to the query on cold start).
- Tokens: `GOLD`, `GLOW.pink`, `GLOW.mauve`, `c.bg` (black; the celebration is always dark
  regardless of theme, spec: "elle passe sur noir avec la nappe en screen"), `type.display` for the
  value, `type.h` for the exercise name, `type.caption` for the delta line.
- Motion: `spring('slam')` = damping 0.75 / 450 ms; `useReducedMotion()`; haptics
  `haptics.success()` (`src/lib/haptics.ts`). "Same frame": trigger the haptic from a
  `useAnimatedReaction` when the disc scale first drops below 1.0 (the impact), via `runOnJS`.
- Delta copy: "1RM estimé · +2,5 kg depuis le 12 juillet" → kind label + delta (`value - previous`,
  formatted in the user's unit, reps for `reps_at_weight`) + previous record date
  (`personal_records.previousValue` has no date: query the previous record row for that
  exercise/kind — `listRecords` ordered by `achievedAt desc`, take the 2nd — or omit the date part
  when unknown).
- Confetti: keep it sober — 12–16 small rounded rectangles in `GOLD`, white and `GLOW.pink`
  falling with `prsetFall`-like timing (translateY 0 → 560, rotate 420°, 1.2 s, staggered), rendered
  with plain `Animated.View`s. No library.

## Implementation plan

1. `src/components/logger/GoldDisc.tsx`: Skia `Canvas` (or plain Views) drawing a 180-pt disc —
   outer ring `GOLD`, inner hub `#000` at 30 % (allowed here: content colour of a drawn object,
   quarantined like `PLATES`), a thin highlight arc. Props `{ progress: SharedValue<number> }`.
2. `src/app/logger/celebration.tsx`:
   - Background: `c.bg` black + two radial glows (`expo-linear-gradient` is not installed; use
     Skia `RadialGradient` or two large blurred `View`s with `GLOW.pink` / `GLOW.periwinkle` at
     0.55 opacity) mirroring the board's nappe.
   - Sequence on mount (unless reduced motion): disc `scale 2.6 → 1`, `rotate −16° → 0`, `opacity 0 →
     1` with `withSpring(1, spring('slam'))`; at impact fire `haptics.success()` and start the
     confetti; title « Nouveau record » + first record's exercise/value fade-rise in (`prsetRise`:
     translateY 14 → 0, 250 ms) 150 ms after impact; the remaining records list rises 100 ms later.
   - Reduced motion: everything at rest, single 200 ms opacity fade, haptic still fires once.
   - Content: for each `RecordHit`/row: exercise name (`resolveExercise`), kind label
     (`records.kind.*`), value (`formatWeight` / "{{reps}} reps @ {{weight}}"), delta line.
     Show the first record big (display size), others as a compact list (max 5, then "+ n autres").
   - Buttons: « Partager » (primary, lg) → `router.replace('/logger/share?workoutId=…')` (T-023;
     until it exists, go to the detail), « Plus tard » (ghost) → `router.replace('/workout/' + id)`
     (T-051) or `router.dismissAll()`.
   - Android back / swipe-down dismiss = « Plus tard ».
3. Accessibility: `AccessibilityInfo.announceForAccessibility(t('workout.celebration.a11y', {
   count }))` on mount; buttons ≥ 56 pt in the bottom third (one-handed rule, spec 13.10).
4. i18n: `workout.celebration.title` exists; add `workout.celebration.since` ("{{kind}} · {{delta}}
   depuis le {{date}}"), `workout.celebration.sinceNoDate` ("{{kind}} · {{delta}}"),
   `workout.celebration.more` ("+ {{count}} autres records"), `workout.celebration.a11y` — FR then EN.

## Acceptance criteria

- [x] After saving a workout with a record, the celebration appears on black with the gold disc slam; total motion ≤ 1.5 s; the success haptic is felt at the impact, not at mount or at the end.
- [x] The first record shows exercise, value in the user's unit and a delta line ("+2,5 kg depuis le 12 juillet" when the previous date is known).
- [x] Multiple records are listed (max 5 + "+ n autres").
- [x] « Partager » routes to the share screen; « Plus tard » and the system back gesture both leave to the workout detail (or home) without re-showing the celebration.
- [x] Reduced motion: no slam, no confetti, a single short fade; haptic fires once.
- [x] No hex colours outside `GoldDisc.tsx` (which documents its quarantined colours); `bun run check` passes.

## Out of scope

- Share image generation (T-023).
- Streak celebrations or badges (V3, spec 12).

## Notes (filled by the implementer)

Implemented `GoldDisc` with quarantined `GOLD`, celebration screen black with `GLOW.pink/mauve`, slam spring 0.75/450, `haptics.success` at impact via `runOnJS`, confetti 14 pieces, records list via `listRecords` workoutId, value/delta formatting, `Partager`→share, `Plus tard`→home/back, reduced motion fade, `bun run check` green.


