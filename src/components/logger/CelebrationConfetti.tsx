import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { GOLD, GLOW, radius } from '@/theme/tokens';
import { spring } from '@/theme/motion';

function Piece({ index, color, left }: { index: number; color: string; left: number }) {
  const y = useSharedValue(-40);
  const rotate = useSharedValue(0);
  useEffect(() => {
    y.set(withDelay(index * 90, withSpring(220, spring('slam'))));
    rotate.set(withDelay(index * 90, withSpring(360, spring('slam'))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }, { rotate: `${rotate.get()}deg` }] }));
  return <Animated.View style={[styles.piece, animated, { backgroundColor: color, left }]} />;
}

export function CelebrationConfetti({ count = 14 }: { count?: number }) {
  const { c } = useTheme();
  const colors = [GOLD, c.t1, GLOW.pink];
  return (
    <View style={styles.wrap} pointerEvents="none">
      {Array.from({ length: count }).map((_, i) => (
        <Piece key={i} index={i} color={colors[i % colors.length]!} left={(i * 23) % 280} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 120, left: 0, right: 0, height: 200 },
  piece: { position: 'absolute', top: 0, width: 8, height: 12, borderRadius: radius.xs },
});
