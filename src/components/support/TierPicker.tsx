import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import type { SupportTier } from '@/monetisation/support/purchases';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Tier emoji, shared with `ThanksState` for the thanked-state tier label (G-052). */
export const EMOJI: Record<SupportTier, string> = { small: '☕', medium: '🍽️', large: '🏋️' };

export interface TierOption {
  tier: SupportTier;
  price: string;
}

interface TierPickerProps {
  options: TierOption[];
  selected: SupportTier;
  onSelect: (tier: SupportTier) => void;
}

/** Three tier cards in a row; the medium card is pre-selected, selected = edge border. */
export function TierPicker({ options, selected, onSelect }: TierPickerProps) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const name = (tier: SupportTier) =>
    tier === 'small' ? t('support.small') : tier === 'medium' ? t('support.medium') : t('support.large');
  const hint = (tier: SupportTier) =>
    tier === 'small' ? t('support.smallHint') : tier === 'medium' ? t('support.mediumHint') : t('support.largeHint');
  return (
    <View>
      <Text variant="micro" tone="t3" style={styles.label}>
        {t('support.choose')}
      </Text>
      <View style={styles.row}>
        {options.map((opt) => {
          const checked = opt.tier === selected;
          return (
            <Pressable
              key={opt.tier}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              accessibilityLabel={t('support.tierA11y', { tier: name(opt.tier), price: opt.price })}
              onPress={() => {
                onSelect(opt.tier);
                haptics.selection();
              }}
              style={styles.cell}
            >
              <Card style={[styles.card, checked ? { borderColor: c.edge, borderWidth: 2 } : null]}>
                <Text style={styles.emoji}>{EMOJI[opt.tier]}</Text>
                <Text variant="headline" align="center">
                  {name(opt.tier)}
                </Text>
                <Text variant="numLg" align="center" numberOfLines={1} adjustsFontSizeToFit>
                  {opt.price}
                </Text>
                <Text variant="caption" tone="t3" align="center" numberOfLines={2}>
                  {hint(opt.tier)}
                </Text>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: space.xl, marginBottom: space.sm },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'stretch' },
  cell: { flex: 1 },
  card: { minHeight: 120, alignItems: 'center', justifyContent: 'center', gap: 2 },
  emoji: { fontSize: 28, lineHeight: 34 },
});
