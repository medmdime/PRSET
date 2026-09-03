# T-101 · Publish queue: description builder, guards, backoff, retry UI, summary toggle, one-time prompt

- **Status:** done
- **Epic:** E9 Strava
- **Depends on:** T-100, T-021
- **Spec:** `specs/16-integration-strava.md` §16.1 (guards), §16.2 (endpoint + fields), §16.3 (description format — "la description est le produit"), §16.4 (state + backoff), §16.5 (quotas, 429), §16.6 (privacy rules), §16.8 (edit → PUT, delete → warning), §16.9 last part (one-time prompt after the first workout), §16.11 (recette); `docs/ARCHITECTURE.md` §6
- **Board:** —
- **Screen spec:** `docs/screens/08-settings.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

When a workout is saved and Strava publishing applies, PRSET creates a `WeightTraining` activity on
Strava with a description that leads with the records, retries with backoff when offline or failing,
stops after 5 attempts with a visible "Réessayer" row in Réglages, never publishes a private workout,
never publishes twice, and never from a device other than the one that created the workout. Editing
the title/description updates the activity; deleting warns that Strava keeps it. After the very first
saved workout the summary/share step asks once "Publier aussi sur Strava ?".

## Context you need

- Columns on `workouts`: `stravaActivityId`, `stravaState` (`none | pending | sent | failed`),
  `stravaAttempts`, `stravaNextAttemptAt`. Add to `src/db/repo/workouts.ts`:
  `markStravaPending(db, id)`, `markStravaSent(db, id, activityId)`, `markStravaAttempt(db, id, { nextAttemptAt, failed })`,
  `listStravaDue(db, now)` (pending with `stravaNextAttemptAt <= now`, not deleted, `deviceId = thisDevice`),
  `listStravaFailed(db)`.
- Device guard: `deviceId()` (`src/lib/device.ts`). Auth/API: `getValidAccessToken`, `stravaFetch` from T-100.
- Formatting: `formatWeight(kg, unit)`, `formatDurationHuman`, `formatNumber` from `src/domain/calc.ts`;
  records for the workout: the `RecordHit[]` returned by `finishWorkout` are persisted as
  `pr_flags` on sets and rows in `personal_records` (`listRecords(db, { workoutId })` — add the
  `workoutId` filter if missing). Exercise names via `resolveExercise`.
- Endpoint: `POST https://www.strava.com/api/v3/activities` form fields `name`, `sport_type=WeightTraining`,
  `start_date_local` (ISO 8601 local, `date-fns` `formatISO(new Date(startedAt))`), `elapsed_time` (s),
  `distance=0`, `description`. Update: `PUT /api/v3/activities/{id}` with `name`, `description`.
- Settings: `stravaAutoPublish`, `stravaPromptShown`, `stravaConnected`. Per-workout override: add
  a transient field on the active-workout store / summary form `publishToStrava: boolean` pre-set to
  `stravaAutoPublish && visibility !== 'private'`.
- Backoff: `[60, 300, 1800, 7200, 43200]` s (1 min · 5 · 30 · 2 h · 12 h); max 5 attempts → `failed`.
  **429 does not increment attempts** — push to the next day (`+ 86400 s`).

## Implementation plan

1. `src/integrations/strava/description.ts` (pure, tested):
   ```ts
   export function buildDescription(input: { title: string; durationS: number; volumeKg: number; setCount: number; records: { exerciseName: string; kind: PrKind; value: number; weightKg?: number }[]; exercises: { name: string; workingSets: number; topWeightKg: number | null; measureType: MeasureType }[] }, unit: WeightUnit, locale: 'fr' | 'en'): string
   ```
   Exact shape of spec 16.3: line 1 `"{title} · {1 h 12}"`, blank, `Volume    12 450 kg` / `Séries    24` /
   `Records   2 🏆` (aligned with spaces, omit Records line when 0), blank, then up to **5** exercises
   `"{name padded}  {sets} × {top weight}"` with `🏆 {kind label} {value}` appended when that exercise
   holds a record (**exercises with records first**), then `"+ N autres"` if more, blank, `via PRSET`.
   No URL, no markdown. Bodyweight: `4 × +20 kg`; duration exercises: `3 × 1:00`.
2. `src/integrations/strava/backoff.ts` (pure, tested): `nextAttempt(attempts, now, status: 'error' | 'rate_limited')`
   → `{ nextAttemptAt, failed }`.
