import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { Button, type ButtonSize } from './Button';
import { Text } from './Text';

export interface EmptyStateProps {
  title: string;
  body?: string;
  cta?: { title: string; onPress: () => void; size?: ButtonSize; testID?: string };
  /** Optional second action (ghost) under the primary one — e.g. restore "other account". */
  secondaryCta?: { title: string; onPress: () => void; testID?: string };
  illustration?: React.ReactNode;
}

function DefaultIllustration() {
  const { c } = useTheme();
  return (
    <Svg width={120} height={64} viewBox="0 0 120 64">
      <Rect x="10" y="20" width="100" height="8" rx="4" fill="none" stroke={c.t4} strokeWidth={1.5} />
      <Rect x="30" y="36" width="60" height="8" rx="4" fill="none" stroke={c.t4} strokeWidth={1.5} />
      <Ellipse cx="60" cy="52" rx="30" ry="4" fill={c.s1} />
    </Svg>
  );
}

export function EmptyState({ title, body, cta, secondaryCta, illustration }: EmptyStateProps) {
  return (
    <View style={styles.container} accessibilityRole="summary">
      <View style={styles.illustration}>{illustration !== undefined ? illustration : <DefaultIllustration />}</View>
      <Text variant="hSm" align="center">
        {title}
      </Text>
      {body ? (
        <Text variant="bodySm" tone="t3" align="center" style={styles.body}>
          {body}
        </Text>
      ) : null}
      {cta ? <Button title={cta.title} onPress={cta.onPress} size={cta.size ?? 'md'} style={styles.cta} testID={cta.testID} /> : null}
      {secondaryCta ? <Button title={secondaryCta.title} onPress={secondaryCta.onPress} variant="ghost" size="md" testID={secondaryCta.testID} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.xl, flex: 1 },
  illustration: { marginBottom: space.md },
  body: { maxWidth: 320 },
  cta: { marginTop: space.md },
});
