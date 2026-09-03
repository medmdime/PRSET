import React from 'react';
import { View } from 'react-native';

import { DARK, GOLD } from '@/theme/tokens';

export function GoldDisc({ size = 180 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: GOLD }}>
      {/* Punch-out in the celebration ground (always black — T-111 design decision). */}
      <View style={{ width: size * 0.3, height: size * 0.3, borderRadius: size * 0.15, backgroundColor: DARK.bg }} />
    </View>
  );
}
