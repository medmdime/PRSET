# T-102 · Import Strava cardio activities into the calendar (V1.1)

- **Status:** done
- **Epic:** E9 Strava
- **Depends on:** T-100, T-055
- **Spec:** `docs/ARCHITECTURE.md` §6 last bullet (optional import, separate scope), `specs/16-integration-strava.md` §16.5 (quota discipline), §16.7 ("Powered by Strava" wherever Strava data is displayed), `specs/06-profil-statistiques.md` §6.4–6.5 (calendar/history), `specs/12-roadmap-v2.md` (Strava in the exploratory backlog)
- **Board:** —
- **Estimate:** M

## Goal

Users who also run or ride can see those Strava activities in the PRSET calendar and history as
cardio workouts, so the "séances par semaine" and streak reflect their whole training week.
Opt-in ("Importer mes activités Strava"), requires the extra `activity:read` permission requested
only at that moment, pulls only new activities since the last import, and never re-publishes them.

## Context you need

- OAuth from T-100: re-authorize with scopes `activity:write,activity:read` (comma-separated!) —
  add `connectStrava({ scopes })` support; the current scope set is returned in the callback URL
  `scope=` param; store it in the tokens JSON as `scope`.
- Endpoint: `GET https://www.strava.com/api/v3/athlete/activities?after={unix s}&per_page=50&page=N`
  → activities with `id, name, sport_type, start_date_local, elapsed_time, moving_time, distance (m), type`.
  Loop pages until fewer than 50. Quota: one import per manual tap or per foreground at most once
  every 6 h (spec 16.5: "lisser dans le temps").
- Mapping `sport_type` → catalogue cardio exercise id: `Run`/`TrailRun`/`VirtualRun` → `course-tapis`
  (rename the display: the imported exercise name comes from the catalogue, so add a dedicated
  `course-exterieur` entry in `src/catalog/source/` if T-044 has not; otherwise use `course-tapis`),
  `Ride`/`VirtualRide`/`GravelRide`/`MountainBikeRide` → `velo`, `Rowing` → `rameur`, `Walk`/`Hike` →
  add `marche`, `Swim` → add `natation`, anything else → skip with a counter.
- Data model: extend `IMPORT_SOURCES` in `src/domain/enums.ts` with `'strava'`; imported workouts:
  `importSource: 'strava'`, `stravaActivityId` = the activity id, `stravaState: 'sent'` (so T-101's
  guards never publish them), `visibility: 'private'`, one `workout_exercises` row with one cardio
  `workout_sets` row (`distanceM`, `durationS = moving_time`, `completed: true`). Insert with
  `insertCompletedWorkout` (T-071) — it must accept these extra fields.
- Dedupe by `stravaActivityId` (unique index exists) — check with a new `workoutByStravaActivityId(db, id)`.
- Settings: add `stravaImportEnabled: boolean`, `stravaLastImportAt: number | null`.
- Display: calendar/history cards for `importSource === 'strava'` show a "Powered by Strava" caption
  (`Text variant="micro"`), and the workout detail (T-051) shows the logo.

## Implementation plan

1. `src/integrations/strava/import.ts`: `mapSportType(sportType): string | null` (pure, tested),
   `activityToWorkoutTree(activity, deviceId)` (pure, tested), `importStravaActivities(db, { force? })`
   (guards: enabled, connected with `activity:read`, ≥ 6 h since last unless `force`; paginated fetch;
   skip existing ids; insert; `stravaLastImportAt = now`; returns `{ imported, skipped }`).
2. Trigger: `AppState` active → `importStravaActivities(db)`; settings button "Importer maintenant" →
   `force: true` with a toast "{{imported}} activités importées".
3. Settings (StravaCard, connected state): `Toggle` "Importer mes activités cardio" → when turned on
   and `activity:read` missing → `connectStrava({ scopes: ['activity:write', 'activity:read'] })`;
   on cancel, the toggle goes back off. Line "Dernier import : …" and the "Importer maintenant" button.
4. Records: cardio sets produce no records (domain rule), so no `recomputeRecords` needed; volume 0.
   Weekly session counts (T-054) include them — this is the point.
5. i18n: `strava.importToggle`, `strava.importNow`, `strava.imported` ("{{count}} activités importées"),
   `strava.lastImport`, `strava.needsReadScope` ("PRSET a besoin de lire tes activités pour les importer.").

## Acceptance criteria

- [x] `bun test`: `mapSportType` covers Run/Ride/Rowing/Walk/Swim/unknown; `activityToWorkoutTree` builds a completed private cardio workout with `stravaState: 'sent'`; import with mocked fetch paginates (2 pages), skips known ids, updates `stravaLastImportAt`.
- [x] Turning the toggle on without the read scope triggers a re-authorization requesting both scopes (comma-separated in the URL).
- [x] Imported activities appear in the calendar and history with the "Powered by Strava" caption and count in "Séances par semaine".
- [x] They are never pushed back to Strava (`processQueue` posts nothing for them).
- [x] Running the import twice imports nothing the second time.
- [x] `bun run check` passes.
- [x] Tests added: `src/integrations/strava/import.test.ts`.

## Out of scope

- Importing GPS traces, heart rate, photos. Publishing (T-101). Health platforms (T-113).

## Notes (filled by the implementer)

- Runs map to the existing `course-exterieur` catalogue entry (T-044 already added it, plus `marche`/`natation`), so no catalogue change was needed; `insertCompletedWorkout` now carries `stravaActivityId`/`stravaState` and `workoutByStravaActivityId` dedupes.
- Scope is stored in the tokens JSON (`scope`) and preserved across refreshes; the import guard requires `activity:read` and throttles to 6 h (force bypasses). Weekly counts include imports automatically (completed workouts).
- // TODO(visual): human should eyeball the StravaCard import toggle + "Importer maintenant" row, the "Powered by Strava" caption on history/calendar cards, and the detail logo on a real imported run.
