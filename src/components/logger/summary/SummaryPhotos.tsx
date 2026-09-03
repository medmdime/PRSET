import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function SummaryPhotos({
  photos,
  onAddGallery,
  onAddCamera,
  onRemove,
}: {
  photos: string[];
  onAddGallery: () => void;
  onAddCamera: () => void;
  onRemove: (index: number) => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  return (
    <View style={styles.wrap}>
      <Text variant="caption" tone="t3">
        {t('workout.summary.photos')}
      </Text>
      <View style={styles.row}>
        {photos.map((uri, i) => (
          <View key={uri} style={[styles.thumb, { backgroundColor: c.s1 }]}>
            <Image source={{ uri }} contentFit="cover" transition={150} style={styles.img} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.remove')}
              hitSlop={8}
              onPress={() => onRemove(i)}
              style={[styles.remove, { backgroundColor: c.s1, borderColor: c.line }]}
            >
              <Text variant="caption">✕</Text>
            </Pressable>
          </View>
        ))}
        {photos.length < 3 ? (
          <View style={styles.buttons}>
            <Button title={t('workout.summary.photoGallery')} variant="ghost" size="sm" onPress={onAddGallery} />
            <Button title={t('workout.summary.photoCamera')} variant="ghost" size="sm" onPress={onAddCamera} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center', flexWrap: 'wrap' },
  thumb: { width: 72, height: 72, borderRadius: radius.md, overflow: 'hidden' },
  img: { width: 72, height: 72, borderRadius: radius.md },
  remove: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  buttons: { gap: space.sm },
});
