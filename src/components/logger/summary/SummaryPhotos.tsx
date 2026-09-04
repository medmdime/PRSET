import React, { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';

import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function SummaryPhotos({
  photos,
  onPick,
  onRemove,
}: {
  photos: string[];
  onPick: (source: 'camera' | 'gallery') => void;
  onRemove: (index: number) => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const sheet = useRef<SheetHandle>(null);
  const choose = (source: 'camera' | 'gallery') => {
    sheet.current?.dismiss();
    onPick(source);
  };
  return (
    <View style={styles.wrap}>
      <Text variant="caption" tone="t3">
        {t('workout.summary.photos')}
      </Text>
      <View style={styles.row}>
        {photos.map((uri, i) => (
          <Pressable
            key={uri}
            accessibilityRole="button"
            accessibilityLabel={t('common.remove')}
            onLongPress={() => {
              haptics.rigid();
              onRemove(i);
            }}
            style={[styles.thumb, { backgroundColor: c.s1 }]}
          >
            <Image source={{ uri }} cachePolicy="disk" contentFit="cover" transition={150} style={styles.img} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.remove')}
              hitSlop={8}
              onPress={() => onRemove(i)}
              style={[styles.remove, { backgroundColor: c.s1, borderColor: c.line }]}
            >
              <Text variant="caption">✕</Text>
            </Pressable>
          </Pressable>
        ))}
        {photos.length < 3 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('workout.summary.photos')}
            onPress={() => sheet.current?.present()}
            style={[styles.add, { borderColor: c.line }]}
          >
            <Text variant="h" tone="t3">
              +
            </Text>
          </Pressable>
        ) : null}
      </View>
      <Sheet ref={sheet} snapPoints={['25%']}>
        <View style={styles.sheet}>
          <Button title={t('workout.summary.photoCamera')} variant="ghost" size="md" onPress={() => choose('camera')} />
          <Button title={t('workout.summary.photoGallery')} variant="ghost" size="md" onPress={() => choose('gallery')} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center', flexWrap: 'wrap' },
  thumb: { width: 72, height: 72, borderRadius: radius.md, overflow: 'hidden' },
  img: { width: 72, height: 72, borderRadius: radius.md },
  remove: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  add: { width: 72, height: 72, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  sheet: { gap: space.sm },
});
