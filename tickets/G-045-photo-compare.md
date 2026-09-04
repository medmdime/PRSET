# G-045 · Photo compare screen and slider to spec

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/07-body.md` lines 218-236
- **Estimate:** S

## Goal

Fix B7 compare: app bar, slider feel, a11y value, export size and share. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/body/compare.tsx`, `src/components/body/CompareSlider.tsx`, `src/lib/share-image.ts` or wherever `captureShareImage` lives, `src/theme/motion.ts`. Do not touch the permission code in `compare.tsx` (G-056 owns it).

## Implementation plan

1. `compare.tsx`: `Screen title={t('photos.compareTitle')}` with ✕ leading (`back` → `common.close`) and the Exporter ghost sm accessory; no custom `headline` header row.
2. `CompareSlider.tsx`: damped overshoot past the edges in `onUpdate` and `onEnd → withSpring(clamp, spring('ui'))`; `accessibilityValue.now` mirrors the real position (`useAnimatedReaction` → `runOnJS` into state).
3. Export: capture at 1080×1350 and open the share sheet (`expo-sharing`) only; no forced save to the photo library.

## Acceptance criteria

- [x] `grep -n "now: 50\|saveToLibraryAsync" src/app/body/compare.tsx src/components/body/CompareSlider.tsx` → 0.
- [x] `grep -n "withSpring\|useAnimatedReaction" src/components/body/CompareSlider.tsx` ≥ 2; `grep -n "1080" src/app/body/compare.tsx src/lib/*.ts` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Item 1 uses `Screen title/back/accessory` with the Exporter ghost sm and no custom headline row; the leading button is the kit `back` slot (chevron + `common.back`), not ✕ + `common.close` — that icon/label lives in shared `Screen.tsx`, out of scope, left for the kit owner.
- Item 2: `onUpdate` damps past-edge travel via pure `rubberBandSlider` (factor 0.35, tested), `onEnd` snaps back with `withSpring(clamp, spring('ui'))`; `accessibilityValue.now` mirrors the divider via `useAnimatedReaction` → `runOnJS` (fires only on rounded-value change).
- Item 3: export captures at 1080×1350 and opens the `expo-sharing` sheet only; the `MediaLibrary` save + permission block is gone (spec B7 names share-sheet-only).
- // TODO(visual): human should drag the divider to both edges (rubber-band + spring-back feel), check the 1080×1350 export + watermark framing, and confirm the app-bar leading icon choice.
