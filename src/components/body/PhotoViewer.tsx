// Full-screen progress-photo viewer (spec 07.5, T-061): pose/date edit inline,
// delete with ConfirmDialog (row soft-delete + file removal).

import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { Image } from 'expo-image';
import React, { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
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
import { space } from '@/theme/tokens';

export function PhotoViewer({ photo, onClose }: { photo: ProgressPhoto | null; onClose: () => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const weightUnit = useSettings((s) => s.weightUnit);
  const [dateOpen, setDateOpen] = useState(false);
  if (!photo) return null;

  const dateLocale = locale === 'en' ? enUS : fr;
  const weight = weightOnDay(db, photo.takenAt);

  const onDelete = () => {
    const id = photo.id;
    const uri = photo.uri;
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
          <IconButton icon="trash" label={t('common.delete')} size={44} onPress={onDelete} />
        </View>
        <Image source={{ uri: photo.uri }} style={styles.image} contentFit="contain" cachePolicy="disk" />
        <View style={styles.footer}>
          <SegmentedControl
            options={PHOTO_POSES.map((key) => ({ key, label: t(`photos.poses.${key}`) }))}
            value={photo.pose}
            onChange={(key) => {
              updateProgressPhoto(db, photo.id, { pose: key as PhotoPose });
              haptics.selection();
            }}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={t('photos.changeDate')} onPress={() => setDateOpen((v) => !v)} style={styles.dateRow}>
            <Text variant="bodySm">{format(new Date(photo.takenAt), 'd MMM yyyy', { locale: dateLocale })}</Text>
          </Pressable>
          {dateOpen ? (
            <DateTimePicker
              value={new Date(photo.takenAt)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              maximumDate={new Date()}
              onChange={(_, d) => {
                if (d) updateProgressPhoto(db, photo.id, { takenAt: Math.min(d.getTime(), Date.now()) });
                if (Platform.OS === 'android') setDateOpen(false);
              }}
            />
          ) : null}
          <Text variant="caption" tone="t3">
            {weight != null ? t('photos.weightOfDay', { value: `${formatNumber(kgToUnit(weight, weightUnit), locale, 1)} ${weightUnit}` }) : t('photos.noWeight')}
          </Text>
          <Button title={t('common.delete')} variant="destructive" size="md" onPress={onDelete} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, paddingHorizontal: space.lg, gap: space.md },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  image: { flex: 1, width: '100%' },
  footer: { gap: space.sm },
  dateRow: { minHeight: 44, justifyContent: 'center' },
});
