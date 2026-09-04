# G-052 · Support screen to spec (price fallback keys, thanks + again, loading, wordmark, hero bleed, label offset, tier emoji)

- **Status:** todo
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/09-support-import-backup.md` lines 15-60
- **Estimate:** S

## Goal

Fix the support screen states. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/settings/support.tsx`, `src/components/support/{ThanksState,TierPicker}.tsx`, `src/monetisation/support/purchases.ts` (+ test), `src/components/brand/Wordmark.tsx`, i18n `support.priceFallback.*`, `support.tierLabel`.

## Implementation plan

1. `purchases.ts`: delete `FALLBACK_PRICES`; `fallbackOffers()` returns `price: null` so `priceOf()` resolves `support.priceFallback.*` (update tests).
2. "Soutenir à nouveau" keeps `ThanksState` mounted and appends `TierPicker` + CTA below it (`showThanks = supporterSince != null`).
3. CTA `loading={busy}`; the `support.unavailable` caption only when `offers != null && !available`.
4. Wordmark `<Wordmark size={28} />`; hero nappe bleeds edge to edge (negative `screenMargin` margins, no radius), 260 tall; `TierPicker` label `marginTop: space.xl`.
5. `ThanksState.tsx`: tier label gets its emoji (`EMOJI` map shared with `TierPicker`).

## Acceptance criteria

- [ ] `grep -n "FALLBACK_PRICES\|4,99" src/monetisation/support/purchases.ts` → 0; `grep -n "support.priceFallback" src/app/settings/support.tsx` ≥ 1.
- [ ] `grep -n "loading={busy}\|Wordmark size={28}\|-screenMargin" src/app/settings/support.tsx` ≥ 3.
- [ ] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [ ] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

-
