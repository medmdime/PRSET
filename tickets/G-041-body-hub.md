# G-041 · Body hub screen to spec (reminder row, back, one empty state, tile quick-add, skeleton, sparkline, delta tone, no bottom CTA, health caption, font scale)

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/07-body.md` lines 20-68
- **Estimate:** S

## Goal

Make the Mesures hub match the wireframe. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/body/index.tsx`, `src/components/body/WeightCard.tsx`, `src/components/ui/{Screen,Skeleton,Card}.tsx`, `src/store/settings.ts` (`notifWeighIn`, health source), i18n `body.reminderRow`, `body.reminderValue`, `body.reminderOff`, `body.healthSource`.

## Implementation plan

1. `Screen back` on the hub.
2. Add the "Rappel de pesée" row after the photos row (same Card + chevron pattern): value from `notifWeighIn` (`body.reminderValue` days + time) or `body.reminderOff`; tap opens the weigh-in reminder sheet (G-046 builds it as `WeighInReminderSheet` in `src/components/body/`; if it does not exist yet, push `/settings/notifications` and say so in Notes).
3. Empty data renders either the `EmptyState` or the card + tiles, never both (keep the card with `body.noWeightYet` + `body.emptyCta`).
4. Tapping an empty tile opens the quick-add for that kind (B2), not the detail.
5. Loading: skeleton card + 4 skeleton tiles while data is `undefined`.
6. `WeightCard.tsx`: sparkline height 60; delta caption `success` when moving toward `goalKg`, else `t3`.
7. Remove the full-width "Ajouter une mesure" primary CTA at the bottom; render `body.healthSource` caption under the card when Health is the source of truth.
8. Tiles `minHeight` 88, or 104 when `fontScale >= 1.3`.

## Acceptance criteria

- [x] `grep -n "body.reminderRow\|body.healthSource\|fontScale" src/app/body/index.tsx` ≥ 3.
- [x] `grep -n "height={60}\|success" src/components/body/WeightCard.tsx` ≥ 2.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- All 8 items done. Reminder row pushes `/settings/notifications`: `WeighInReminderSheet` (G-046) does not exist yet, per the ticket's fallback.
- Empty state: dropped the standalone `EmptyState` (it rendered alongside the card); the card now shows `body.noWeightYet` + a `body.emptyCta` button, tiles show "—".
- New pure `isMovingTowardGoal` in `src/components/body/format.ts` drives the delta `success`/`t3` tone; tested in `format.test.ts`.
- // TODO(visual): skeleton card/tiles, reminder-row layout, delta success tone, and tile height at font scale ≥ 1.3 need a human eye on device.
