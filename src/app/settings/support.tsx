import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Wordmark } from '@/components/brand/Wordmark';
import { ThanksState } from '@/components/support/ThanksState';
import { TierSlider } from '@/components/support/TierSlider';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { showExternalDonationLink } from '@/monetisation/support/policy';
import { loadTiers, restore, support, type SupportTier, type TierOffer } from '@/monetisation/support/purchases';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { GLOW, screenMargin, space } from '@/theme/tokens';

/** U1 · Soutenir PRSET (T-091). Never blocking: ✕ always visible, nothing is gated by support. */
export default function SupportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const supporterSince = useSettings((s) => s.supporterSince);
  const supporterTier = useSettings((s) => s.supporterTier);
  const [offers, setOffers] = useState<TierOffer[] | null>(null);
  const [selected, setSelected] = useState<SupportTier>('medium');
  const [busy, setBusy] = useState(false);
  const [buyAgain, setBuyAgain] = useState(false);

  // Offline/unconfigured → static prices, buttons disabled. No toast on open.
  useEffect(() => {
    let live = true;
    void loadTiers().then((rows) => {
      if (live) setOffers(rows);
    });
    return () => {
      live = false;
    };
  }, []);

  const priceOf = (tier: SupportTier): string => {
    const found = offers?.find((o) => o.tier === tier);
    if (found?.price) return found.price;
    if (tier === 'small') return t('support.priceFallback.small');
    if (tier === 'medium') return t('support.priceFallback.medium');
    return t('support.priceFallback.large');
  };
  const available = offers != null && offers.every((o) => o.pkg != null);
  const tierName = (tier: SupportTier) =>
    tier === 'small' ? t('support.small') : tier === 'medium' ? t('support.medium') : t('support.large');
  // "Soutenir à nouveau" keeps ThanksState mounted and appends the picker below.
  const showThanks = supporterSince != null;
  const showPicker = !showThanks || buyAgain;

  const onSupport = () => {
    if (!available || busy) return;
    setBusy(true);
    void (async () => {
      const res = await support(selected);
      setBusy(false);
      if (res === 'purchased') {
        haptics.success();
        setBuyAgain(false);
      } else if (res === 'error') {
        showToast({ message: t('common.error') });
      }
      // 'cancelled' is silent.
    })();
  };

  const onRestore = () => {
    void (async () => {
      const { supporter } = await restore();
      showToast({ message: t(supporter ? 'support.restored' : 'support.nothingToRestore') });
    })();
  };

  const bmcUrl = process.env.EXPO_PUBLIC_BMC_URL;
  const showBmc = showExternalDonationLink() && bmcUrl != null && bmcUrl.length > 0;
  const openBmc = () => {
    if (!bmcUrl) return;
    void WebBrowser.openBrowserAsync(bmcUrl).catch(() => showToast({ message: t('common.error') }));
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <Svg width="100%" height={260} style={styles.nappe}>
          <Defs>
            <LinearGradient id="supportGlow" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={GLOW.pink} stopOpacity={1} />
              <Stop offset="0.55" stopColor={GLOW.periwinkle} stopOpacity={0.6} />
              <Stop offset="1" stopColor={GLOW.periwinkle} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height={260} fill="url(#supportGlow)" />
        </Svg>
        <View style={styles.closeRow}>
          <IconButton icon="close" label={t('common.close')} onPress={() => router.back()} />
        </View>
        <View style={styles.heroText}>
          <Wordmark size={28} />
          <Text variant="h" align="center">
            {t('support.title')}
          </Text>
          <Text variant="bodySm" tone="t2" align="center">
            {t('support.body')}
          </Text>
        </View>
      </View>

      {showThanks && supporterSince != null ? (
        <ThanksState
          since={supporterSince}
          tierName={supporterTier ? tierName(supporterTier) : ''}
          tier={supporterTier}
          showAgain={buyAgain}
          onAgain={() => setBuyAgain(true)}
        />
      ) : null}
      {showPicker ? (
        <>
          <TierSlider
            options={(['small', 'medium', 'large'] as SupportTier[]).map((tier) => ({ tier, price: priceOf(tier) }))}
            selected={selected}
            onSelect={setSelected}
          />
          <Button title={t('support.cta', { price: priceOf(selected) })} size="lg" loading={busy} disabled={!available} onPress={onSupport} />
        </>
      ) : null}

      {offers != null && !available ? (
        <Text variant="caption" tone="t3" align="center">
          {t('support.unavailable')}
        </Text>
      ) : null}
      <Text variant="caption" tone="t3" align="center">
        {t('support.oneTime')}
      </Text>
      <Button title={t('support.restore')} variant="ghost" size="sm" onPress={onRestore} />
      {showBmc ? (
        <Pressable accessibilityRole="link" accessibilityLabel={t('support.bmc')} onPress={openBmc} style={styles.bmc}>
          <Text variant="caption" tone="t3" align="center">
            {t('support.bmc')} ↗
          </Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Full-bleed nappe: negative screen margins, no radius, 260 tall.
  hero: { minHeight: 260, marginHorizontal: -screenMargin, justifyContent: 'center', overflow: 'hidden' },
  nappe: { position: 'absolute', top: 0, left: 0, right: 0 },
  closeRow: { position: 'absolute', top: space.sm, left: screenMargin },
  heroText: { alignItems: 'center', gap: space.sm, paddingHorizontal: screenMargin },
  bmc: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
