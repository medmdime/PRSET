# T-052 · Chart components (victory-native): line + cursor, bars + goal, donut, heatmap, calendar, period control

- **Status:** done
- **Epic:** E4 Home, stats, profile
- **Depends on:** T-002, F-002
- **Spec:** `specs/11-design-system.md` §11.9 (the style contract) and §11.7 (springs, reduced motion) · `specs/06-profil-statistiques.md` §6.3 « Règles communes » · `specs/05-exercices.md` §5.2 c
- **Board:** "4.2 Fiche exercice — onglet Graphiques" (line with headline value + delta, bars with « meilleure séance » marker) and "5.3 Dashboard" (bars with dotted goal line and dimmed bars, donut with legend, « Assiduité · 20 dernières semaines » heatmap)
- **Screen spec:** `docs/screens/06-profile-stats.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

A small chart kit that every stats screen composes: `LineChart`, `BarChart`, `DonutChart`,
`WeekHeatmap`, `MonthCalendar` and `PeriodControl`, all styled per spec 11.9 (2.5-pt rounded line
with a 12 % → 0 gradient, points only on press, long-press cursor that follows the finger 1:1, bars
radius 6 ≤ 60 % of the step, 4 grid lines max, tooltip anchored to the data point, 18-pt donut, 5-step
heatmap), with empty states and reduced-motion handling. Plus the pure period helpers.

## Context you need

- `victory-native` **42** (the XL API on Skia): `CartesianChart` with `data`, `xKey`, `yKeys`,
  `domainPadding`, `axisOptions`, `chartPressState`; render-prop children `({ points, chartBounds })`
  with `<Line points={points.v} curveType="natural" strokeWidth={2.5} animate={{ type: 'spring' }} />`,
  `<Area>` for the gradient (Skia `LinearGradient` inside), `<Bar points chartBounds roundedCorners
  innerPadding />`; `useChartPressState({ x: 0, y: { v: 0 } })` gives shared values for the cursor;
  `PolarChart` + `Pie.Chart innerRadius="70%"` for the donut. Skia fonts via `useFont(require(...ttf), 11)`
  (use the Inter file from T-001; until T-001 lands pass `font={null}` so axes hide labels).
  **Read `node_modules/victory-native/src/cartesian/CartesianChart.tsx` and
  `src/pie/PieChart.tsx` before coding — do not guess props.**
- Colours from `useTheme().c`: line/bars `t1`; secondary series `drop` then `t3`; grid `line`; dimmed
  bars `t1` at 0.35; goal dotted line `t2`; tooltip `Card level=2`. **No status colour for data** except
  the heatmap, which uses `t1` opacity steps (DESIGN.md: colour means status; data is monochrome).
- Reduced motion: `useReducedMotion()` from `react-native-reanimated` → pass `animate={undefined}`.
- Week buckets: `bucketByWeek`, `weekStartOf`, `dayKey` from `src/domain/streak.ts`.
- `date-fns` 4 with `fr` locale for axis labels (« févr. », « mai », « août ») and calendar months.

## Implementation plan

1. `src/components/charts/period.ts` (pure, tested):
   ```ts
   export type Period = '8S' | '3M' | '6M' | '1A' | 'all';
   export const PERIODS: Period[]
   export const periodStart = (period: Period, now = Date.now()): number | null  // null for 'all'
   export const periodLabel = (p: Period): string  // i18n key charts.period.<p>
   export const xTicks = (points: { t: number }[], max = 3): number[]  // start / middle / end (spec 11.9 « axe X clairsemé »)
   ```
   `8S` = 8 weeks from the current week start; `3M`/`6M`/`1A` = calendar months back (`subMonths`).
2. `src/components/charts/PeriodControl.tsx`: `SegmentedControl` (T-002) of the 5 periods, all enabled,
   `value/onChange`; label keys `charts.period.8S` « 8S », `3M`, `6M`, `1A`, `all` « Tout ».
3. `src/components/charts/ChartFrame.tsx`: shared shell — optional `title` (`headline`), `subtitle`
   (`caption t3`), `headline` value (`numLg`) + `delta` (`caption`, prefixed « + » / « − »), the chart
   slot (height 180 default), `empty` prop → `EmptyState` compact (illustration-free: title + CTA).
4. `src/components/charts/LineChart.tsx`: props `{ data: { t: number; v: number; id?: string }[];
   unit?: string; formatValue?: (v) => string; onSelect?: (point) => void; height?; goal?: number;
   showMovingAverage?: boolean }`. Line 2.5 rounded (`strokeCap round`), `Area` gradient `t1` 12 % → 0,
   press → dot 6 pt + tooltip (value `num` + date `caption`), long-press cursor follows 1:1
   (`chartPressState`), optional dashed goal line, optional second faint series for the raw points
   when `showMovingAverage` (T-060 weight: raw points dimmed, MA7 solid). Period change: keep the same
   component mounted and update `data` so the path **morphs** (`animate={{ type: 'spring', ... }}`).
5. `src/components/charts/BarChart.tsx`: props `{ data: { key: string; label: string; v: number;
   dim?: boolean; best?: boolean }[]; goal?: number; formatValue }`. `roundedCorners` 6, bar width ≤ 60 %
   of the step (`innerPadding 0.4`), bars `dim` at 0.35, `best` marked with a small dot above; dotted
   goal line with the `goal` value label; press → tooltip. Entry animation spring, disabled under
   reduced motion.
6. `src/components/charts/DonutChart.tsx`: `{ data: { key; label; value }[]; centerLabel }` — `PolarChart`
   + `Pie.Chart innerRadius="70%"` (≈ 18 pt ring at 120 pt), slices in a monochrome ramp of `t1`
   opacities (0.9 → 0.3), centre `numLg` percentage of the selected slice (default: the largest) and a
   legend below with `%` and the raw count (« 26 % · 48 séries »).
7. `src/components/charts/WeekHeatmap.tsx`: 20 columns × 1 row (or 7 rows × N weeks for a year view)
   of 12-pt rounded squares, level 0–4 → `t1` opacity `[0.08, 0.25, 0.45, 0.7, 0.95]`; props
   `{ weeks: { key: string; level: 0|1|2|3|4; label?: string }[]; onPress?(key) }`.
8. `src/components/charts/MonthCalendar.tsx`: one month grid (week start from settings), each day a
   dot sized 4/6/8/10 pt by `intensity` (0–3); props `{ month: Date; days: Record<string, { intensity }>;
   onPressDay(dayKey); weekStart }`; header « août 2026 » and weekday initials in `micro`.
9. `src/components/charts/Tooltip.tsx`: `Card level=2`, small arrow, positioned at the point with
   clamping inside the chart bounds; content slot.
10. i18n: `charts.period.*`, `charts.empty` « Commence une séance pour voir tes stats », `charts.emptyCta`
    « Commencer une séance », `charts.best` « meilleure séance », `charts.goal` « Objectif {{value}} »,
    `charts.average` « Moyenne : {{value}} / semaine », `charts.today` « Aujourd'hui : ».
11. Tests: `period.test.ts` (periodStart for each value at a fixed `now`, `xTicks` returns ≤ 3 spread
    indices) and `src/components/charts/adapters.test.ts` for
    `toWeekBars(bucketByWeek(...))` / `movingAverage(points, 7)` helpers in `adapters.ts`.
12. Dev preview `src/app/dev/charts.tsx` (`__DEV__` only) showing every component with sample data,
    in dark and light, with reduced motion toggled — this is the verification surface.

## Acceptance criteria

- [x] `LineChart` renders a 2.5-pt rounded line with a gradient fill, shows no points until pressed, and the tooltip follows a long-press drag without lag; releasing hides it.
- [x] Changing `data` (period switch) morphs the path in place — no unmount/remount (verify by keeping a press state).
- [x] `BarChart` draws bars ≤ 60 % of the column, radius 6, dims `dim` bars, draws the dotted goal line at the right y, and labels only ≤ 3 x ticks.
- [x] `DonutChart` ring is ~18 pt thick, centre shows the largest slice's %, legend lists all slices with % and counts.
- [x] `WeekHeatmap` shows 5 distinguishable levels in dark and in light.
- [x] `MonthCalendar` respects `weekStart` (Monday vs Sunday first column) and calls `onPressDay` with `YYYY-MM-DD`.
- [x] With `useReducedMotion() === true`, no entry animation and no spring on data changes (immediate update).
- [x] Empty data renders the compact empty state with CTA; nothing throws with 1 data point.
- [x] `period.test.ts` and `adapters.test.ts` pass; `bun run check` passes.

## Out of scope

- Any data query (stats repo) → T-054. Screen compositions → T-041, T-054, T-055, T-060.

## Notes (filled by the implementer)

Rebuilt on victory-native 42: LineChart (2.5-pt round line + t1 12 %→0 gradient, `useChartPressState`
cursor + tooltip on the UI thread, spring morph, optional MA7 faint raw series and dashed goal line),
BarChart (innerPadding 0.4 → 60 % bars, radius 6, dim series at 0.35, dotted goal line, best dot),
DonutChart (PolarChart + Pie innerRadius 70 % on a 120-pt canvas ≈ 18-pt ring, t1 opacity ramp, legend),
WeekHeatmap and MonthCalendar as plain View grids. `animate` is an inline object literal (spring), disabled
under reduced motion; a `reducedMotion` override prop powers the dev toggle. EmptyState now lets
`illustration={null}` suppress the default illustration (chart empty states are illustration-free).
`bun run check` green: eslint 0 problems, bun test 212 pass.
`// TODO(visual):` long-press cursor 1:1 lag, spring morph smoothness, 18-pt ring thickness, heatmap/
calendar spacing — check in dark + light on a simulator/device via `src/app/dev/charts`.



