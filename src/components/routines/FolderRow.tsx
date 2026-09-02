import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { IconChevronRight } from '@/components/ui/icons';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';

export function FolderRow({
  folder,
  count,
  expanded,
  onToggle,
  children,
}: {
  folder: { id: string; name: string };
  count: number;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const { c } = useTheme();
  const rotate = useSharedValue(expanded ? 90 : 0);
  React.useEffect(() => {
    rotate.set(withSpring(expanded ? 90 : 0, spring('snappy')));
  }, [expanded, rotate]);
  const animated = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotate.get()}deg` }] }));
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={[styles.row, { backgroundColor: c.s1, borderColor: c.line }]}
      >
        <Text variant="headline">{folder.name}</Text>
        <View style={styles.right}>
          <Text variant="caption" tone="t3">
            {String(count)}
          </Text>
          <Animated.View style={animated}>
            <IconChevronRight size={16} color={c.t3} />
          </Animated.View>
        </View>
      </Pressable>
      {expanded ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderWidth: 1, borderRadius: 12 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  content: { gap: 12, paddingTop: 8 },
});
