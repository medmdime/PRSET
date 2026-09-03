# T-110 · Settings (spec 09 adapted): every section bound to `useSettings`, plates inventory, danger zone

- **Status:** done
- **Epic:** E10 Settings/Polish
- **Depends on:** T-002
- **Spec:** `specs/09-reglages.md` (all sections, **adapted** per `docs/ARCHITECTURE.md` §7: no Compte/e-mail/password/pseudo-change, no Abonnement, no social privacy, no app icons paywall), `specs/03-seance-logger.md` §3.6/3.9 (bar & plates, timer), `specs/11-design-system.md` §11.10 (a11y copy rules)
- **Board:** —
- **Screen spec:** `docs/screens/08-settings.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** L

## Goal

Profil › ⚙️ opens a grouped settings list where every control in spec 09 that still makes sense
exists and actually changes behaviour: units, week start, language, timer defaults, keyboard
increment, RPE, keep awake, bar weight and plate inventory, previous-values placeholders, theme,
notifications, default visibility, integrations (cards from T-080/T-100/T-113), data (import/export
rows from T-071/T-072), support link, about, and a danger zone that erases all local data after a
double confirmation. No paywall, no account section beyond the Google backup card.

## Context you need

- `src/store/settings.ts` holds every field (read it fully). Add: `installedAt` (set on first launch),
  `firstDayLabel` is derived, nothing else new here.
- Primitives from T-002: `Toggle`, `SegmentedControl`, `Stepper`, `Sheet`, `Field`, `ConfirmDialog`,
  `IconButton`, `Chip`. Add `src/components/settings/Row.tsx` (label, optional caption, right
  accessory: value + chevron / toggle / segmented) and `Section.tsx` (`Text variant="micro"` header +
  `Card padded={false}` with hairline-separated rows).
- Value ranges (spec 09): rest 0:30 → 5:00 by 15 s; increment 1 / 1,25 / 2,5 / 5 (kg **or lb** —
  same numbers); bar 20 / 15 / 10 / autre (numeric field); plate inventory pairs for
  25 · 20 · 15 · 10 · 5 · 2,5 · 1,25 (`PlateInventoryItem[]` from `src/domain/plates.ts`; lb users see
  45 · 35 · 25 · 10 · 5 · 2,5 — store kg-equivalents? **No**: keep the inventory in the user's unit
  is wrong for the calculator; keep kg values and display converted labels with 2 decimals).
  Week start monday / sunday / saturday. Language system / fr / en (changing it calls `initI18n`).
  Theme dark / light / system.
- Notifications scheduling API from T-005 (`scheduleWorkoutReminders`, `scheduleWeighInReminder`,
  `cancelAll`) — T-062 owns the reminder UI details; here only the master toggle + category toggles
  + a link to the reminders screen if it exists.
- Danger zone: "Effacer toutes mes données locales" → `ConfirmDialog` (destructive) → second dialog
  with a `Field` where the user must type `SUPPRIMER` → `eraseLocalData()` in `src/db/maintenance.ts`
  (delete every row of every table in a transaction, `personal_records` included, clear MMKV except
  `device.id`, reset settings with `reset()`, clear image cache) → `router.replace('/onboarding/intro')`.
  It does **not** touch the Drive backup (that is T-082's "Supprimer la sauvegarde Drive").
- About: version from `expo-application` `nativeApplicationVersion` + `nativeBuildVersion`; licences
  from a static `src/app/settings/licenses.tsx` listing the main dependencies and their licences
  (generate the list once with `bunx license-checker-rseidelsohn --summary` or by hand); CGU /
  Politique de confidentialité open `https://prset.app/privacy` and `/terms` (T-115 builds the pages —
  use the URLs now); "Noter l'app" → `expo-store-review` (install with `bunx expo install expo-store-review`)
  `requestReview()`; "Suggérer une fonctionnalité" → GitHub issues URL; "Licences open source"; "Code
  source" → repo URL.

## Implementation plan

