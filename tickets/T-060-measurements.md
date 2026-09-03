# T-060 · Measurements home 5.6, entry sheet 7.2, detail 5.7 (MA7, goal)

- **Status:** done
- **Epic:** E5 Body
- **Depends on:** T-052, T-053
- **Spec:** `specs/07-mesures-photos.md` §7.1, §7.2, §7.3 — **adapted**: all 15 measurements are free (no « Poids + 3 » limit, `docs/ARCHITECTURE.md` §7) · `specs/09-reglages.md` (units: kg/lb, cm/in) · `specs/11-design-system.md` §11.9
- **Board:** — (reuse `LineChart` of T-052 and the tile anatomy of `design/ds-components-core.mjs` « Cartes »)
- **Screen spec:** `docs/screens/07-body.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Profil → 📏 Mesures opens the body home: a « Poids » card on top (latest value, 30-day delta with
arrow, sparkline, ➕ quick entry), then a grid of the 14 other measurements as tiles (latest value +
trend arrow), and the entry to progress photos (T-061). A bottom sheet enters any measurement (value in
the user's unit, date, note, optional photo). Each measurement has a detail page: curve with the 5
periods, 7-day moving average for weight, optional goal as a dashed line, and the history list with
swipe-to-delete and undo.

## Context you need

- Repo (T-003 `measurements.ts`): `addMeasurement`, `updateMeasurement`, `deleteMeasurement`,
  `listMeasurements(db, kind, { since })`, `latestByKind(db)`. Values are stored in **kg / % / cm**.
- Kinds and order: `MEASUREMENT_KINDS` in `src/domain/enums.ts`. Units: `settings.weightUnit`
  (`kgToUnit`/`unitToKg`), `settings.lengthUnit` (`cmToUnit` + add `unitToCm` in `calc.ts`), bodyfat in %.
- Goal: `settings.weightGoalKg` (exists); add `measurementGoals: Partial<Record<MeasurementKind, number>>`
  to `Settings` for the other kinds (stored in canonical units).
- Charts: `LineChart` with `showMovingAverage` and `goal` (T-052); `movingAverage(points, 7)` adapter.
  `PeriodControl` / `periodStart`.
- Primitives: `Sheet`, `Field` (numeric keypad `keyboardType="decimal-pad"`, French decimal comma
  accepted: replace `,` → `.` on parse), `Toast` with undo, `EnumPicker` (T-042) for the kind, date input
  from T-002 (or the picker T-053 chose).
- Photo: same pipeline as T-042 (copy to `documentDirectory/measurements/<id>.jpg`).
- Weigh-in reminder lives in T-062; Health sync in T-113.

## Implementation plan

1. i18n: `body.title` « Mesures », `body.kinds.weight` « Poids », `bodyfat` « Masse grasse », `neck` « Cou », `shoulders` « Épaules », `chest` « Poitrine », `biceps_l` « Biceps G », `biceps_r` « Biceps D », `forearm_l` « Avant-bras G », `forearm_r` « Avant-bras D », `waist` « Taille », `hips` « Hanches », `thigh_l` « Cuisse G », `thigh_r` « Cuisse D », `calf_l` « Mollet G », `calf_r` « Mollet D »; `body.delta30` « sur 30 jours », `body.noValue` « — », `body.add` « Ajouter une mesure », `body.photos` « Photos de progression », `body.entry.title` « Nouvelle mesure », `body.entry.kind` « Mesure », `body.entry.value` « Valeur », `body.entry.date` « Date », `body.entry.note` « Note », `body.entry.photo` « Photo », `body.entry.save` « Enregistrer », `body.entry.invalid` « Entre une valeur valide. », `body.detail.goal` « Objectif », `body.detail.setGoal` « Définir un objectif », `body.detail.goalHint` « Ligne pointillée sur la courbe », `body.detail.history` « Historique », `body.detail.deleted` « Mesure supprimée », `body.detail.ma7` « moyenne 7 jours ».
2. `src/components/body/format.ts` (pure, tested): `displayValue(kind, canonical, settings)` → `{ value:
   number; unit: 'kg'|'lb'|'%'|'cm'|'in'; text: string }`, `parseInput(kind, text, settings)` → canonical
   number | null, `trend(list)` → `'up' | 'down' | 'flat'` (compare last vs previous, threshold 0.1),
   `delta30(list, now)` → `number | null`.
3. `src/components/body/MeasurementEntrySheet.tsx`: props `{ kind?: MeasurementKind; onSaved }`;
   fields: kind (`EnumPicker`, pre-set when opened from a tile), value (`Field` numeric, unit suffix,
   autofocus), date (default now), note, photo; « Enregistrer » → `addMeasurement` → `Toast`. Also
   used in edit mode (`measurement` prop) → `updateMeasurement`.
4. `src/app/body/index.tsx`:
   - « Poids » `Card`: `numLg` latest (`displayValue`), `caption` « ↗︎ +0,8 kg sur 30 jours » (arrow +
     sign; `success`/`fail` are **not** used — weight direction is not a status), sparkline = `LineChart`
     height 48 without axes/tooltip (add a `sparkline` prop to `LineChart`), `IconButton +` → sheet
     with `kind = 'weight'`. Tap card → `/body/weight`.
   - Grid (2 columns) of 14 tiles: label `caption`, `num` latest or « — », trend arrow glyph; tap →
     `/body/[kind]`; long-press → entry sheet for that kind.
   - Row « 📸 Photos de progression » → `/body/photos` (T-061; disabled until it exists).
   - FAB-like `Button primary` « Ajouter une mesure » at the bottom (sheet with kind picker).
5. `src/app/body/[kind].tsx`:
   - Title = kind label; `PeriodControl`; `LineChart` with `data` from `listMeasurements` since the
     period, `showMovingAverage` only for `weight`, `goal` from settings when set; headline = latest
     value, delta vs first of period.
   - « Objectif » row: current goal or « Définir un objectif » → `Sheet` with numeric `Field` → writes
     `weightGoalKg` / `measurementGoals[kind]`; « Retirer » clears.
   - History `FlatList` newest first: date, value, delta vs previous (« +0,3 kg »), note, photo thumb.
     Swipe left (`react-native-gesture-handler` `Swipeable`/`ReanimatedSwipeable`) → delete with
     `Toast` « Mesure supprimée — Annuler » 5 s (soft delete; undo = clear `deletedAt` via
     `updateMeasurement`). Tap row → edit sheet.
6. Wire `Shortcuts` (T-053) « Mesures » → `/body`.

## Acceptance criteria

- [x] Adding « 78,4 » kg with the unit set to lb stores `unitToKg(78.4, 'lb')` and displays « 78,4 lb »; switching units in settings re-displays correctly.
- [ ] The Poids card shows the latest value, the 30-day delta with the right sign and arrow, and a sparkline; the grid shows « — » for kinds without data.
- [ ] Detail page for weight draws dimmed raw points and a solid MA7 line; the goal appears as a dashed line once set and disappears when cleared.
- [x] All 15 kinds accept entries (no limit, no lock icon).
- [ ] Swipe-delete removes the row and « Annuler » within 5 s restores it (row reappears, chart updates).
- [x] Bodyfat displays with « % » and no unit conversion; lengths follow `lengthUnit` (cm/in).
- [x] `format.test.ts` covers displayValue/parseInput for kg/lb/cm/in/%, trend, delta30; `bun run check` passes.

## Out of scope

- Progress photos gallery/comparator → T-061. Weigh-in reminder → T-062. Apple Health / Health Connect weight sync → T-113.

## Notes (filled by the implementer)

- Body home/detail/entry/goal sheets built on existing primitives (Sheet, Field, EnumPicker, LineChart+sparkline, Toast+undo); goals stored as `weightGoalKg` + new `measurementGoals` (settings v3); undo clears `deletedAt` via `restoreMeasurement` (tested).
- Photos row is disabled until T-061; reminder row skipped (T-062); existing `body.*` keys kept, only the ticket's missing keys added FR+EN.
// TODO(visual): check Poids card delta arrow/sign, sparkline rendering, and « — » tiles on /body.
// TODO(visual): check weight detail MA7 vs dimmed raw points, goal dashed line set/clear, and history swipe-delete + 5 s undo toast.
