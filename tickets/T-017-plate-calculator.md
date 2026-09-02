# T-017 · Plate calculator 13.9: drawn bar, per side, inventory, Appliquer

- **Status:** done
- **Epic:** E1 Logger
- **Depends on:** T-015
- **Spec:** `specs/03-seance-logger.md` §3.6 (sheet: target on top, loaded bar with competition colours, "par côté : 1×20 + 1×5 + 1×2,5", bar weight + inventory from Réglages, ± buttons, "Appliquer" fills KG), `specs/13-maquettes-logger.md` §13.9 (anatomy, plates slide in from the edges spring 1,0/0,30, unreachable → orange remainder + closest suggestion "97,5 kg possible", bar weight = the exercise's), `specs/09-reglages.md` › Barre & plaques (bar 20/15/10/other; inventory pairs 25·20·15·10·5·2,5·1,25 × quantity), `specs/11-design-system.md` §11.1 (signature: the loaded bar), `specs/15-catalogue-exercices.md` §15.9 (`bar` field)
- **Board:** "Calculatrice de plaques" sheet ("Barre 20 kg", "100 kg total", drawn bar with red/yellow plates, "Par côté : 1 × 25 · 1 × 15", "Appliquer")
- **Screen spec:** `docs/screens/03-logger.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

From the keyboard's 🧮 key, a thicker sheet shows the target weight and a real barbell loaded with
competition-coloured plates for one side, recomputed live at each keystroke. If the inventory cannot
reach the target, the remainder is shown in orange with the closest reachable weight. "Appliquer"
writes the weight into the focused KG field.

## Context you need

- Domain: `computePlates(targetKg, barKg, inventory)` → `{ perSide, loadedKg, remainderKg, unreachable }`,
  `groupPlates`, `smallestIncrementKg`, `DEFAULT_INVENTORY` (`src/domain/plates.ts`, tested). Tokens:
  `PLATES` (kg → hex, name), add `BAR_STEEL` content colours if T-016 did not (`#E9E9E9 → #8F8F8F` gradient
  from the board's bar).
- Settings: `barKg` (global default), `plateInventory` (pairs). Exercise bar precedence:
  `exercise_prefs.barKg` ?? catalogue `bar` (`getCatalogExercise(id)?.bar`) ?? `settings.barKg` — put
  `resolveBarKg(prefs, catalogueBar, settingsBar)` in `src/domain/plates.ts` (pure, tested).
- Bridge from T-015: `openPlateCalculator(setId)` in `src/store/logger-ui.ts` (`plateCalcSetId`); the sheet
  reads the focused set's exercise, current draft/placeholder as initial target.
- Units: the sheet works in the user's unit for display (`kgToUnit`), computes in kg. With `lb`, the
  inventory is still in kg pairs (V1 simplification — note it in the sheet as "plaques en kg").
- Drawing: `react-native-svg` (simpler than Skia for static shapes): bar = a horizontal rect with the steel
  gradient (`LinearGradient`), collar, sleeve; plates = rounded rects standing on the sleeve, width proportional
  to kg (25 → 22 pt, 20 → 20, 15 → 18, 10 → 16, 5 → 12, 2.5 → 10, 1.25 → 8), height by kg (25/20/15/10 same
  large diameter 64 pt; 5 → 48; 2.5 → 40; 1.25 → 32), colour `PLATES[kg].hex` with a thin `c.line` stroke;
  white 5 kg plate gets a darker stroke so it shows on white sheets. Mirror the same plates on both sleeves.
  Each plate mounts with `spring('snappy')` translateX from the outer edge (Reanimated on an `Animated.View`
  wrapper per plate is fine; or Skia if already used in T-016 — either).
- UI kit: `Sheet` (`snapPoints ['70%']`, scrim true — it is a task on top of the keyboard), `Stepper`,
  `SegmentedControl` (bar 20 · 15 · 10 · autre), `Button`, `Text`.
- Scope fence: the inventory editor lives in Réglages (T-110); here "Inventaire de plaques…" opens a
  secondary sheet with a `Stepper` per plate size (0–10 pairs) writing `settings.plateInventory` — small
  enough to include, and T-110 reuses it (`src/components/settings/PlateInventorySheet.tsx`).

## Implementation plan

1. `src/domain/plates.ts` — add `resolveBarKg` + tests; add `closestReachable(targetKg, barKg, inventory)`
   (= `loadedKg` from `computePlates`; also the next reachable above) + tests.
2. `src/components/logger/BarbellDrawing.tsx` — `{ perSide: number[]; barKg: number; width?: number }` SVG as above.
3. `src/components/logger/PlateCalculatorSheet.tsx` — layout top→bottom: `SegmentedControl` bar (20 · 15 · 10 ·
   `settings.barKg` if different) + "Barre {{kg}} kg" caption; target row: `Stepper` (step = `smallestIncrementKg(inventory)`,
   min = bar) with the value in `numLg` and "kg total" (`plates.total` "kg total"); the drawing; line
   "Par côté : 1 × 25 · 1 × 15" (`plates.perSide` + `groupPlates`); when `unreachable`: line in `warm` tone
   "Reste non chargeable : 2,5 kg — 97,5 kg possible" (`plates.unreachableLine` with `closestReachable`);
   link "Inventaire de plaques…" → `PlateInventorySheet`; footer `Button` primary "Appliquer".
4. "Appliquer": `updateSet(setId, { weightKg: loadedKg })` (the loaded weight, not the unreachable target),
   `setDraft(formatted)`, dismiss, `haptics.light()`.
5. Changing the bar in the sheet: writes `setExercisePrefs(exerciseId, { barKg })` (spec 13.9: "the bar weight is the one defined for the exercise").
6. `src/components/settings/PlateInventorySheet.tsx` — list of 7 plate sizes with `Stepper` pairs 0–10, coloured
   dot per size (`PLATES`), writes `useSettings.set({ plateInventory })`.
7. Wire: T-015 toolbar 🧮 → `openPlateCalculator(setId)`; the sheet is mounted in `src/app/logger/index.tsx`
   and presents when `plateCalcSetId` is set.
8. i18n: `plates.total`, `plates.unreachableLine` "Reste non chargeable : {{rest}} — {{closest}} possible",
   `plates.barLabel` reuse `plates.bar`, `plates.inventoryTitle` "Inventaire de plaques", `plates.pairs` "{{count}} paires",
   `plates.kgOnly` "Inventaire en kg". EN.

## Acceptance criteria

- [x] 🧮 opens the sheet with the focused set's exercise bar (prefs → catalogue → settings) and the current value/placeholder as target.
- [x] 100 kg / bar 20 → drawing shows 25 + 15 per side, mirrored on both sleeves; text "Par côté : 1 × 25 · 1 × 15".
- [x] Each target change re-loads the bar live; plates animate in from the edges (spring, no bounce).
- [x] Inventory with a single pair of 25 and no 15: 150 kg is unreachable → orange line with the closest reachable value; "Appliquer" writes that reachable value.
- [x] Bar selector persists to `exercise_prefs.barKg` for that exercise.
- [x] Inventory sheet edits pairs per size and the calculator reacts immediately; persisted in settings.
- [x] Works in both registers; the white 5 kg plate is visible on both. `resolveBarKg` and `closestReachable` tested. `bun run check` passes.

## Out of scope

- Full Réglages › Barre & plaques page (uses this sheet) → T-110.
- lb plate inventories → V2 (note in Notes if asked).

## Notes (filled by the implementer)

Added `resolveBarKg`/`closestReachable` to `plates.ts` with tests, `BarbellDrawing` SVG with steel gradient and plate sizes/colors, `PlateCalculatorSheet` with bar segmented 20/15/10, target Stepper step smallestIncrement, live `computePlates` drawing, per-side grouped text, unreachable warm line, inventory link, Appliquer writes `weightKg` and draft, bar persists to `exercise_prefs`, `PlateInventorySheet` with per-size steppers, wired 🧮 via `plate-bridge`, mounted in logger, `bun run check` 150 pass.


