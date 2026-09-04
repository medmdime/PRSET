// G-052: pure supporter-status derivation (+ offline fallback of loadTiers:
// null prices so the screen resolves `support.priceFallback.*`).
// Only calls functions that never touch the native runtime (see purchases.ts
// header note): no purchase/restore flow is exercised here — those need a
// sandbox account (acceptance criteria, human).

import { describe, expect, test } from 'bun:test';

import type { CustomerInfo } from 'react-native-purchases';

import { applyCustomerInfo, loadTiers, TIER_PRODUCT_IDS } from './purchases';

function fakeInfo(txs: { productIdentifier: string; purchaseDate: string }[]): CustomerInfo {
  return { nonSubscriptionTransactions: txs } as unknown as CustomerInfo;
}

describe('applyCustomerInfo', () => {
  test('no transactions → null status', () => {
    expect(applyCustomerInfo(fakeInfo([]))).toEqual({ supporterSince: null, supporterTier: null });
  });

  test('one medium purchase → medium, its date', () => {
    const at = Date.parse('2026-08-02T10:00:00.000Z');
    const got = applyCustomerInfo(fakeInfo([{ productIdentifier: TIER_PRODUCT_IDS.medium, purchaseDate: '2026-08-02T10:00:00.000Z' }]));
    expect(got).toEqual({ supporterSince: at, supporterTier: 'medium' });
  });

  test('small then large → large, earliest date kept', () => {
    const got = applyCustomerInfo(
      fakeInfo([
        { productIdentifier: TIER_PRODUCT_IDS.large, purchaseDate: '2026-09-01T10:00:00.000Z' },
        { productIdentifier: TIER_PRODUCT_IDS.small, purchaseDate: '2026-08-02T10:00:00.000Z' },
      ]),
    );
    expect(got).toEqual({ supporterSince: Date.parse('2026-08-02T10:00:00.000Z'), supporterTier: 'large' });
  });

  test('unknown product ids are ignored', () => {
    expect(applyCustomerInfo(fakeInfo([{ productIdentifier: 'something_else', purchaseDate: '2026-08-02T10:00:00.000Z' }])))
      .toEqual({ supporterSince: null, supporterTier: null });
  });
});

describe('loadTiers without keys', () => {
  test('falls back to null prices with null packages (screen shows priceFallback, buttons disabled)', async () => {
    const ios = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY;
    const android = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
    delete process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY;
    delete process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
    try {
      const tiers = await loadTiers();
      expect(tiers.map((t) => t.tier)).toEqual(['small', 'medium', 'large']);
      expect(tiers.map((t) => t.price)).toEqual([null, null, null]);
      expect(tiers.every((t) => t.pkg == null)).toBe(true);
    } finally {
      if (ios !== undefined) process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY = ios;
      if (android !== undefined) process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY = android;
    }
  });
});
