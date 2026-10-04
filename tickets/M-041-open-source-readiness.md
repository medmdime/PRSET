# M-041 · Open-source readiness: README, contributor docs, repository hygiene

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-040
- **Spec:** `README.md`, `CONTRIBUTING.md`, `LICENSE`, `LICENSES.md`
- **Estimate:** M

## Implementation plan

**README** (it still says "Pre-alpha… features are being built ticket by ticket", "279 exercises", Health "planned")

1. Top: one-sentence pitch, 4–6 screenshots (from the M-033 baselines) and one short screen capture of logging a set.
2. Sections in this order: what it is · features · install (store links when live, build from source) · run locally
   (verified from a fresh clone on a clean machine/CI) · project structure · how it is tested (three layers, commands)
   · architecture in one diagram (routes → stores → repositories → SQLite; domain pure) · privacy (what leaves the
   phone: nothing by default) · contributing · credits · licence.
3. Every command in the README is executed in CI or by the implementer; none is aspirational.
4. FR version `README.fr.md` linked at the top (the product is French-first).

**Contributor docs**

5. `CONTRIBUTING.md` expanded: setup, the check, test layers, commit format, how to add an exercise / a translation /
   a screen, what will be refused. `CODE_OF_CONDUCT.md`, `SECURITY.md` (how to report, what counts),
   `.github/ISSUE_TEMPLATE/` (bug, feature, data), `PULL_REQUEST_TEMPLATE.md`, `CHANGELOG.md` (Keep a Changelog).
6. `CLAUDE.md` / `AGENTS.md` / `tickets/`: keep, with one README paragraph explaining the ticket-driven history.

**Hygiene — before the repository is made public**

7. Secret scan of the full history (`gitleaks detect`, run via its binary, not a dependency). Any hit: rotate the
   secret first, then decide on history rewrite with the owner — do not rewrite history unasked.
8. Licence audit: GPL-3.0 compatibility of every dependency (`LICENSES.md` is generated — check the list);
   exercise media: the README says animated media are "licensed separately" — confirm nothing non-redistributable
   is tracked, and that the app works (placeholders) for someone building without it.
9. Remove or ignore what is not source: `.omo/`, stray local folders; confirm `ios/`, `android/`, `.env` are untracked.
10. `package.json`: `private` stays true (not an npm package); description, keywords, bugs URL filled.

## Acceptance criteria

- [ ] A fresh clone on CI follows the README "run locally" block verbatim up to `bun run check` and passes.
- [ ] README has no statement contradicted by the code (status, counts, feature list) — checked line by line in Notes.
- [ ] `gitleaks` report attached in Notes: 0 findings, or findings listed with the action taken.
- [ ] Licence audit table in Notes; any incompatible item is filed as a blocker ticket.
- [ ] The five community files exist; issue and PR templates render on GitHub.

## Notes (filled by the implementer)
