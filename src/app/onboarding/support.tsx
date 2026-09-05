import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { ThanksState } from '@/components/support/ThanksState';
import { TierSlider } from '@/components/support/TierSlider';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { loadTiers, support, type SupportTier, type TierOffer } from '@/monetisation/support/purchases';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

/** Onboarding support step (I-013, specs 01 + 13): PRSET is free and ad-free;
 * one calm screen offers the three one-time tiers (default middle). Skippable
 * in one tap via « Plus tard »; failures never block (toast + continue). */
export default function SupportStepScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const set = useSettings((s) => s.set);
  const supporterSince = useSettings((s) => s.supporterSince);
  const [offers, setOffers] = useState<TierOffer[] | null>(null);
  const [selected, setSelected] = useState<SupportTier>('medium');
  const [busy, setBusy] = useState(false);
  const [thanked, setThanked] = useState(false);
  const [thanksSince, setThanksSince] = useState(0);

  useEffect(() => {
    set({ onboardingStep: 'support' });
  }, [set]);

  // Offline/unconfigured store → static fallback prices (same as settings/support).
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

  const goDone = () => {
    set({ onboardingStep: 'done' });
    router.push('/onboarding/done');
  };

  const onSupport = () => {
    if (busy || thanked) return;
    if (!available) {
      showToast({ message: t('common.error') });
      goDone();
      return;
    }
    setBusy(true);
    void (async () => {
      const res = await support(selected);
      setBusy(false);
      if (res === 'purchased') {
        haptics.success();
        setThanksSince(useSettings.getState().supporterSince ?? Date.now());
        setThanked(true);
      } else if (res === 'error') {
        showToast({ message: t('common.error') });
        goDone();
      }
      // 'cancelled' is silent: stay on the step, nothing is lost.
    })();
  };

  return (
    <OnboardingShell
      primaryTitle={thanked ? t('onboarding.support.continue') : t('onboarding.support.cta', { price: priceOf(selected) })}
      onPrimary={() => (thanked ? goDone() : onSupport())}
      primaryDisabled={busy}
      secondaryTitle={thanked ? undefined : t('common.later')}
      onSecondary={thanked ? undefined : goDone}
    >
      <View style={styles.hero}>
        <Text variant="h" align="center" accessibilityRole="header">
          {t('onboarding.support.title')}
        </Text>
        <Text variant="body" tone="t2" align="center">
          {t('onboarding.support.body')}
        </Text>
        <Text variant="body" tone="t2" align="center">
          {t('onboarding.support.note')}
        </Text>
      </View>
      {thanked ? (
        <ThanksState
          since={supporterSince ?? thanksSince}
          tierName={tierName(selected)}
          tier={selected}
          showAgain
          onAgain={() => {}}
        />
      ) : (
        <TierSlider
          options={(['small', 'medium', 'large'] as SupportTier[]).map((tier) => ({ tier, price: priceOf(tier) }))}
          selected={selected}
          onSelect={setSelected}
        />
      )}
      {!thanked && offers != null && !available ? (
        <Text variant="caption" tone="t3" align="center">
          {t('support.unavailable')}
        </Text>
      ) : null}
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.sm, paddingTop: space.xl },
});
