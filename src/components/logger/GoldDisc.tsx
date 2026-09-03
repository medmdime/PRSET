import React from 'react';
import { View } from 'react-native';

import { GOLD } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export function GoldDisc({ size = 180 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: GOLD }}>
      <View style={{ width: size * 0.3, height: size * 0.3, borderRadius: size * 0.15, backgroundColor: c.bg }} />
    </View>
  );
}
