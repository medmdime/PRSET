// One-time support via RevenueCat (ARCHITECTURE §1: Yuka-style funding —
// 5 € · 10 € · 20 € consumables, no ads, no subscription, nothing unlocked).
//
// Runtime note: `react-native` and `react-native-purchases` cannot load under
// bun (Flow syntax in react-native), and `purchases.test.ts` imports this
// module. So every native access here is a lazy dynamic `import()` (never
// executed by tests) plus `import type` (erased). Never add a static
// `react-native*` import to this file, and never `import('react-native')`
// either (see `configurePurchases`).

import type { CustomerInfo, PurchasesPackage, PURCHASES_ERROR_CODE } from 'react-native-purchases';

import { useSettings } from '@/store/settings';

export type SupportTier = 'small' | 'medium' | 'large';

export const SUPPORT_OFFERING_ID = 'support';

export const TIER_PRODUCT_IDS: Record<SupportTier, string> = {
  small: 'prset_support_small',
  medium: 'prset_support_medium',
  large: 'prset_support_large',
};

const TIER_RANK: Record<SupportTier, number> = { small: 0, medium: 1, large: 2 };

const TIERS: SupportTier[] = ['small', 'medium', 'large'];

export interface TierOffer {
  tier: SupportTier;
  /**
   * Localised store price. Null when the offering is missing/offline/unconfigured —
   * the screen resolves `support.priceFallback.*` and disables purchase.
   */
  price: string | null;
  /** Null when the offering is missing/offline/unconfigured — the screen then disables purchase. */
  pkg: PurchasesPackage | null;
}

/** Lazy native access (see header note). */
async function revenueCat() {
  const mod = await import('react-native-purchases');
  return { Purchases: mod.default, PURCHASES_ERROR_CODE: mod.PURCHASES_ERROR_CODE };
}

function envKeys(): { ios: string | undefined; android: string | undefined } {
  return {
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || undefined,
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || undefined,
  };
}

let configureStarted = false;

/**
 * Configure RevenueCat once (anonymous ids only — never logIn/logOut, STACK §0).
 * Returns false when no key is present (dev without keys); the support screen
 * then renders static prices with disabled buttons.
 */
export function configurePurchases(): boolean {
  if (configureStarted) return true;
  const { ios, android } = envKeys();
  if (!ios && !android) return false;
  configureStarted = true;
  void (async () => {
    try {
      const rc = await import('react-native-purchases');
      // The platform comes from the bundler (`process.env.EXPO_OS` is inlined
      // per platform), never from a lazy `import('react-native')`: that
      // evaluates every export of the package and is a fatal error on device.
      const os = process.env.EXPO_OS;
      const key = os === 'ios' ? ios : os === 'android' ? android : undefined;
      if (key) rc.default.configure({ apiKey: key });
      else configureStarted = false;
    } catch {
      configureStarted = false;
    }
  })();
  return true;
}

function fallbackOffers(): TierOffer[] {
  return TIERS.map((tier) => ({ tier, price: null, pkg: null }));
}

async function supportOffering() {
  const { Purchases } = await revenueCat();
  const offerings = await Purchases.getOfferings();
  return offerings.all[SUPPORT_OFFERING_ID] ?? offerings.current;
}

/**
 * Tier prices from the `support` offering. Returns `price: null` with
 * `pkg: null` when unconfigured, offline, or when the offering is missing.
 */
export async function loadTiers(): Promise<TierOffer[]> {
  const { ios, android } = envKeys();
  if (!ios && !android) return fallbackOffers();
  try {
    configurePurchases();
    const offering = await supportOffering();
    if (!offering) return fallbackOffers();
    return TIERS.map((tier) => {
      const pkg = offering.availablePackages.find((p) => p.identifier === tier) ?? null;
      return { tier, price: pkg?.product.priceString ?? null, pkg };
    });
  } catch {
    return fallbackOffers();
  }
}

function tierForProductId(productId: string): SupportTier | null {
  const found = (Object.keys(TIER_PRODUCT_IDS) as SupportTier[]).find((t) => TIER_PRODUCT_IDS[t] === productId);
  return found ?? null;
}

function maxTier(...tiers: (SupportTier | null)[]): SupportTier | null {
  let best: SupportTier | null = null;
  for (const t of tiers) {
    if (t != null && (best == null || TIER_RANK[t]! > TIER_RANK[best]!)) best = t;
  }
  return best;
}

/**
 * Derive supporter status from a CustomerInfo (pure): highest tier among
 * `nonSubscriptionTransactions`, earliest purchase date. No transactions →
 * nulls. Unknown product ids are ignored.
 */
export function applyCustomerInfo(info: CustomerInfo): { supporterSince: number | null; supporterTier: SupportTier | null } {
  let best: SupportTier | null = null;
  let since: number | null = null;
  for (const tx of info.nonSubscriptionTransactions ?? []) {
    const tier = tierForProductId(tx.productIdentifier);
    if (!tier) continue;
    if (best == null || TIER_RANK[tier]! > TIER_RANK[best]!) best = tier;
    const at = Date.parse(tx.purchaseDate);
    if (!Number.isNaN(at) && (since == null || at < since)) since = at;
  }
  return { supporterSince: since, supporterTier: best };
}

function isCancelled(e: unknown, codes: typeof PURCHASES_ERROR_CODE): boolean {
  if (typeof e !== 'object' || e == null) return false;
  const rec = e as { code?: unknown; userCancelled?: unknown };
  return rec.code === codes.PURCHASE_CANCELLED_ERROR || rec.userCancelled === true;
}

/** Buy one support tier. Cancellation is silent (`'cancelled'`); every other failure is `'error'`. */
export async function support(tier: SupportTier): Promise<'purchased' | 'cancelled' | 'error'> {
  try {
    configurePurchases();
    const { Purchases, PURCHASES_ERROR_CODE } = await revenueCat();
    const offering = await supportOffering();
    const pkg = offering?.availablePackages.find((p) => p.identifier === tier) ?? null;
    if (!pkg) return 'error';
    try {
      const result = await Purchases.purchasePackage(pkg);
      const derived = applyCustomerInfo(result.customerInfo);
      const s = useSettings.getState();
      useSettings.getState().set({
        supporterSince: s.supporterSince ?? derived.supporterSince ?? Date.now(),
        supporterTier: maxTier(s.supporterTier, tier, derived.supporterTier),
      });
      return 'purchased';
    } catch (e) {
      return isCancelled(e, PURCHASES_ERROR_CODE) ? 'cancelled' : 'error';
    }
  } catch {
    return 'error';
  }
}

/** Restore supporter status on a reinstalled app. Never throws. */
export async function restore(): Promise<{ supporter: boolean }> {
  try {
    configurePurchases();
    const { Purchases } = await revenueCat();
    const info = await Purchases.restorePurchases();
    const derived = applyCustomerInfo(info);
    if (derived.supporterTier == null) return { supporter: false };
    const s = useSettings.getState();
    useSettings.getState().set({
      supporterSince: s.supporterSince ?? derived.supporterSince ?? Date.now(),
      supporterTier: maxTier(s.supporterTier, derived.supporterTier),
    });
    return { supporter: true };
  } catch {
    return { supporter: false };
  }
}
