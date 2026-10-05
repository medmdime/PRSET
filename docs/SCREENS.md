# Screen specifications — index

Zone-by-zone written wireframes for every screen (same style as `specs/13-maquettes-logger.md`):
layout top to bottom with sizes from `src/theme/tokens.ts`, every tappable element with its French
label, its i18n key and its behaviour, states (empty / loading / offline / error), accessibility.

**Tabs (M-011, M-027):** Profil · Historique · Séance · Exercices · Soutenir, on the app's own tab bar. The routines list is no
longer a tab: it is pushed from Séance and will be merged into it (M-015). `docs/STRONG-PARITY.md` maps each
screen to its target.

**Rule for implementers:** a screen is built from its spec file below + its ticket. Labels come from
`src/i18n/fr.json` (already complete — search the key before adding one). When a spec here and an
older spec in `specs/` differ, this folder wins (it applies `docs/ARCHITECTURE.md` §7).

| File | Screens | Tickets |
|---|---|---|
| [`screens/01-onboarding.md`](screens/01-onboarding.md) | splash gate, intro, profile, questionnaire, permissions, import question, backup proposal, end | T-070 |
| [`screens/02-home.md`](screens/02-home.md) | Historique tab (the journal, called Accueil before M-011), streak sheet, workout detail | T-050, T-051, T-024, M-014 |
| [`screens/03-logger.md`](screens/03-logger.md) | hub Séance, logger, exercise picker, set-type popover, keyboard, rest timer, plate calculator, minimised banner, reorder, workout settings, finish modal, summary, routine-update sheet, celebration, share image | T-010 → T-025, T-035 |
| [`screens/04-routines.md`](screens/04-routines.md) | routines tab, editor, target editor, detail, programs, program page, share/import, folder sheets | T-030 → T-034 |
| [`screens/05-exercises.md`](screens/05-exercises.md) | exercises tab, exercise page (4 tabs), custom exercise form | T-040 → T-045 |
| [`screens/06-profile-stats.md`](screens/06-profile-stats.md) | profile, edit profile, dashboard (8 cards), calendar, history, all records | T-052 → T-056 |
| [`screens/07-body.md`](screens/07-body.md) | measurements home, entry sheet, detail, progress photos, comparator, reminders | T-060 → T-062 |
| [`screens/08-settings.md`](screens/08-settings.md) | Réglages index and every section: backup, units, workout, appearance, notifications, sharing, integrations (Strava card), data, about, danger zone | T-110, T-111, T-080, T-082, T-100, T-101 |
| [`screens/09-support-import-backup.md`](screens/09-support-import-backup.md) | support screen + Accueil card, CSV import flow, Drive restore flow, permission explanations, generic copy (toasts, dialogs, empty states, errors) | T-091, T-071, T-072, T-082, T-005 |

Template for new screens: [`screens/_TEMPLATE.md`](screens/_TEMPLATE.md).
Dictionary maintenance: edit `src/i18n/fr.json` and `en.json` together (`bun test src/i18n` guarantees
they stay in sync). For bulk additions, drop `{ fr, en }` JSON files in `src/i18n/_drafts/` and run
`bun run i18n:merge`.
