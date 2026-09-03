import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { GoldDisc } from '@/components/logger/GoldDisc';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { spring } from '@/theme/motion';
import { space } from '@/theme/tokens';

interface ThanksStateProps {
  since: number;
  tierName: string;
  showAgain: boolean;
  onAgain: () => void;
}

/** U1b · thanked state: gold disc slam, thanks, since date, tier label. */
export function ThanksState({ since, tierName, showAgain, onAgain }: ThanksStateProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 2.6);

  useEffect(() => {
    if (reduceMotion) return;
    scale.set(withSpring(1, spring('slam')));
    haptics.success();
  }, [scale, reduceMotion]);

  const animatedDisc = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const date = format(new Date(since), 'd MMM yyyy', { locale: locale === 'en' ? enUS : fr });

  return (
    <View style={styles.wrap}>
      <Animated.View style={animatedDisc}>
        <GoldDisc size={96} />
      </Animated.View>
      <Text variant="h" align="center">
        {t('support.thanks')}
      </Text>
      <Text variant="caption" tone="t3" align="center">
        {t('support.since', { date })}
      </Text>
      <Text variant="caption" tone="t3" align="center">
        {t('support.tierLabel', { tier: tierName })}
      </Text>
      {showAgain ? null : (
        <Button title={t('support.again')} variant="ghost" size="md" onPress={onAgain} style={styles.again} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
  again: { marginTop: space.sm, minWidth: 220 },
});
