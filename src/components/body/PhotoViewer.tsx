// Full-screen progress-photo viewer (spec 07.5, G-044): swipe between photos
// (list + index), SyncedImage restore path, ✕ + ⋯ menu (pose/date/delete).

import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import React, { useState } from 'react';
import { FlatList, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SyncedImage } from '@/components/ui/SyncedImage';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { deleteProgressPhoto, updateProgressPhoto, weightOnDay } from '@/db/repo/measurements';
import { formatNumber, kgToUnit } from '@/domain/calc';
import { PHOTO_POSES, type PhotoPose } from '@/domain/enums';
import type { ProgressPhoto } from '@/db/schema';
import { haptics } from '@/lib/haptics';
import { deleteFile } from '@/lib/files';
import { useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function PhotoViewer({
  photos,
  index,
  onClose,
  onIndexChange,
}: {
  photos: ProgressPhoto[];
  index: number;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const weightUnit = useSettings((s) => s.weightUnit);
  const [menuOpen, setMenuOpen] = useState(false);
  const [poseEdit, setPoseEdit] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);

  if (photos.length === 0) return null;
  const safeIdx = Math.min(Math.max(index, 0), photos.length - 1);
  const photo = photos[safeIdx]!;
  const itemWidth = width - space.lg * 2;

  const dateLocale = locale === 'en' ? enUS : fr;
  const weight = weightOnDay(db, photo.takenAt);

  const onDelete = () => {
    const id = photo.id;
    const uri = photo.uri;
    setMenuOpen(false);
    void confirm({ title: t('photos.deleteConfirm'), confirmLabel: t('common.delete'), cancelLabel: t('common.cancel'), destructive: true }).then((ok) => {
      if (!ok) return;
      deleteProgressPhoto(db, id);
      void deleteFile(uri);
      haptics.rigid();
      showToast({ message: t('photos.deleted') });
      onClose();
    });
  };

  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <View style={[styles.fill, { backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom + space.lg }]}>
        <View style={styles.bar}>
          <IconButton icon="close" label={t('common.close')} size={44} onPress={onClose} />
          <Text variant="headline">{t('photos.viewer')}</Text>
          <IconButton icon="more-horizontal" label={t('common.moreActions')} size={44} onPress={() => setMenuOpen((v) => !v)} />
        </View>
        {menuOpen ? (
          <View style={[styles.menu, { backgroundColor: c.sheet, borderColor: c.line }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('photos.changePose')}
              onPress={() => {
                setMenuOpen(false);
                setPoseEdit((v) => !v);
              }}
              style={styles.menuRow}
            >
              <Text variant="bodySm">{t('photos.changePose')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('photos.changeDate')}
              onPress={() => {
                setMenuOpen(false);
                setDateOpen(true);
              }}
              style={styles.menuRow}
            >
              <Text variant="bodySm">{t('photos.changeDate')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.delete')} onPress={onDelete} style={styles.menuRow}>
              <Text variant="bodySm" tone="fail">
                {t('common.delete')}
              </Text>
            </Pressable>
          </View>
        ) : null}
        <FlatList
          data={photos}
          keyExtractor={(p) => p.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={safeIdx}
          getItemLayout={(_, i) => ({ length: itemWidth, offset: itemWidth * i, index: i })}
          onMomentumScrollEnd={(e) => {
            const next = Math.round(e.nativeEvent.contentOffset.x / itemWidth);
            if (next !== safeIdx) {
              onIndexChange?.(next);
              haptics.selection();
            }
          }}
          renderItem={({ item }) => (
            <SyncedImage table="progress_photos" id={item.id} uri={item.uri} style={[styles.image, { width: itemWidth }]} contentFit="contain" />
          )}
        />
        <View style={styles.footer}>
          {poseEdit ? (
            <SegmentedControl
              options={PHOTO_POSES.map((key) => ({ key, label: t(`photos.poses.${key}`) }))}
              value={photo.pose}
              onChange={(key) => {
                updateProgressPhoto(db, photo.id, { pose: key as PhotoPose });
                haptics.selection();
              }}
            />
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel={t('photos.changeDate')} onPress={() => setDateOpen((v) => !v)} style={styles.dateRow}>
            <Text variant="bodySm">
              {format(new Date(photo.takenAt), 'd MMM yyyy', { locale: dateLocale })} · {t(`photos.poses.${photo.pose}`)}
            </Text>
          </Pressable>
          {dateOpen ? (
            <DateTimePicker
              value={new Date(photo.takenAt)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              maximumDate={new Date()}
              onValueChange={(_, d) => {
                updateProgressPhoto(db, photo.id, { takenAt: Math.min(d.getTime(), Date.now()) });
                if (Platform.OS === 'android') setDateOpen(false);
              }}
              onDismiss={() => setDateOpen(false)}
            />
          ) : null}
          <Text variant="caption" tone="t3">
            {weight != null ? t('photos.weightOfDay', { value: `${formatNumber(kgToUnit(weight, weightUnit), locale, 1)} ${weightUnit}` }) : t('photos.noWeight')}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, paddingHorizontal: space.lg, gap: space.md },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  menu: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, padding: space.sm, gap: space.xs },
  menuRow: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm },
  image: { flex: 1 },
  footer: { gap: space.sm },
  dateRow: { minHeight: 44, justifyContent: 'center' },
});
