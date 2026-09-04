# G-052 · Support screen to spec (price fallback keys, thanks + again, loading, wordmark, hero bleed, label offset, tier emoji)

- **Status:** done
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
6. Hero: the glow is a soft vertical gradient nappe (GLOW.pink → periwinkle → transparent) BEHIND the text with no hard-edged ellipse or circle visible; title and body stay inside the 20-pt margins and never overlap the shapes; the ✕ sits at top-left inside the safe area on the nappe.
7. Tier cards: nothing clipped — `minHeight` instead of a fixed height, emoji 28 fully visible at the top, name headline, price `numLg`, description caption on 2 lines (`numberOfLines={2}`); the 3 cards keep equal heights (`alignItems: 'stretch'`).

## Acceptance criteria

- [x] `grep -n "FALLBACK_PRICES\|4,99" src/monetisation/support/purchases.ts` → 0; `grep -n "support.priceFallback" src/app/settings/support.tsx` ≥ 1.
- [x] `grep -n "loading={busy}\|Wordmark size={28}\|-screenMargin" src/app/settings/support.tsx` ≥ 3.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- `TierOffer.price` is now `string | null`; offline fallback returns null prices so the screen resolves `support.priceFallback.*` (FR/EN keys already existed). No new i18n keys, no new deps, gradient via react-native-svg (STACK-listed) following the `onboarding/done.tsx` nappe pattern.
- ThanksState stays mounted for supporters; "Soutenir à nouveau" appends TierPicker + CTA below. `support.unavailable` only renders once offers loaded and unusable (no flash on open).
- // TODO(visual): hero gradient softness/✕ placement on the full-bleed 260-pt nappe, and tier-card equal heights/emoji visibility, need a human simulator pass — verified by code read only.
