import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { IconTrophy } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, withAlpha } from '@/theme/tokens';

/** Share of the `record` colour in the ground of the badge. */
const GROUND_ALPHA = 0.2;

/**
 * The mark of a personal record: the kit trophy in the `record` colour on a
 * thinned ground of the same colour, rounded like the kit's small controls.
 * Decorative — the surface that shows it carries the accessible wording.
 */
export function RecordBadge({ size = 22, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.badge, { width: size, height: size, backgroundColor: withAlpha(c.record, GROUND_ALPHA) }, style]}
    >
      <IconTrophy size={Math.round(size * 0.64)} color={c.record} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radius.check, alignItems: 'center', justifyContent: 'center' },
});
