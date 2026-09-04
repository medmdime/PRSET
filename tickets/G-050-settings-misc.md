# G-050 · Settings index, about, licences, integrations, back button, segmented rows, Strava queue key

- **Status:** done
- **Epic:** E12 Completeness pass (2026-09-04)
- **Depends on:** G-001, G-002
- **Spec:** `docs/screens/08-settings.md` lines 60-75, 335-360, 395-430
- **Estimate:** S

## Goal

Close the small settings gaps in one pass. Every numbered item is independent; do them all. Only touch the files listed in Context (plus `src/i18n/*.json` when a key is missing).

## Context you need

`src/app/settings/{index,about,licenses,integrations}.tsx`, `src/components/settings/{SettingsBack,VersionFooter,SegmentedRow,StravaQueue}.tsx`, `src/lib/links.ts` or constants file, `scripts/` (add `licenses:build`), `package.json` scripts, `expo-constants`, i18n `settings.pages.integrations.healthSection`, `strava.queueTitle`.

## Implementation plan

1. `about.tsx`: delete the `soon` helper; the store-review fallback opens a real store URL constant per platform (`STORE_URL_IOS` / `STORE_URL_ANDROID` in the links file) and shows `common.error` on failure; wordmark `size={32}`; terms/privacy point to `${REPO_URL}/blob/main/docs/legal/…` until the site is live; the Support row has the 💛 leading mark (also in `index.tsx`).
2. `SettingsBack.tsx`: `IconChevronLeft` 24 `c.t1` (no glyph); `router.canGoBack() ? router.back() : router.replace('/settings')` (index falls back to `/(tabs)/profile`).
3. `VersionFooter.tsx`: no `'0.1.0'` / `'0'` literals; fall back to `Constants.expoConfig?.version` or hide the footer.
4. `licenses.tsx`: list generated from `package.json` by a `scripts/build-licenses.ts` (`bun run licenses:build` writing `src/data/licenses.json`), imported statically; add the script to `catalog:build` or `check` so it cannot drift.
5. `integrations.tsx`: SANTÉ section label (`settings.pages.integrations.healthSection`) above `HealthCard`.
6. `SegmentedRow.tsx`: inline 56-pt row, label flex 1 left, control `width: 120` right, caption under the label.
7. `StravaQueue.tsx`: heading `strava.queueTitle`.
8. Keep the `/settings/sharing` route name and amend `docs/screens/08-settings.md` S6 to say `/settings/sharing`.
9. Every settings page (index and sub-pages) renders its back control on the LEFT through `Screen back` (G-001), not `SettingsBack` in the right-hand accessory; `SettingsBack` may become a thin wrapper or be deleted once unused (keep the `canGoBack` fallback logic in whichever survives).

## Acceptance criteria

- [x] `grep -n "common.soon\|soon" src/app/settings/about.tsx` → 0; `grep -n "‹" src/components/settings/SettingsBack.tsx` → 0.
- [x] `ls src/data/licenses.json scripts/build-licenses.ts`; `grep -n "0.1.0" src/components/settings/VersionFooter.tsx` → 0; `grep -n "healthSection" src/app/settings/integrations.tsx` ≥ 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings; new pure logic has a test.

## Notes (filled by the implementer)

- Done all 9 items in the Context files: `Screen back` (left) on index/about/licenses/integrations; `SettingsBack` kept as a thin `IconChevronLeft 24` wrapper with the `canGoBack` fallback for the other settings pages (units/workout/appearance/notifications/data/backup/danger/faq/support/plates/sharing), which parallel scope rules forbade touching — a follow-up ticket should migrate them to `Screen back`.
- `STORE_URL_IOS` uses an App Store search URL (no store ID assigned yet); terms/privacy point at `${REPO_URL}/blob/main/docs/legal/` though `docs/legal/` does not exist yet.
// TODO(visual): human check of SegmentedRow 120-pt control (3-option sharing row may squeeze), 💛 leading on Support rows, SANTÉ label spacing, and the generated 82-row licences list.