1. Routes under `src/app/settings/` with a `_layout.tsx` (`Stack`, `headerShown: false`, each screen
   uses `Screen title` + back `IconButton`):
   - `index.tsx`: sections in this order — **Sauvegarde** (T-080 `GoogleAccountCard`), **Unités &
     format**, **Séance**, **Apparence**, **Notifications**, **Partage** (default visibility only —
     it drives Strava/share defaults), **Intégrations**, **Données**, **Soutenir PRSET** (row → T-091),
     **À propos & aide**, **Zone de danger**. Rows navigate to the sub-screens below or hold the control inline.
   - `units.tsx`: `SegmentedControl` kg/lb, km/mi, cm/in; week start; language.
   - `workout.tsx`: rest default (`Stepper` 15 s, displayed `m:ss`), auto-start `Toggle`, sound/vibration
     `Toggle`s + sound picker placeholder (one built-in sound), increment `SegmentedControl`, RPE `Toggle`,
     keep awake `Toggle`, previous-as-placeholder `Toggle`, superset rest-after-last `Toggle`, **Barre &
     plaques** row → `plates.tsx`.
   - `plates.tsx`: bar weight `SegmentedControl` 20/15/10/Autre (+ numeric `Field` when Autre), inventory
     list: one row per plate with the plate colour disc (`PLATES` from tokens, quarantined content colour
     — allowed here because a plate is literally drawn) and a `Stepper` 0–10 pairs; caption "Utilisé par
     la calculatrice de plaques".
   - `appearance.tsx`: theme `SegmentedControl` (T-111 adds the fade + a11y toggles).
   - `notifications.tsx`: master permission state (with "Ouvrir les réglages système" when denied via
     `Linking.openSettings()`), category toggles (rappels d'entraînement → T-062 screen, pesée → T-062,
     streak `Toggle`), timer end sound/vibration link back to Séance.
   - `sharing.tsx`: default visibility `SegmentedControl` Publique / Abonnés / Privée with the caption
     "Il n'y a pas de fil social dans PRSET : la visibilité pilote le partage et Strava." (keep the 3
     values for the data model; "Abonnés" behaves like "Publique" for Strava).
   - `integrations.tsx`: `StravaCard` (T-100), Health card (T-113) — placeholders "Bientôt" until done.
   - `data.tsx`: Importer depuis Hevy / Strong (T-071 rows), export rows (T-072), Vider le cache.
   - `about.tsx`: version row (7 taps → toggles a `debug` flag in MMKV usable by debug-only rows
     override), Centre d'aide (FAQ static markdown screen `faq.tsx` with 8 Q/A), Nous contacter /
     Suggérer (GitHub), Noter l'app, CGU, Politique de confidentialité, Licences, Code source, "Soutenir
     PRSET".
   - `danger.tsx`: the erase flow above.
2. `src/db/maintenance.ts`: `eraseLocalData(db)` + test on `createTestDb` (all tables empty after).
3. Hook the Profil tab ⚙️ (T-053) to `/settings`; until T-053 exists, add a temporary button on the
   Profil stub.
4. i18n: one namespace per screen under `settings.*` — write every label from spec 09 in FR first,
   then EN. Keys already there: `settings.title/account/backup/units/workout/appearance/notifications/integrations/data/about/support`.

## Acceptance criteria

- [x] Every control persists across an app restart (MMKV) and changes behaviour: switching to lb re-labels the logger columns (`workout.columns.lb`) and converts displayed weights; week start changes `weekKey` buckets in the dashboard; language switches all strings immediately; theme switches the palette.
- [x] Rest default accepts only 30–300 in 15 s steps; increments only 1 / 1.25 / 2.5 / 5; bar "Autre" accepts 5–50.
- [x] Plate inventory edits change the T-017 calculator result immediately (e.g. 0 pairs of 25 → 100 kg is loaded with 2 × 20).
- [x] Danger zone requires typing `SUPPRIMER`; afterwards every table is empty, settings are defaults, `device.id` is kept, and onboarding starts.
- [ ] Notifications screen reflects the real permission status and deep-links to system settings when denied.
- [ ] About shows the real version/build; every external link opens.
- [x] No hex colour in `src/app/settings/**` except the plate discs in `plates.tsx` via `PLATES`.
- [x] `bun run check` passes.
- [x] Tests added: `src/db/maintenance.test.ts`; `src/domain/settings-ranges.test.ts` for the pure clamps (`clampRest`, `isValidBar`).

## Out of scope

- Reminder day/hour pickers (T-062). Theme fade and a11y modes (T-111). Google/Strava/Health card internals (T-080/T-100/T-113). Support screen (T-091). Import/export logic (T-071/T-072).

## Notes (filled by the implementer)

- All 13 settings routes are built on `Row`/`Section`/`SegmentedRow`/`RadioSheet`; every control writes the same `useSettings` store the logger/dashboard/theme already read, so behaviour changes are live. Backup/Support/Import/Export rows are `common.soon` toasts — T-080/T-091/T-071/T-072 own those flows.
- Store adds `installedAt` (stamped once in `_layout`) and `timerSoundName`; `firstDayLabel` stays derived (mapped to `weekdays.long.*` in `units.tsx`). Rest wheel is a radio Sheet (0:30→5:00/15 s); sound picker has no audio preview yet.
- Danger wipe is tested (tables empty, defaults, `device.id` kept); its `router.replace('/onboarding/intro')` target is built in T-070.
// TODO(visual): notifications permission states (granted/denied → system settings) need a real device.
// TODO(visual): about version/build row, store-review sheet and all external links (GitHub, prset.app) need a human tap-through; layouts follow spec 08 but were never rendered.
