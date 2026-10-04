# M-017 · Réglages: one list in a sheet, Strong's tree, the missing settings

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-012
- **Spec:** `docs/STRONG-PARITY.md` §7, `docs/screens/08-settings.md`, `src/store/settings.ts`
- **Estimate:** L

## Goal

Settings is a single grouped list (value on the right, chevron) inside the settings sheet; every sub-page pushes
inside the sheet. Controls are native: switches, native menus for short choices, pushed checkmark lists for long ones.

## Tree (sections and rows)

- **Général** — Notifications · Santé (Apple Health / Health Connect) · Avancé
- **Apparence** — Thème
- **Journal d'entraînement** — Minuteur de repos · Calculateur d'échauffement · Série précédente · Disques (plates inventory, bar)
- **Unités et langue** — Langue · Poids · Poids des mensurations · Distance · Taille · Début de la semaine
- **Données** — Sauvegarde Google Drive · Exporter les séances · Exporter les mensurations · Importer (Hevy / Strong) · Strava
- **Aide** — Aide et FAQ · Noter l'app · Nouveautés · Confidentialité · Conditions · Licences
- footer — "{{count}} séances enregistrées" · version · Zone de danger
- sheet header right action — "Soutenir" (switches to the Soutenir tab)

## New settings (each: key in `useSettings` with a default, FR + EN strings, domain support, tests)

| Key | Values | Effect |
|---|---|---|
| `unfinishedAlertMin` | off · 5 · 10 · 15 · 30 · 60 · 120 | local notification when an active workout has had no input for that long |
| `restIncrementS` | 5 · 10 · 30 (keep 15 as PRSET's default) | step of the ± buttons of the rest timer |
| `restTimerMode` | `banner` · `inline` | where the running timer shows (implemented in M-019) |
| `restByType` | seconds or off, for work / warm-up / drop sets | default rest per set type; work = today's `restDefaultS` |
| action "apply to every routine" | — | writes the defaults into all routines, behind a confirm |
| `previousSource` | `all` · `sameRoutine` | which past workout feeds the "previous" column |
| `oneRmFormula` | `epley` · `brzycki` · `hybrid` | used by every 1RM in the app (`src/domain`) |
| `volumeDumbbellsDouble` | bool | dumbbell exercises count weight × 2 in volume |
| `volumeBodyweight` | bool × 2 (weighted, assisted) | bodyweight ± load counts in volume (needs a body weight; falls back to load only) |
| `historyStartDate` | date or off | stats and charts ignore workouts before it |
| `showExamplePrograms` | bool | bundled programs group on Séance |
| `showRoutineUpdatePrompt` | bool | the "update the routine" proposal after a session |
| `liveActivityEnabled` | bool | rest-timer Live Activity / Android timer notification |
| `healthCalorieRate` | off · 150 · 200 · 250 · 300 kcal/h | active energy written with a workout |
| export options | include rest timers, include notes; which measurements | passed to the exporters |

Warm-up calculator rows (formula, plate rounding) are added by M-019 with the feature.

## Implementation plan

1. `settings/index.tsx` becomes the grouped list; existing pages are re-homed under the tree (units pages split
   into one row each with a native menu; workout page split into its rows). Routes over ~150 lines are extracted.
2. Add the keys with defaults and a settings migration (existing users keep today's behaviour: `restIncrementS` 15,
   `oneRmFormula` epley, `previousSource` all, switches at the current behaviour).
3. Wire each key where it acts: `src/domain` (1RM, volume, previous lookup, stats window), exporters, notifications,
   timer store. Every formula change has tests; changing a formula recomputes records through the existing
   `recomputeRecords` path, in the background, never blocking the UI.
4. "Nouveautés" renders `CHANGELOG.md` entries bundled at build time (a small generated JSON, no network).
5. Backup page: last sync time, "Synchroniser maintenant", "Tout resynchroniser" (confirm), existing restore entry.
6. Update `docs/screens/08-settings.md`; ids on every row (`ids.settings.<key>`).

## Acceptance criteria

- [ ] The tree above is what the sheet shows; no settings page is reachable only by an old path.
- [ ] Every new key has: default, migration, FR + EN labels, a test proving its effect (list of tests in Notes).
- [ ] Switching the 1RM formula changes the exercise records and charts after the background recompute (workflow test).
- [ ] `unfinishedAlertMin` schedules and cancels its notification (scheduler tested with the fake clock).
- [ ] A key that could not be wired is left out of the UI and listed in Notes — no dead switch ships.
- [ ] Screen spec updated; `bun test src/i18n` passes.
- [ ] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)
