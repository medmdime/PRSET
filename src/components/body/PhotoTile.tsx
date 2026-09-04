// Progress-photo grid tile (spec 07.5, T-061): square thumb, date/pose/weight
// overlay on a scrim, checkmark in selection mode.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SyncedImage } from '@/components/ui/SyncedImage';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { IconCheck } from '@/components/ui/icons';
import type { ProgressPhoto } from '@/db/schema';
import { formatNumber, kgToUnit } from '@/domain/calc';
import { poseShortLabel } from '@/domain/photos';
import { useLocale } from '@/lib/locale';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, withAlpha } from '@/theme/tokens';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

export function tileCaption(photo: ProgressPhoto, weightUnit: 'kg' | 'lb', locale: 'fr' | 'en'): string {
  const date = format(new Date(photo.takenAt), 'd MMM', { locale: locale === 'en' ? enUS : fr });
  const weight = photo.weightKg != null ? ` · ${formatNumber(kgToUnit(photo.weightKg, weightUnit), locale, 1)} ${weightUnit}` : '';
  return `${date}${weight}`;
}

export function PhotoTile({
  photo,
  weightUnit,
  selected,
  selecting,
  onPress,
  onLongPress,
}: {
  photo: ProgressPhoto;
  weightUnit: 'kg' | 'lb';
  selected: boolean;
  selecting: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { c } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('photos.tileA11y', { date: tileCaption(photo, weightUnit, locale), pose: t(`photos.poses.${photo.pose}`), weight: '' })}
      accessibilityState={{ selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tile}
    >
      <SyncedImage table="progress_photos" id={photo.id} uri={photo.uri} style={styles.image} contentFit="cover" />
      <View style={[styles.scrim, { backgroundColor: withAlpha(c.bg, 0.4) }]}>
        <Text variant="caption" tone="t1" numberOfLines={1}>
          {tileCaption(photo, weightUnit, locale)}
        </Text>
      </View>
      <View style={[styles.poseChip, { backgroundColor: withAlpha(c.bg, 0.4) }]}>
        <Text variant="caption" tone="t1">
          {poseShortLabel(photo.pose)}
        </Text>
      </View>
      {selecting ? (
        <View style={[styles.check, { backgroundColor: selected ? c.primary : c.chrome, borderColor: c.edge }]}>
          {selected ? <IconCheck size={14} color={c.ink} /> : null}
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, aspectRatio: 1, borderRadius: radius.sm, overflow: 'hidden' },
  image: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  scrim: { position: 'absolute', left: 4, bottom: 4, paddingHorizontal: space.s6, paddingVertical: space.xxs, borderRadius: radius.sm },
  poseChip: { position: 'absolute', top: 4, right: 4, height: 20, minWidth: 20, paddingHorizontal: space.s6, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
