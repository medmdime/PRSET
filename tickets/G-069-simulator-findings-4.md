# G-069 · Simulator findings, round 4 (back affordances, period controls, chart scale, warnings banner, captions)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-038, G-039, G-043, G-063, G-066, G-067
- **Spec:** `docs/screens/06-profile-stats.md`, `docs/screens/07-body.md`, `.agents/skills/expo-router/SKILL.md`
- **Estimate:** S

## Goal

Defects the tester saw on the profile sub-screens and the body detail on the simulator. Every numbered item is independent; do them all. Only touch the files listed in Context (plus i18n when a key is missing).

## Context you need

`src/app/profile/{calendar,history,records}.tsx`, `src/components/ui/Screen.tsx` (`back` prop), `src/app/body/[kind].tsx`, `src/components/charts/{LineChart,PeriodControl}.tsx` and `period.ts`, `src/components/dashboard/Dashboard.tsx` (read: how G-066 restricted the dashboard periods), `src/lib/date-caption.ts`, `src/app/_layout.tsx` + `src/lib/notifications.ts` (startup warnings), `src/components/home/WorkoutCard.tsx` (duration chip).

## Implementation plan

1. **Back affordances.** Calendar and History render a "Retour" ghost button at the bottom of the content (it scrolls away) and no app-bar back; Records has no back control at all (a deep link traps the user). All three use `Screen back` (chevron 44 at the top-left, before the title) and drop the footer "Retour" button; keep the footer CTA "Enregistrer une séance passée" on the calendar/history if the spec lists it, otherwise remove it too.
2. **Period controls.** The body measurement detail shows six options "1M 8S 3M 6M 1A Tout": each surface uses its own list — dashboard `8S 3M 6M 1A Tout`, exercise charts `1M 3M 6M 1A Tout`, body detail `1M 3M 6M 1A Tout` (spec 07). Give `PeriodControl` an `options` prop and pass the right list from each caller; no surface shows both `1M` and `8S`.
3. **Chart y-axis scale.** The weight chart draws the series as a flat band at the top because the y-axis starts at 0: the line/area charts scale the y-domain to `[min − pad, max + pad]` of the visible series (pad = 5 % of the range, at least one unit), including the goal line when present. Apply to `LineChart` (body detail, exercise charts, dashboard weight card); bar charts keep the zero baseline.
4. **Startup warnings banner.** The LogBox "Open debugger to view warnings" banner appears on every launch and covers the tab bar: eliminate the warnings at their source — run the app once, read the Metro console, and fix each one (expo-router route warnings, `expo-notifications` warnings triggered at import time — import it lazily only when scheduling, etc.). List each warning and its fix in Notes; never silence LogBox globally.
5. **Duration chip "0 min"** for a workout shorter than a minute: show "< 1 min" (`formatDurationHuman` for durations under 60 s) in the home/history cards and the detail stats.
6. **Records screen rows**: a "Premier record" caption is shown where the delta is null — fine — but the value column wraps for long values ("1 269,9 lb" on two lines at font scale 1.3): value `numberOfLines={1}` + `adjustsFontSizeToFit`.

## Acceptance criteria

- [x] `grep -n "back" src/app/profile/calendar.tsx src/app/profile/history.tsx src/app/profile/records.tsx` shows the Screen prop on all three; `grep -n "common.back" src/app/profile/calendar.tsx src/app/profile/history.tsx` → no footer button.
- [x] `grep -n "options" src/components/charts/PeriodControl.tsx` ≥ 1; `grep -n "'8S'" src/app/body/\[kind\].tsx src/components/exercises/page/ChartsTab.tsx` → 0.
- [x] `grep -n "domain\|yDomain\|min - \|pad" src/components/charts/LineChart.tsx` shows the data-driven y-domain; a test in `adapters.test.ts` or `LineChart.test.ts` covers it.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Items 1/2/3/5/6 done and grep/test-verified: `Screen back` on all three profile screens (calendar keeps its spec'd `calendar.logPast` footer; history's spec lists no footer CTA so its footer + now-dead `LogPastWorkoutSheet` were removed); body detail passes `BODY_PERIODS 1M·3M·6M·1A·Tout` and `ChartsTab` reuses shared `PeriodControl` (no surface shows `1M`+`8S` together); `lineYDomain` in `charts/adapters.ts` (pad = max(5 % range, 1 unit), goal included; bars untouched) is always passed to `CartesianChart`; sub-60 s durations render `< 1 min` via `formatDurationHuman`; record value has `numberOfLines={1}` + `adjustsFontSizeToFit`.
- Item 4 (warnings banner): no simulator/Metro available in this worktree environment, so no live warning list could be captured. Static audit found no import-time sources left: `expo-notifications` loads only lazily (`lib/notifications.ts`, `lib/notify-now.ts`, `lib/reminders.ts`), no `LogBox`/`console` silencing exists, all animation goes through Reanimated, and the `localhost/strava` route is an intentional OAuth landing. No global silencing added.
- // TODO(visual): human to confirm on simulator — (a) no LogBox banner on cold start, (b) app-bar back chevron on calendar/history/records with no footer Retour, (c) weight curve no longer pinned at zero, (d) `< 1 min` chip and unwrapped record values at font scale 1.3.