3. `src/integrations/strava/queue.ts`:
   ```ts
   export function shouldPublish(w: Workout, s: Settings, thisDevice: string, override?: boolean): boolean  // pure: connected, override ?? autoPublish, visibility !== 'private', deviceId match, stravaActivityId == null, state !== 'sent'
   export async function enqueueWorkout(db, workoutId, override?: boolean): Promise<void>   // markStravaPending when shouldPublish
   export async function processQueue(db): Promise<void>            // mutex; for each listStravaDue: build payload → POST; success → markStravaSent; 429 → nextAttempt('rate_limited'); auth revoked → stop, mark failed; other error → nextAttempt('error')
   export async function updateActivity(db, workoutId): Promise<void> // PUT when state === 'sent' and title/description changed (called from T-024 edit save)
   ```
   Triggers: after `finishWorkout` (from the summary save handler, T-021) → `enqueueWorkout` then
   `processQueue`; on `AppState` active → `processQueue` (mount in `src/app/_layout.tsx` next to the
   sync triggers).
4. Summary screen (T-021) addition: a `Toggle` row "Publier sur Strava" visible only when
   `stravaConnected`, disabled + off when visibility is Privée (caption "Les séances privées ne sont
   jamais publiées"), default from settings.
5. One-time prompt: on the share/celebration step after the **first** saved workout, if
   `!stravaConnected && !stravaPromptShown`: a `Sheet` with `strava.publishToo` / `strava.publishBody`,
   the official Connect button (T-100 `connectStrava()`), "Plus tard"; set `stravaPromptShown: true`
   either way (proposed once, never again — spec 16.9).
6. Settings (StravaCard slot from T-100): list of `listStravaFailed` workouts with title, date and a
   `Button size="sm"` "Réessayer" → reset attempts to 0, `markStravaPending`, `processQueue`.
   Never a notification for failures (spec 16.4).
7. Delete warning: in the workout delete `ConfirmDialog` (T-024/T-051), when `stravaState === 'sent'`
   add the line `strava.deleteWarning` (exists in i18n).
8. i18n additions: `strava.publishThisWorkout`, `strava.privateNeverPublished`, `strava.failedTitle`
   ("Publications en échec"), `strava.sent` ("Publiée sur Strava"), `strava.pending` ("En attente de
   publication"), `strava.viaPrset` ("via PRSET"), `strava.volume/sets/records`, `strava.others` ("+ {{count}} autres").

## Acceptance criteria

- [x] `bun test src/integrations/strava` passes: description snapshot for the spec 16.3 example (kg and lb variants, records first, 7 exercises → 5 + "+ 2 autres", no Records line when 0); backoff sequence 60 → 300 → 1800 → 7200 → 43200 then `failed` on the 6th; 429 keeps attempts unchanged; `shouldPublish` false for private / foreign device / already sent / not connected.
- [x] Queue test with `createTestDb` + mocked `stravaFetch`: due workouts are posted once; a network error schedules the next attempt; success stores `stravaActivityId` and `stravaState = 'sent'`; a second `processQueue` posts nothing.
- [ ] Manual (spec 16.11): finish a workout in airplane mode, go online → exactly one activity on Strava with the expected description; a private workout never reaches Strava; five consecutive failures show the "Réessayer" row and no more attempts; "Réessayer" publishes.
- [ ] Editing a published workout's title updates the Strava activity name.
- [ ] Deleting a published workout shows the warning line.
- [ ] The prompt appears exactly once, after the first saved workout, and never for connected users.
- [x] `bun run check` passes.
- [x] Tests added: `description.test.ts`, `backoff.test.ts`, `queue.test.ts`.

## Out of scope

- Importing activities (T-102). Server-side publishing (never). Publishing photos to Strava (V2).

## Notes (filled by the implementer)

- Guards/backoff/queue are unit-tested (`bun test src/integrations/strava`: 38 pass; full `bun run check` green, 375 tests, 0 lint warnings). Extra repo helper `markStravaRateLimited` added (429 must not increment attempts); UI wiring (summary enqueue/process, edit PUT, AppState drain, retry list, first-workout prompt gate) is code-reviewed only.
- Criteria 3–6 need a human/device (airplane round-trip, Strava dashboard, delete dialog, prompt timing) and stay unticked.
- // TODO(visual): check the Réglages retry list layout, the summary Strava toggle state, and the one-time prompt placement on the share screen against board §S7.
// TODO(visual): confirm the delete warning line renders in the home and logger ConfirmDialogs for `stravaState === 'sent'`.
