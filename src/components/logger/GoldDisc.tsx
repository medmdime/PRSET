import React from 'react';
import { View } from 'react-native';

import { GOLD } from '@/theme/tokens';

export function GoldDisc({ size = 180 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: '#FFD700' }}>
      <View style={{ width: size * 0.3, height: size * 0.3, borderRadius: size * 0.15, backgroundColor: '#000' }} />
    </View>
  );
}
