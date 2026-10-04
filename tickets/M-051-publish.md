# M-051 · Publish 1.0: stores, public repository, release

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-050, M-043
- **Spec:** `docs/RELEASE.md`, `docs/STORE-LISTING.md`, `site/`
- **Estimate:** M

## Every step here is outward-facing: the owner confirms each one before it runs

1. Version `1.0.0` in `app.config.ts` and `package.json`; `CHANGELOG.md` entry.
2. Store assets from the M-033 baselines (6 dark + light, per `docs/STORE-LISTING.md`), FR and EN listings,
   privacy answers ("no data collected"), RevenueCat products approved.
3. `eas build --profile production` + `eas submit` for both platforms; TestFlight external group / Play closed track
   first, with a short tester list, for at least a few days of real workouts.
4. `site/` published (privacy, terms) — the store listings link to it.
5. Repository made public only after M-041's secret scan is clean; tag `v1.0.0`, GitHub release with the changelog
   and the Android APK attached.
6. README store badges and links updated once the listings are live.
7. After release: crash reports come only from the stores' own consoles (no SDK); note in `docs/RELEASE.md` how to
   read them and how a hotfix is cut.

## Acceptance criteria

- [ ] Both store submissions accepted (links in Notes).
- [ ] `v1.0.0` tag and GitHub release exist; repository is public.
- [ ] README links resolve; `site/` pages are reachable at the URLs used in the listings.

## Notes (filled by the implementer)
