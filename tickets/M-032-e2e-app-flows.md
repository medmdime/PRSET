# M-032 · End-to-end flows: the rest of the app

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-030
- **Spec:** `docs/screens/01-onboarding.md`, `02-home.md`, `04-routines.md` … `09-support-import-backup.md`
- **Estimate:** L

## Flows (`.maestro/<area>/`)

- **onboarding** — full path, skip path, back navigation, FR and EN.
- **home** — empty state, seeded list, card menu, delete + undo, streak sheet, workout detail.
- **routines** — create folder, create routine with each target kind, edit, duplicate, move, delete, reorder, programs → copy, export file → import file.
- **exercises** — search, filters, sort, exercise page (4 tabs), create/edit/archive custom exercise.
- **profile** — dashboard cards render with seed data, period switch, calendar, history, records filter.
- **body** — add measurement, goal, detail chart, photos add (simulator library) + compare.
- **settings** — every page opens; units switch changes logger display; theme switch; plates inventory; danger-zone wipe → onboarding.
- **data** — CSV import (fixture pushed to the simulator), export CSV/JSON reaches the share sheet.

## External services

Google Drive, Strava, RevenueCat and Health need real accounts and system dialogs. They are **not** automated:
their logic is covered by unit/workflow tests against fakes, and their UI by the manual checklist in
`docs/HAPPY-PATH.md` (M-050). Flows only assert the disconnected state of each card.

## Acceptance criteria

- [ ] One passing flow file per bullet above on iOS; the `smoke` subset also passes on Android.
- [ ] `docs/TESTING.md` coverage table has a row for every screen spec file; uncovered elements are listed by name.
- [ ] Every bug found is fixed with a test or filed and linked in Notes.

## Notes (filled by the implementer)
