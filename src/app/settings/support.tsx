import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThanksState } from '@/components/support/ThanksState';
import { TierPicker } from '@/components/support/TierPicker';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { showExternalDonationLink } from '@/monetisation/support/policy';
import { loadTiers, restore, support, type SupportTier, type TierOffer } from '@/monetisation/support/purchases';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { GLOW, radius, space } from '@/theme/tokens';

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
    if (found) return found.price;
    if (tier === 'small') return t('support.priceFallback.small');
    if (tier === 'medium') return t('support.priceFallback.medium');
    return t('support.priceFallback.large');
  };
  const available = offers != null && offers.every((o) => o.pkg != null);
  const tierName = (tier: SupportTier) =>
    tier === 'small' ? t('support.small') : tier === 'medium' ? t('support.medium') : t('support.large');
  const showThanks = supporterSince != null && !buyAgain;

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
        <View style={[styles.glow, { backgroundColor: GLOW.pink }]} />
        <View style={[styles.glow2, { backgroundColor: GLOW.periwinkle }]} />
        <View style={styles.closeRow}>
          <IconButton icon="close" label={t('common.close')} onPress={() => router.back()} />
        </View>
        <Text variant="headline" align="center">
          PRSET
        </Text>
        <Text variant="h" align="center">
          {t('support.title')}
        </Text>
        <Text variant="bodySm" tone="t2" align="center">
          {t('support.body')}
        </Text>
      </View>

      {showThanks ? (
        <ThanksState
          since={supporterSince}
          tierName={supporterTier ? tierName(supporterTier) : ''}
          showAgain={buyAgain}
          onAgain={() => setBuyAgain(true)}
        />
      ) : (
        <>
          <TierPicker
            options={(['small', 'medium', 'large'] as SupportTier[]).map((tier) => ({ tier, price: priceOf(tier) }))}
            selected={selected}
            onSelect={setSelected}
          />
          <Button title={t('support.cta', { price: priceOf(selected) })} size="lg" disabled={!available || busy} onPress={onSupport} />
        </>
      )}

      {available ? null : (
        <Text variant="caption" tone="t3" align="center">
          {t('support.unavailable')}
        </Text>
      )}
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
  hero: { minHeight: 260, alignItems: 'center', justifyContent: 'center', gap: space.sm, overflow: 'hidden', borderRadius: radius.card },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: '70%', opacity: 0.5, borderBottomLeftRadius: 999, borderBottomRightRadius: 999 },
  glow2: { position: 'absolute', top: 40, left: 40, right: 40, height: 160, opacity: 0.3, borderRadius: radius.pill },
  closeRow: { position: 'absolute', top: 0, left: 0 },
  bmc: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
