# G-038 · Calendar screen to spec (today ring, a11y labels, 5 dot steps, single header, margins, locale) + hooks out of the routes folder

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/06-profile-stats.md` lines 188-216
- **Estimate:** S

## Goal

Fix the month calendar and remove the expo-router warning caused by hooks living under src/app. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/profile/calendar.tsx`, `src/app/profile/use-calendar-months.ts` and `src/app/profile/use-history-sections.ts` (move both to `src/components/profile/`), `src/app/profile/history.tsx` (only the import path), `src/components/charts/MonthCalendar.tsx`, `src/components/calendar/CalendarDaySheet.tsx`, `src/lib/locale`, i18n `calendar.dayA11y*`, `calendar.emptyDay`.

## Implementation plan

1. Move the two hooks out of `src/app/profile/` (expo-router warns "missing default export" for them) into `src/components/profile/`, update imports.
2. `MonthCalendar.tsx`: today cell ringed `c.edge` hairline; cell `accessibilityLabel` from `calendar.dayA11y` (count + volume) / `calendar.dayA11yEmpty` with the date `d MMMM`; dot 6–12 pt over 5 volume steps (`intensityOf` 0–4 in the hook, `dot = 6 + intensity * 1.5`); delete the duplicated month `headline` (calendar.tsx already renders it).
3. `calendar.tsx`: `paddingHorizontal: screenMargin` on `topRow`, `loading`, `list`, `footer`; month volume `formatWeight(…, { tonnes: true, locale })`.
4. `CalendarDaySheet.tsx`: empty day uses `calendar.emptyDay`.

## Acceptance criteria

- [x] `ls src/app/profile/*.ts` → no files (only .tsx routes); `grep -rn "use-calendar-months\|use-history-sections" src/app/profile/*.tsx` shows `@/components/profile/…` imports.
- [x] `grep -n "calendar.dayA11y\|c.edge" src/components/charts/MonthCalendar.tsx` ≥ 2; `grep -n "space.lg" src/app/profile/calendar.tsx` → 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Moved both hooks with `git mv` to `src/components/profile/`; imports updated in `calendar.tsx`/`history.tsx`. Pure `intensityOf` (now 0–4 over quintiles) and `calendarDotSize` live in new `src/domain/calendar.ts` per the every-formula-in-domain rule, tested by `calendar.test.ts`.
- `MonthCalendar` days carry `count`/`volumeKg` (optional so the dev preview still typechecks); today cell gets a `c.edge` hairline ring; duplicated month headline removed.
- `calendar.tsx` uses `screenMargin` (20) paddings and locale-aware `formatWeight` with `tonnes`; day sheet empty state uses `calendar.emptyDay` (keys already existed in FR+EN).
- All criteria verified by command; on-device pixel check of the today ring and 6–12 pt dots was not possible (no simulator).
