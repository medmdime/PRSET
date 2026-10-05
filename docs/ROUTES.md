# Route map (expo-router, `src/app`)

Keep these paths; tickets reference them. `(tabs)` holds the five tab groups; everything else is a stack
screen pushed over the tabs (modals/sheets are components, not routes, unless noted).
This table lists every route file — if you add or delete one, update it here (G-063).

## Tabs

Five tabs, in this order: **Profil · Historique · Séance · Exercices · Soutenir**. The app opens on Séance.
The navigator is `Tabs` from `expo-router`; the bar is the app's own (`AppTabBar`, M-027 — the platform's bar was
tried in M-011 and the owner preferred ours). The tab layout also hosts the session sheet, drawn between the tab
screens and the bar.

Each tab is a group hosting its own native `Stack`, so the tab root gets a large native title and pushes keep
native headers. Group names vanish from URLs: `(tabs)/(workout)/workout.tsx` is `/(tabs)/workout`. Shared header
styling (transparent blurred chrome, `t1` tint, chevron-only back, large title in the display face) comes from
`nativeHeaderOptions` in each `(tabs)/(…)/_layout.tsx`; `src/app/(tabs)/_layout.tsx` only owns the tab navigator
and mounts the session overlay above it. Tab screens are transparent so the app-wide background shows through.

| Route | File | Ticket |
|---|---|---|
| `/` | `index.tsx` — splash gate: onboarding or tabs | T-070 |
| `/(tabs)` | `(tabs)/_layout.tsx` — the five tabs, the session sheet and the tab bar | M-011, M-027 |
| `/(tabs)/profile` Profil | `(tabs)/(profile)/profile.tsx` (+ `_layout.tsx` Stack) | T-053, M-013 |
| `/(tabs)/history` Historique (the journal of workouts) | `(tabs)/(history)/history.tsx` (+ `_layout.tsx` Stack) | T-050, M-014 |
| `/(tabs)/workout` Séance | `(tabs)/(workout)/workout.tsx` (+ `_layout.tsx` Stack) | T-011, M-015 |
| `/(tabs)/exercises` Exercices | `(tabs)/(exercises)/exercises.tsx` (+ `_layout.tsx` Stack, native search bar) | T-040, M-016 |
| `/(tabs)/support` Soutenir | `(tabs)/(support)/support.tsx` (+ `_layout.tsx` Stack) — renders `SupportScreen` | T-091, M-018 |
| `/routine` routines list (was a tab; pushed from the Séance header until M-015 merges it into Séance) | `routine/index.tsx` | T-030 |
| `/onboarding/*` | `onboarding/{intro,profile,questionnaire,permissions,import,backup,done}.tsx` | T-070 |
| `/logger` active workout (full screen, slides from bottom) | `logger/index.tsx` | T-012 |
| `/logger/summary` | `logger/summary.tsx` | T-021 |
| `/logger/celebration` | `logger/celebration.tsx` | T-022 |
| `/logger/share` | `logger/share.tsx` | T-023 |
| `/logger/reorder` (modal) | `logger/reorder.tsx` | T-020 |
| `/exercise/pick` (selection mode, `?mode=workout\|routine\|add\|replace\|return`) | `exercise/pick.tsx` | T-013 |
| `/exercise/[id]` | `exercise/[id].tsx` | T-041 |
| `/exercise/edit` (`?id=` to edit) | `exercise/edit.tsx` | T-042 |
| `/workout/[id]` detail | `workout/[id].tsx` | T-051 |
| `/routine/[id]` detail | `routine/[id].tsx` | T-032 |
| `/routine/edit` (`?id=`) | `routine/edit.tsx` | T-031 |
| `/routine/import` (modal sheet) | `routine/import.tsx` | T-034 |
| `/routine/programs` + `/routine/program/[id]` | `routine/programs.tsx`, `routine/program/[id].tsx` | T-033 |
| `/profile/edit` | `profile/edit.tsx` | T-053 |
| `/profile/calendar`, `/profile/history` | `profile/calendar.tsx`, `profile/history.tsx` | T-055 |
| `/profile/records` | `profile/records.tsx` | T-056 |
| `/body` measurements home, `/body/[kind]`, `/body/photos`, `/body/compare` | `body/…` | T-060, T-061 |
| `/localhost/strava` OAuth landing (cold-start) | `localhost/strava.tsx` | T-100 |
| `/settings` + sections | `settings/index.tsx`, `settings/{backup,backup/restore,units,workout,appearance,notifications,integrations,data,about,faq,licenses,plates,sharing,support,danger}.tsx` (`support` renders the same `SupportScreen` as the tab) | T-110, T-091 |
| `/import` (`?source=hevy\|strong`) | `import/index.tsx`, `import/mapping.tsx`, `import/progress.tsx` | T-071 |
| `/dev/{kit,charts,seed,silhouette}` (`__DEV__` only) | `dev/…` | — |
| system redirect | `+native-intent.tsx` — `redirectSystemPath` via `parseAppLink`/`routeFor` | G-063 |
| unmatched route | `+not-found.tsx` — `EmptyState` + link to `/(tabs)/workout` | G-063 |

## Presentation

Every route is either a **tab root**, a **push** on the stack it was opened from, or a **sheet**: the platform's own
modal over the screen you were on (page sheet on iOS, a modal sliding up on Android), with ✕ on the left, the title in
the centre and at most one action on the right. Sheets get their options from `sheetOptions()` in
`src/components/navigation/sheet.tsx` — never written inline — and draw their own copy of the app background
(`SheetBackground`).

| Presentation | Routes |
|---|---|
| Tab root | `(tabs)/(profile)`, `(history)`, `(workout)`, `(exercises)`, `(support)` |
| Sheet, one page (`detail`) | `/exercise/[id]`, `/exercise/pick`, `/routine/[id]`, `/routine/import`, `/workout/[id]`, `/profile/edit`, `/profile/calendar` |
| Sheet with its own pages (`stack`) | `/settings/*`, `/body/*` — ✕ on the first page; deeper pages have the back chevron and a ✕ on the right that closes the whole sheet |
| Push | `/routine` (list), `/routine/edit`, `/routine/programs`, `/routine/program/[id]`, `/exercise/edit`, `/profile/history`, `/profile/records`, `/import/*`, `/logger/*`, `/localhost/strava`, `/dev/*` |
| Overlay (not a route) | the session, mounted above the tab navigator (`WorkoutOverlay`) |

A sheet can open over another sheet (an exercise from a workout or a routine) and over the session.

Deep links (T-112): `prset://workout/{id}` → `/workout/[id]`, `prset://routine/{id}` → `/routine/[id]`,
`prset://routine/import` → import sheet, `prset://localhost/strava` → OAuth callback (T-100).
