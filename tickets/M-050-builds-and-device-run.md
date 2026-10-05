# M-050 · Preview builds and the human device run (closes T-113, T-114, T-115)

- **Status:** todo
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** M-041, M-042
- **Spec:** `docs/RELEASE.md`, `docs/HAPPY-PATH.md`, `docs/PERFORMANCE.md`, `docs/MOTION.md`
- **Estimate:** M (agent) + one session of a human with an iPhone and an Android phone

## Needs a human

Expo account (`eas init`), Apple Developer and Play Console access, the secrets of `docs/RELEASE.md` §2, real Google
/ Strava / RevenueCat sandbox accounts, two phones. The agent prepares everything else and never ticks a device box.

## Implementation plan

1. Agent: `eas init`, env vars created from a checklist the owner fills, `eas build --profile preview` for both
   platforms, install links in Notes. Before building: declare French and English in the iOS bundle
   (`CFBundleLocalizations`) — system controls such as the date wheels are in English in the French app (seen in M-028).
2. Human, on both phones — fill the tables in place:
   - `docs/HAPPY-PATH.md` (8 steps),
   - the device rows of `docs/PERFORMANCE.md`,
   - the `// TODO(visual)` list collected from every E18 ticket (motion side-by-side with Strong included),
   - T-113 (Health permission sheet, workout written, weight round-trip), T-114 (Live Activity / Dynamic Island,
     Android timer notification with actions, behaviour after the app is killed).
3. Every failure becomes a ticket (`N-0xx`) linked from the table; fix, rebuild, re-run only the failed rows.
4. When all rows are ✅: set T-113, T-114, T-115 to `done` with the run date and devices.

## Acceptance criteria

- [ ] Preview builds installed on one iPhone and one Android phone (build ids in Notes).
- [ ] `docs/HAPPY-PATH.md` table fully ✅ with device and OS, filled by a human.
- [ ] No open `N-0xx` ticket of severity blocker.
- [ ] T-113, T-114, T-115 statuses updated in their files and in INDEX.

## Notes (filled by the implementer)
