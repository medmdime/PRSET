# G-066 · Simulator findings with seed data (card tap, number formatting, detail layout, period control, a11y roles)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-009, G-010, G-011, G-012, G-034, G-035, G-056
- **Spec:** `docs/screens/02-home.md`, `docs/screens/06-profile-stats.md`, `docs/DESIGN.md` board table
- **Estimate:** S

## Goal

Defects seen by the tester on the simulator after seeding 14 workouts (`/dev/seed`, unit = lb). Every numbered item is independent; do them all. Only touch the files listed in Context (plus i18n when a key is missing).

## Context you need

`src/components/home/WorkoutCard.tsx`, `src/app/(tabs)/index.tsx` (the dropdown-menu portal and the row wrapper), `src/domain/calc.ts` (`formatWeight`, + tests), `src/components/workout/detail/{DetailBlocks,DetailActions}.tsx`, `src/app/workout/[id].tsx`, `src/components/profile/ProfileHeader.tsx`, `src/components/dashboard/Dashboard.tsx` + `PeriodControl`, `src/components/navigation/{AppTabBar,TabItem,TabCenterButton}.tsx`, `src/components/ui/{Screen,IconButton}.tsx`, `src/dev/seed.ts` (+ test), i18n `records.kind.*`.

## Implementation plan

1. **Home card tap does nothing.** Tapping the title or body of a home `WorkoutCard` does not open `/workout/[id]` (only the ⋯ works). Find the cause (dropdown-menu portal/overlay swallowing touches, the `Animated.View` wrapper, or a Pressable inside a Pressable) and fix it: a tap anywhere on the card except the ⋯ pushes the detail. Verify by reasoning about the touch tree and say what the cause was in Notes.
2. **Weight and volume formatting.** `formatWeight(kg, unit, { tonnes: true, locale })` must give compact strings in both units: kg volume ≥ 10 000 → "12,4 t" (1 decimal), below → "8 540 kg" (0 decimals); lb volume → 0 decimals with the thousands separator ("18 342 lb"); per-set weights and record values → at most 1 decimal ("70,5 lb", "60 kg"); deltas the same. Add tests. Apply everywhere the tester saw "18 342,46 lb", "260 321,84 lb", "1 269,86 lb", "+70,55 lb": home card chips, detail stats card, detail records, profile counters, dashboard cards.
3. **Detail stats card overflow.** The four `numLg` values must stay on one row: `numberOfLines={1}`, `adjustsFontSizeToFit`, `minimumFontScale={0.6}`, labels `numberOfLines={1}`; with item 2 the values fit ("1:15", "8,3 t", "20", "20").
4. **Detail records rows.** Render one row per record, h56: exercise `headline` · kind `caption` (`records.kind.*`, and `reps_at_weight` interpolates `{{weight}}` with the formatted weight — today the raw "{{weight}}" is visible) · value `num` right · delta as a success Chip; no wrapping, no orphan delta lines; row tap → `/exercise/[id]?tab=records`.
5. **Set table headers wrap** ("SÉR IE", "TYP E"). Give the columns fixed widths (index 44 · type 64 · flex · RPE 48), `numberOfLines={1}` on the header texts, and put the 🏆 flag inside the grid (a 24-pt trailing cell or an overlay on the RPE cell) so it never spills outside the card.
6. **Répéter CTA not docked.** In the detail it renders in-flow after the last block; dock it (`position: absolute`, bottom = tab-bar inset + 16, margins 20) and give the scroll content the matching `paddingBottom`.
7. **Dashboard period control** shows `1M` and `8S` together. The dashboard uses exactly `['8S','3M','6M','1A','all']` (spec 06); only the exercise Charts tab uses `1M`.
8. **A11y roles.** Tab items expose `accessibilityRole="tab"` + `accessibilityState={{ selected }}` (they read as "other" today); the `Screen back` control exposes `accessibilityRole="button"`; the `Screen` scroll container must not carry the back button's label ("Retour" leaked onto the scroll view) — no `accessibilityLabel` on the container.
9. **Seed realism.** `buildSeedPlan`: weights progress with plateaus and one deload so that only some sessions set records (aim: ~4–6 records per workout, not 20); keep the test green.

## Acceptance criteria

- [x] `grep -n "toBe('18 342 lb')\|12,4 t" src/domain/calc.test.ts` ≥ 1 (tests for both units).
- [x] `grep -n "adjustsFontSizeToFit" src/components/workout/detail/DetailBlocks.tsx` ≥ 1; `grep -n "{{weight}}\|weight:" src/components/workout/detail/DetailBlocks.tsx src/i18n/fr.json` shows the interpolation is passed.
- [x] `grep -n "'1M'" src/components/dashboard/*.tsx` → 0; `grep -n "accessibilityRole=\"tab\"" src/components/navigation/*.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Item 1 cause: nested Pressables — `Chip` always renders an enabled `Pressable` (RN `Pressability` claims the touch responder whenever not disabled, even with no `onPress` — verified in `node_modules`), and the ⋯ `IconButton` sat inside the card navigation `Pressable`, so the outer `onPress` never fired for taps landing on them. Fix in `WorkoutCard` only (shared `Chip` untouched per parallel-mode fence): static pills for chips, ⋯ as an absolutely-positioned sibling over a reserved header slot.
- Item 2: `formatWeight` volume mode (`tonnes: true`) is now compact (kg ≥ 10 000 → 1-decimal tonnes, else 0 decimals incl. lb); point mode caps at 1 decimal. The change propagates to every caller (home chips, detail stats/records, profile counters, dashboard/share/strava); `formatSetShort` weights capped at 1 decimal too. Existing `220,46 lb` expectation updated to `220,5 lb`; relative expectations in `records/format.test.ts` unaffected.
- Item 6: the CTA is docked as a sibling footer below the `Screen` scroll (absolute inside the `ScrollView` would scroll away); scroll content reserves `bottomInset + 96`. Item 7: `PeriodControl` takes `options`, dashboard passes `['8S','3M','6M','1A','all']`, Charts tab keeps `1M`. Item 8 needed no code: tab roles + selected state + button role were already in place, and `Screen` sets no label on the scroll container. Item 9: seed now plateaus, deloads once per kind (sessions 8–10, one deload week) and peaks the main lift last — measured via a scratch test (deleted): baselines 20, progressing sessions 4, plateaus/deloads 0, avg 6.0/workout; seed test green.
// TODO(visual): card tap feel + ⋯ alignment on device (no simulator here).
// TODO(visual): stats row single-line fit at max font scale, records rows, set-table columns, docked CTA overlap with banner — all set per spec, need a human glance.
