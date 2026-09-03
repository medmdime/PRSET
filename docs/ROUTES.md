# Route map (expo-router, `src/app`)

Keep these paths; tickets reference them. `(tabs)` is the only group; everything else is a stack
screen pushed over the tabs (modals/sheets are components, not routes, unless noted).

| Route | File | Ticket |
|---|---|---|
| `/` | `index.tsx` — splash gate: onboarding or tabs | T-070 |
| `/(tabs)` | `(tabs)/_layout.tsx` — 5 tabs | T-004 |
| `/(tabs)` Accueil | `(tabs)/index.tsx` | T-050 |
| `/(tabs)/routines` | `(tabs)/routines.tsx` | T-030 |
| `/(tabs)/workout` Séance hub | `(tabs)/workout.tsx` | T-011 |
| `/(tabs)/exercises` | `(tabs)/exercises.tsx` | T-040 |
| `/(tabs)/profile` | `(tabs)/profile.tsx` | T-053 |
| `/onboarding/*` | `onboarding/{index,intro,profile,questionnaire,permissions,import,backup,done}.tsx` | T-070 |
| `/logger` active workout (full screen, slides from bottom) | `logger/index.tsx` | T-012 |
| `/logger/summary` | `logger/summary.tsx` | T-021 |
| `/logger/celebration` | `logger/celebration.tsx` | T-022 |
| `/logger/share` | `logger/share.tsx` | T-023 |
| `/logger/reorder` | `logger/reorder.tsx` | T-020 |
| `/exercise/picker` (selection mode, `?mode=workout|routine`) | `exercise/picker.tsx` | T-013 |
| `/exercise/[id]` | `exercise/[id].tsx` | T-041 |
| `/exercise/edit` (`?id=` to edit) | `exercise/edit.tsx` | T-042 |
| `/workout/[id]` detail | `workout/[id].tsx` | T-051 |
| `/routine/[id]` detail | `routine/[id].tsx` | T-032 |
| `/routine/edit` (`?id=`) | `routine/edit.tsx` | T-031 |
| `/routine/programs` + `/routine/program/[id]` | `routine/programs.tsx`, `routine/program/[id].tsx` | T-033 |
| `/profile/edit` | `profile/edit.tsx` | T-053 |
| `/profile/calendar`, `/profile/history` | `profile/calendar.tsx`, `profile/history.tsx` | T-055 |
| `/profile/records` | `profile/records.tsx` | T-056 |
| `/body` measurements home, `/body/[kind]`, `/body/photos`, `/body/compare` | `body/…` | T-060, T-061 |
| `/settings` + sections | `settings/index.tsx`, `settings/{backup,units,workout,appearance,notifications,privacy,integrations,data,about,support,danger}.tsx` | T-110, T-091 |
| `/import` (`?source=hevy|strong`) | `import/index.tsx`, `import/mapping.tsx`, `import/progress.tsx` | T-071 |

Deep links (T-112): `prset://workout/{id}` → `/workout/[id]`, `prset://routine/{id}` → `/routine/[id]`,
`prset://routine/import` → import sheet, `prset://localhost/strava` → OAuth callback (T-100).
