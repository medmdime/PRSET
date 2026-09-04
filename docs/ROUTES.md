# Route map (expo-router, `src/app`)

Keep these paths; tickets reference them. `(tabs)` is the only group; everything else is a stack
screen pushed over the tabs (modals/sheets are components, not routes, unless noted).
This table lists every route file — if you add or delete one, update it here (G-063).

## Tab stacks (H-013)

Each tab is a group hosting its own native `Stack`, so the tab root gets a
large native title and pushes keep native headers. Group names vanish from
URLs: `(tabs)/(workout)/workout.tsx` is still `/(tabs)/workout`. Shared
header styling (transparent blurred chrome, `t1` tint, chevron-only back,
Cabinet Grotesk 34 large title) lives in each `(tabs)/(…)/_layout.tsx`;
`src/app/(tabs)/_layout.tsx` only owns the `Tabs` + custom tab bar.

| Route | File | Ticket |
|---|---|---|
| `/` | `index.tsx` — splash gate: onboarding or tabs | T-070 |
| `/(tabs)` | `(tabs)/_layout.tsx` — 5 tabs | T-004 |
| `/(tabs)` Accueil | `(tabs)/(home)/index.tsx` (+ `_layout.tsx` Stack) | T-050 |
| `/(tabs)/routines` | `(tabs)/(routines)/routines.tsx` (+ `_layout.tsx` Stack) | T-030 |
| `/(tabs)/workout` Séance hub | `(tabs)/(workout)/workout.tsx` (+ `_layout.tsx` Stack) | T-011 |
| `/(tabs)/exercises` | `(tabs)/(exercises)/exercises.tsx` (+ `_layout.tsx` Stack, native search bar) | T-040 |
| `/(tabs)/profile` | `(tabs)/(profile)/profile.tsx` (+ `_layout.tsx` Stack) | T-053 |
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
| `/settings` + sections | `settings/index.tsx`, `settings/{backup,backup/restore,units,workout,appearance,notifications,integrations,data,about,faq,licenses,plates,sharing,support,danger}.tsx` | T-110, T-091 |
| `/import` (`?source=hevy\|strong`) | `import/index.tsx`, `import/mapping.tsx`, `import/progress.tsx` | T-071 |
| `/dev/{kit,charts,seed,silhouette}` (`__DEV__` only) | `dev/…` | — |
| system redirect | `+native-intent.tsx` — `redirectSystemPath` via `parseAppLink`/`routeFor` | G-063 |
| unmatched route | `+not-found.tsx` — `EmptyState` + link to `/(tabs)/workout` | G-063 |

Deep links (T-112): `prset://workout/{id}` → `/workout/[id]`, `prset://routine/{id}` → `/routine/[id]`,
`prset://routine/import` → import sheet, `prset://localhost/strava` → OAuth callback (T-100).