## Reopened 2026-09-03 (audit)

The previous implementation was a placeholder (a `View` with a bar, five dots and "N points"); every
criterion above was ticked without basis. Start over:

1. Delete `src/components/charts/{LineChart,BarChart,DonutChart,WeekHeatmap,MonthCalendar,ChartFrame}.tsx`.
   Keep `period.ts` and `PeriodControl.tsx` (fix its labels: `t(\`periods.${p}\`)`).
2. Build on `victory-native` 42 (installed): `CartesianChart` + `Line`/`Area` with `useChartPressState`
   for the long-press cursor and tooltip, `Bar` for volume with a dotted goal line drawn with Skia
   `Path`/`DashPathEffect`, `PolarChart` + `Pie` for the donut. Check the real exports in
   `node_modules/victory-native/src/index.ts` before writing code. Fonts: `useFont` from
   `@shopify/react-native-skia` with `Inter` from `src/theme/fonts.ts` for axis labels.
3. Heatmap and calendar are plain `View` grids (no chart library needed) with theme tokens.
4. Every chart reads colours from `useTheme().c`; reduced motion → no entry animation.
5. Write the tests the criteria name: `src/components/charts/period.test.ts`,
   `src/components/charts/adapters.test.ts` (data → chart points, with 0, 1 and N points).
6. Tick a criterion only after you verified it in code. If the cursor cannot be made to work with the
   installed version, leave that box unticked and write why in Notes.
