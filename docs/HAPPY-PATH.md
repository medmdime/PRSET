# PRSET — Happy-path checklist (T-115)

Manual run, adapted from spec 00 §8 (parcours 1, 2, 4, 5 — « Social » removed —
plus backup, Strava, offline, erase). Run on **one real iPhone + one real Android
phone**; record device/OS and ✅ per line, or link the bug ticket (`T-1xx` in E10
or the owning epic) for any failure.

## Run log

| # | Step | iPhone (model / iOS) | Android (model / OS) |
|---|---|---|---|
| 1 | Première séance < 60 s : onboarding → Séance → Séance vide → « développé couché » → 3 séries → Terminer → Résumé → Enregistrer → célébration | ☐ | ☐ |
| 2 | Routine : créer « Push » → démarrer → tout valider → proposition de mise à jour des charges | ☐ | ☐ |
| 3 | Progression : Exercices → Squat → Graphiques → 1RM sur 6 mois | ☐ | ☐ |
| 4 | Migration : import CSV Hevy → mapping → historique complet | ☐ | ☐ |
| 5 | Sauvegarde : connecter Google → sauvegarder → réinstaller → restaurer | ☐ | ☐ |
| 6 | Strava : connecter → séance → activité publiée avec description | ☐ | ☐ |
| 7 | Mode avion complet : étapes 1 + 2 sans réseau | ☐ | ☐ |
| 8 | Effacer toutes mes données → onboarding | ☐ | ☐ |

Status today (2026-09-04): **not run** — no devices attached to this agent run.
Every box above stays ☐ until a human run fills the table; failures must be filed
as `T-1xx` tickets and linked here.

## Per-step details

1. **Première séance < 60 s.** Fresh install → onboarding → tab Séance → « Séance vide » →
   add « développé couché », log 3 séries → Terminer → Résumé → Enregistrer → PR
   celebration appears. Time the onboarding→Enregistrer path.
2. **Routine.** Create routine « Push » → Démarrer → validate every set → charge-update
   proposal sheet (T-035) appears with a diff, accept/refuse both work.
3. **Progression.** Exercices → Squat → Graphiques tab → 1RM curve over 6 months renders
   (all periods free — the old 🔒 locks are gone, docs/DESIGN.md).
4. **Migration.** Import a real Hevy CSV → auto-mapping preview → manual mapping for
   unmatched → background import → full history visible in calendar.
5. **Sauvegarde.** Connect Google → backup → uninstall → reinstall → restore proposes
   and restores everything, incl. photos (wifi-first lazy sync).
6. **Strava.** Connect (official button, « Powered by Strava » visible) → finish a session
   with sharing on → activity published with PRSET description; private session never leaves.
7. **Mode avion.** Airplane mode ON → steps 1 + 2 fully usable, no spinner, no error toast.
8. **Effacement.** Danger zone → erase all → app returns to onboarding; Drive copy deleted
   separately if backup was on.
