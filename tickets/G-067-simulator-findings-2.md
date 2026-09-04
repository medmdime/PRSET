# G-067 · Simulator findings, round 2 (keyboard panel, set rows, exercise page, routines margins, folder a11y, tab hit areas)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-016, G-017, G-023, G-025, G-026, G-029, G-031, G-055, G-066
- **Spec:** `docs/DESIGN.md` board table (Numeric keyboard, Set table, Tab bar), `docs/screens/03-logger.md`, `docs/screens/04-routines.md`, `docs/screens/05-exercises.md`
- **Estimate:** S

## Goal

Defects the tester saw while driving the app on the simulator with seed data (unit = lb). Every numbered item is independent; do them all. Only touch the files listed in Context (plus i18n when a key is missing).

## Context you need

`src/components/logger/{NumericKeyboard,SetRow,SetTable}.tsx`, `src/theme/tokens.ts` (add a `keyboard` surface token: dark `rgba(29,32,39,0.94)`, light equivalent), `src/domain/calc.ts` (`formatNumber`, unit conversion), `src/components/exercises/page/{HistoryTab,ChartsTab,AboutTab}.tsx`, `src/components/exercises/page/charts-data.ts`, `src/app/exercise/[id].tsx`, `src/components/exercises/ExerciseMedia.tsx`, `src/app/(tabs)/exercises.tsx`, `src/components/exercises/ExerciseListView.tsx`, `src/app/(tabs)/routines.tsx`, `src/components/routines/FolderRow.tsx`, `src/components/ui/DragList.tsx`, `src/components/navigation/{AppTabBar,TabItem}.tsx`, i18n `workout.columns.*`, `workout.set.a11y*`.

## Implementation plan

1. **Keyboard panel is see-through.** The numeric keyboard container uses `c.s2` (a translucent veil), so the list shows through the keys. Give it an opaque board surface: new token `c.keyboard` (dark `rgba(29,32,39,0.94)`, light `rgba(245,245,247,0.94)`) over a `BlurView intensity={30}`; keys stay `withAlpha(c.t1, 0.07)`. Keys expose `accessibilityRole="button"` with the digit as label (today "Touche 7" as a plain view); the stepper − / + are buttons too.
2. **Stepper value shows a raw float** ("154,3235835294143"). Format the displayed draft/stepper value with `formatNumber(value, locale, 1)` in the display unit; when a field is focused with only a placeholder, the draft shows the formatted placeholder (or stays empty per spec), never an unformatted conversion.
3. **Set index missing.** In the logger the SÉRIE column shows only "—": render the set number (1, 2, 3…) and the type pill (W/F/D) next to it as the board shows; "—" is only for the detail screen's type column.
4. **Field values clip** ("154,3" cut off in the KG field). Fields: `numberOfLines={1}`, `adjustsFontSizeToFit`, `minimumFontScale={0.8}`, horizontal padding ≤ 4; placeholders and previous values formatted with at most 1 decimal (`formatNumber(kgToUnit(x), locale, 1)`), never 2.
5. **Set row a11y label** reads "Série 1,  kilos,  répétitions, non validée": fill the values (or "vide") and use the user's unit (lb/kg) in the sentence.
6. **History tab header "KG"** while the unit is lb: the weight column header follows the unit (`workout.columns.weight` with `{{unit}}`, or `LB`/`KG` keys) in the exercise History tab, the logger SetTable and the workout detail table. Grep for the literal "KG" key usages.
7. **Charts headline wrong end.** The exercise chart card shows the oldest point as the current value with a negative delta; current = the most recent point (right end of the series), delta = current − previous best/point, tone by sign. Add a test in `charts-data.test.ts` with an ascending series.
8. **Duplicate silhouette** on the exercise page: the media header falls back to the silhouette AND the About tab draws it again. When the header shows the silhouette fallback, the About tab shows only the muscles line + steps (no second silhouette); when real media is present, About keeps its 160-pt silhouette.
9. **Exercises search.** Coming back from an exercise page re-opens the keyboard: the search field must not autofocus on return (autofocus only on first mount if the spec says so, else never). Also pressing the keyboard return key on the search made the app unresponsive to XCTest for a while ("main thread execution timed out"): check `onSubmitEditing` / `announceForAccessibility` / any synchronous work on submit and make sure nothing loops; keep the JS thread responsive (manual test: type "développé couché", press return, then scroll).
10. **Routines tab margins.** After G-029 the Explorer card and the folder header run edge to edge and the cards inside an expanded folder are shifted right and clipped: the whole list content sits inside a `paddingHorizontal: screenMargin` container (`Screen fixed` does not pad children), the `DragList` inside a folder uses the parent width (no extra horizontal margin or translate), and card widths never exceed the content width.
11. **Expanded folder swallows its children.** `FolderRow` marks the container accessible so VoiceOver (and the UI test runner) sees one element "[SEED] PPL, 4 routines, Routine [SEED] Push, …": only the header row is a button; the children are separate accessible elements (`accessible={false}` on the wrapper).
12. **Tab hit areas.** Taps on the label area of a tab item (bottom 10 pt) sometimes do nothing: the tab item Pressable covers icon + label with a minimum 44-pt height and `hitSlop` at the bottom to the safe-area edge.

## Acceptance criteria

- [x] `grep -n "keyboard" src/theme/tokens.ts` ≥ 2 (dark + light); `grep -n "BlurView\|c.keyboard" src/components/logger/NumericKeyboard.tsx` ≥ 2; `grep -n "accessibilityRole=\"button\"" src/components/logger/NumericKeyboard.tsx` ≥ 1.
- [x] `grep -n "formatNumber" src/components/logger/NumericKeyboard.tsx` ≥ 1; `grep -n "'fr', 2\|, 2)" src/components/logger/SetRow.tsx` → 0.
- [x] `grep -n "ascending\|most recent" src/components/exercises/page/charts-data.test.ts` ≥ 1; `grep -n "accessible={false}" src/components/routines/FolderRow.tsx` ≥ 1; `grep -n "screenMargin" src/app/\(tabs\)/routines.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Opaque `c.keyboard` token (dark + light) under `BlurView intensity 30`; SÉRIE cell now shows number + W/F/D pill (N = number only, trigger kept); all logger numbers via `formatNumber(x, locale, 1)`; `chartHeadline()` resolves current by timestamp with ascending-series tests; About hides its silhouette when header has no media; search announces on submit + dismisses keyboard; routines list wrapped in `screenMargin`, folder indent removed; folder wrapper `accessible={false}`; tabs get bottom `hitSlop`.
- // TODO(visual): human eye needed on simulator — keyboard opacity over scrolling list, no second silhouette on media-less exercise pages, routines margins/cards alignment, tab label-area taps, and the "développé couché" + return + scroll responsiveness test.
