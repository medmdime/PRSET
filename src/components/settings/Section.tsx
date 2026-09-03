import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export interface SectionProps {
  title?: string;
  children: React.ReactNode;
}

/**
 * A settings section: `micro` header + a `Card padded={false}` whose rows
 * are separated by hairlines (screen spec 08, common anatomy).
 */
export function Section({ title, children }: SectionProps) {
  const { c } = useTheme();
  const rows = React.Children.toArray(children);
  return (
    <View style={styles.wrap}>
      {title ? (
        <Text variant="micro" tone="t3" style={styles.header}>
          {title}
        </Text>
      ) : null}
      <Card padded={false}>
        {rows.map((child, i) => (
          <View key={i} style={i > 0 ? [styles.sep, { borderTopColor: c.line }] : undefined}>
            {child}
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  header: { marginLeft: space.xs, marginTop: space.lg },
  sep: { borderTopWidth: StyleSheet.hairlineWidth },
});
