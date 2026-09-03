# T-091 · Support screen (Yuka-style): 3 one-time levels 5 € · 10 € · 20 € via RevenueCat, restore, BMC link, entry points

- **Status:** done
- **Epic:** E8 Support (open-source model — no ads, no subscription)
- **Depends on:** T-110
- **Spec:** `docs/ARCHITECTURE.md` §1 (funding model) and §7 (spec 10 paywall replaced; "aucune publicité" kept), `specs/10-freemium-paywall.md` §10.4 only for the *screen anatomy* (visual header, one clear message, always closable — never blocking), `specs/11-design-system.md` §11.10 (copy rules)
- **Board:** — (no board section; reuse the celebration's black + glow treatment for the header)
- **Screen spec:** `docs/screens/09-support-import-backup.md` (layout, every element, label + i18n key, states) — read before the plan
- **Estimate:** M

## Goal

PRSET is free, ad-free and open source. Like Yuka, the user can choose to support the project once,
at the level they want — **Petit soutien 5 €**, **Soutien moyen 10 €**, **Grand soutien 20 €** — from a
calm screen reachable from Réglages and À propos, and from a dismissible card on Accueil after the
10th saved workout. Supporting unlocks nothing; the app only says thank you and remembers the
supporter status. People outside the stores can use the Buy Me a Coffee link.

## Context you need

- Read `docs/ARCHITECTURE.md` §1/§7, `src/store/settings.ts` (`supporterSince`, `supporterTier`,
  `supportCardDismissedAt` exist), `src/i18n/fr.json › support.*` (all strings exist: title, body,
  choose, small/medium/large, oneTime, thanks, since, restore, bmc, cardTitle/Body/Cta/Dismiss),
  `src/components/ui` (Card, Button, Text, Screen, Toast, ConfirmDialog).
- Library: `react-native-purchases` v10 (installed). Verify in `node_modules/react-native-purchases`:
  `Purchases.configure({ apiKey })`, `Purchases.getOfferings()`, `Purchases.purchasePackage(pkg)`,
  `Purchases.restorePurchases()`, `Purchases.getCustomerInfo()`, `PURCHASES_ERROR_CODE.PurchaseCancelledError`.
  Keys: `EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (`.env.example`).
- RevenueCat dashboard setup (document in the ticket Notes for the maintainer, not code): three
  **consumable** products `prset_support_small` (4,99 €), `prset_support_medium` (9,99 €),
  `prset_support_large` (19,99 €) on both stores, one offering `support` with packages identified
  `small` / `medium` / `large`. No entitlements are needed (nothing to unlock) — supporter status is
  derived from `customerInfo.nonSubscriptionTransactions`.
- No ads exist anywhere in the app; never add any. No subscription products. Never block a flow
  behind this screen (spec 10.4 "n'est jamais bloquant").
- Scope fence: no server, no receipts stored beyond RevenueCat, no analytics.

## Implementation plan

1. `src/monetisation/support/purchases.ts`:
   ```ts
   export type SupportTier = 'small' | 'medium' | 'large';
   export const TIER_PRODUCT_IDS: Record<SupportTier, string> = { small: 'prset_support_small', medium: 'prset_support_medium', large: 'prset_support_large' };
   export function configurePurchases(): boolean            // idempotent; false when no key for the platform (dev without keys). NO appUserID: RevenueCat anonymous ids only (docs/STACK.md §0); never call logIn/logOut.
   export async function loadTiers(): Promise<{ tier: SupportTier; price: string; pkg: PurchasesPackage }[]>   // from offering 'support'; falls back to static prices "4,99 €" etc. when offline/unconfigured (buttons disabled)
   export async function support(tier: SupportTier): Promise<'purchased' | 'cancelled' | 'error'>
   export async function restore(): Promise<{ supporter: boolean }>
   export function applyCustomerInfo(info: CustomerInfo): { supporterSince: number | null; supporterTier: SupportTier | null }   // pure: highest tier among nonSubscriptionTransactions, earliest purchaseDate
   ```
   `support()` on success → `useSettings.set({ supporterSince: supporterSince ?? Date.now(), supporterTier: max(existing, tier) })`
   and returns `'purchased'`; cancellation is silent. Call `configurePurchases()` once from the root
   layout after the DB gate (guarded: skip silently when keys are missing).
2. `src/monetisation/support/purchases.test.ts` — `applyCustomerInfo` with a fake `CustomerInfo`
   (no transactions → null; one medium → medium; small then large → large, earliest date kept).
3. Route `src/app/settings/support.tsx` (`Screen` without title, custom header with ✕ always visible):
   - Header: black + pink/periwinkle glow (`GLOW`, same treatment as the celebration), wordmark
     "PRSET", `Text variant="h"` `support.title`, `body` `support.body`.
   - `Text variant="micro" tone="t3"` `support.choose`, then three `Card`s in a row (or stacked on
     narrow widths): tier name (`support.small/medium/large`), price (`numLg`, from `loadTiers()`),
     a one-line thank-you hint; the medium card is pre-selected (`edge` border), tap selects.
   - One `Button size="lg"` "Soutenir — {{price}}" → `support(selected)`; success → thanks state
     (`support.thanks`, gold disc from tokens `GOLD`, `haptics.success`) replacing the cards, with
     `support.since` formatted with date-fns fr; error → Toast `common.error`.
   - Below: `support.oneTime` caption, ghost `Button` `support.restore` → `restore()` → Toast,
     link `support.bmc` → `WebBrowser.openBrowserAsync(process.env.EXPO_PUBLIC_BMC_URL)`.
     Store-policy guard: the external link is rendered only when
     `SHOW_EXTERNAL_DONATION_LINK[Platform.OS]` is true (`src/monetisation/support/policy.ts`,
     default `{ ios: true, android: true }`). If App Review objects to the link (guideline 3.1.1 /
     3.2.2), flip `ios` to false and ship — the IAP tiers alone are review-safe.
   - Already a supporter (`supporterSince != null`): show the thanks state first, with a small
     "Soutenir à nouveau" ghost button revealing the cards (repeat support is allowed — consumables).
4. Entry points:
   - Réglages: row `settings.support` (T-110's list) → `/settings/support`; À propos: same row.
   - `src/components/home/SupportCard.tsx` (used by T-050's marker): shown on Accueil after the 3rd
     workout card when `totals(db).workouts >= 10 && supporterSince == null && (supportCardDismissedAt == null || now − supportCardDismissedAt > 30 days)`;
     `Card` with `support.cardTitle/cardBody`, `Button size="sm"` `support.cardCta` → route, ghost
     `support.cardDismiss` → `supportCardDismissedAt = now()`. Never shown in the logger, summary,
     celebration, onboarding or settings.
5. i18n: all keys exist in `fr.json`/`en.json` (`support.*`); add `support.again` ("Soutenir à nouveau" / "Support again") and `support.cta` ("Soutenir — {{price}}" / "Support — {{price}}").
6. Lint guard: importing `react-native-purchases` outside `src/monetisation/support/**` is an error
   (`no-restricted-imports` entry in `eslint.config.js`).

## Acceptance criteria

- [ ] Without RevenueCat keys the screen renders with static prices, buttons disabled, and a caption "Bientôt disponible" — no crash, no error toast on open. // TODO(visual): data path tested (`loadTiers` fallback test), CTA disabled + caption + no-toast verified by code read — needs a keyless simulator run.
- [ ] With keys and a sandbox account, buying each tier completes, shows the thanks state, sets `supporterSince` (first purchase only) and `supporterTier` (highest); cancelling shows nothing.
- [ ] "Restaurer mes achats" on a reinstalled app with a previous purchase restores supporter status.
- [ ] The Buy Me a Coffee link opens the in-app browser at `EXPO_PUBLIC_BMC_URL`. // TODO(visual): `openBrowserAsync(BMC_URL)` wired + platform-gated — needs a device tap.
- [ ] The Accueil card appears only after 10 saved workouts, never for supporters, and stays hidden 30 days after "Pas maintenant". // TODO(visual): rule unit-tested (`domain/support.test.ts`), mount after 3rd card by code read — needs a 10-workout device run.
- [ ] ✕ is always visible; nothing in the app is gated by support; grep shows no "ads", "AdSlot" or subscription code. // TODO(visual): grep half verified clean (only hit is a "reactive subscriptions" comment); ✕ unconditional in JSX — needs a human eye.
- [x] `bun test src/monetisation` passes; `bun run check` passes.

## Out of scope

- Any ad SDK (never). Subscriptions (never). Paywalled features (never). Server-side receipt
  validation (RevenueCat does it). Store listing texts → T-115.

## Notes (filled by the implementer)

- Built `purchases.ts` (configure/loadTiers/support/restore/applyCustomerInfo), `policy.ts` flag, `support.tsx` route, `SupportCard`, Réglages/À-propos/Accueil entries, and the RevenueCat lint quarantine. `check` green (298 tests).
- Deviations: `TierOffer.pkg` is nullable (no package exists offline — screen disables CTA); native modules load via dynamic `import()` so bun tests stay green; busy = disabled Button (no spinner prop); header uses theme bg + celebration glows (black in dark); step-5 keys already existed in FR+EN, no-op.
- Maintainer RevenueCat setup: 3 consumables `prset_support_small/medium/large` (4,99/9,99/19,99 €) on both stores, one `support` offering with packages `small/medium/large`, no entitlements (status from `nonSubscriptionTransactions`); keys in `EXPO_PUBLIC_REVENUECAT_IOS_KEY/_ANDROID_KEY`; flip `SHOW_EXTERNAL_DONATION_LINK.ios` to false if App Review objects.
- Only criterion 7 ticked (ran tests + check + greps); criteria 1–6 need sandbox/device/human eye — see `// TODO(visual)` notes above.
