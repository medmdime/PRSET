import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { initials } from '@/lib/media';
import { useTheme } from '@/theme/ThemeProvider';

export interface AvatarProps {
  uri?: string | null;
  name: string;
  size: 40 | 64 | 96;
}

/** Profile avatar: photo via expo-image, or a monochrome initials tile (spec 01 §0.7). */
export function Avatar({ uri, name, size }: AvatarProps) {
  const { c } = useTheme();
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (uri) {
    return <Image source={{ uri }} cachePolicy="disk" contentFit="cover" style={round} accessibilityLabel={name} />;
  }
  return (
    <View style={[styles.tile, round, { backgroundColor: c.s2 }]} accessibilityRole="image" accessibilityLabel={name}>
      <Text variant={size >= 96 ? 'h' : size >= 64 ? 'headline' : 'bodySm'}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
