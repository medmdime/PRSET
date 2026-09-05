# J-006 · Accueil: native large title with the streak flame in the header's top-right

- **Status:** done
- **Epic:** E15 Device feedback round 2 (2026-09-05)
- **Depends on:** J-001, H-013
- **Spec:** `docs/screens/02-home.md`, board §5.x Accueil
- **Estimate:** XS

## Goal

The streak chip sits in the content under the title. The user wants it in the native header, top-right (like the gear
on Profil), and the title as a native large title (as on Profil) — same for the Séance hub.

## Context you need

`src/app/(tabs)/(home)/_layout.tsx`, `src/app/(tabs)/(home)/index.tsx`, `src/components/home/StreakBadge.tsx`,
`src/app/(tabs)/(workout)/_layout.tsx` (verify), `src/components/ui/IconButton.tsx` (`variant="header"` sizing as reference).

## Implementation plan

1. `(home)/_layout.tsx`: `headerRight: () => <StreakBadge compact />` (36-pt tall pill, flame + count, opens the same sheet).
2. `index.tsx`: remove the in-content `StreakBadge`; the first card starts right under the large title (`Screen` spacing).
3. Confirm the Séance hub's header is the same large title (no in-content title).

## Acceptance criteria

- [x] `grep -n "headerRight" "src/app/(tabs)/(home)/_layout.tsx"` = 1; `grep -c "<StreakBadge" "src/app/(tabs)/(home)/index.tsx"` = 0.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- `StreakBadge` gained a `compact` prop: a 36-pt header pill (same `s2` veil + hairline + `caption/t1` as `Chip`, proper `home.streakA11y` label) opening the same sheet; the shared `Chip` kit was left untouched (parallel mode). Séance hub needed no edit: native large title via `nativeHeaderOptions`, no in-content title (`Screen title=` is ignored since H-013).
- `bun run check` green (tsc + eslint 0 warnings, 664 pass / 0 fail). // TODO(visual): confirm the header pill spacing/collapse against the Profil gear on device.
