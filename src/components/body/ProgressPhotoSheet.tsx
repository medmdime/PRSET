// B6 add-photo sheet (spec 07.6, T-061): pick, pose, date, weight of the day.

import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { Image } from 'expo-image';
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { pickProgressPhoto } from '@/components/body/photo-pick';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { addProgressPhoto, weightOnDay } from '@/db/repo/measurements';
import { formatNumber, kgToUnit } from '@/domain/calc';
import { PHOTO_POSES, type PhotoPose } from '@/domain/enums';
import { haptics } from '@/lib/haptics';
import { copyToDocuments } from '@/lib/files';
import { newId } from '@/lib/ids';
import { useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { radius, space } from '@/theme/tokens';

export interface ProgressPhotoSheetHandle extends SheetHandle {
  open(): void;
}

export const ProgressPhotoSheet = forwardRef<ProgressPhotoSheetHandle, { onSaved?: () => void }>(function ProgressPhotoSheet({ onSaved }, ref) {
  const { t } = useTranslation();
  const locale = useLocale();
  const weightUnit = useSettings((s) => s.weightUnit);
  const sheetRef = useRef<SheetHandle>(null);
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [pose, setPose] = useState<PhotoPose>('front');
  const [dateMs, setDateMs] = useState(Date.now());
  const [dateOpen, setDateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useImperativeHandle(ref, () => ({
    present: () => sheetRef.current?.present(),
    dismiss: () => sheetRef.current?.dismiss(),
    open: () => {
      setPickedUri(null);
      setDateMs(Date.now());
      setDateOpen(false);
      setSaving(false);
      sheetRef.current?.present();
    },
  }));

  const dateLocale = locale === 'en' ? enUS : fr;
  const sameDay = new Date(dateMs).toDateString() === new Date().toDateString();
  const dateLabel = sameDay
    ? t('body.entry.today', { date: format(new Date(dateMs), 'd MMM', { locale: dateLocale }) })
    : format(new Date(dateMs), 'd MMM yyyy', { locale: dateLocale });
  const weight = weightOnDay(db, dateMs);

  const onPick = (fromCamera: boolean) => {
    void pickProgressPhoto(fromCamera, t).then((picked) => {
      if (!picked) return;
      setPickedUri(picked.uri);
      setDateMs(picked.takenAt);
    });
  };

  const onSave = () => {
    if (!pickedUri || saving) return;
    setSaving(true);
    const uri = pickedUri;
    const takenAt = Math.min(dateMs, Date.now());
    void (async () => {
      let stored = uri;
      try {
        stored = await copyToDocuments(uri, 'progress', newId());
      } catch {
        stored = uri;
      }
      addProgressPhoto(db, { uri: stored, takenAt, pose });
      haptics.light();
      showToast({ message: t('photos.added') });
      setSaving(false);
      sheetRef.current?.dismiss();
      onSaved?.();
    })();
  };

  const onCancelPick = () => {
    void confirm({ title: t('common.remove'), confirmLabel: t('common.remove'), cancelLabel: t('common.cancel') }).then((ok) => {
      if (ok) setPickedUri(null);
    });
  };

  return (
    <Sheet ref={sheetRef} snapPoints={['85%']}>
      <View style={styles.content}>
        <View style={styles.toolbar}>
          <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={() => sheetRef.current?.dismiss()} />
          <Text variant="hSm">{t('photos.addTitle')}</Text>
          <Button title={t('photos.addConfirm')} variant="primary" size="sm" disabled={!pickedUri || saving} onPress={onSave} />
        </View>
        {!pickedUri ? (
          <View style={styles.pickRow}>
            <Button title={t('common.camera')} variant="secondary" size="md" onPress={() => onPick(true)} />
            <Button title={t('common.gallery')} variant="secondary" size="md" onPress={() => onPick(false)} />
          </View>
        ) : (
          <View style={styles.previewWrap}>
            <Image source={{ uri: pickedUri }} cachePolicy="disk" style={styles.preview} contentFit="cover" />
            <Button title={t('common.remove')} variant="ghost" size="sm" onPress={onCancelPick} />
          </View>
        )}
        <SegmentedControl
          options={PHOTO_POSES.map((key) => ({ key, label: t(`photos.poses.${key}`) }))}
          value={pose}
          onChange={(key) => setPose(key as PhotoPose)}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={t('photos.changeDate')} onPress={() => setDateOpen((v) => !v)} style={styles.dateRow}>
          <Text variant="bodySm">{dateLabel}</Text>
        </Pressable>
        {dateOpen ? (
          <DateTimePicker
            value={new Date(dateMs)}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={new Date()}
            onChange={(_, d) => {
              if (d) setDateMs(Math.min(d.getTime(), Date.now()));
              if (Platform.OS === 'android') setDateOpen(false);
            }}
          />
        ) : null}
        <Text variant="caption" tone="t3">
          {weight != null ? t('photos.weightOfDay', { value: `${formatNumber(kgToUnit(weight, weightUnit), locale, 1)} ${weightUnit}` }) : t('photos.noWeight')}
        </Text>
      </View>
    </Sheet>
  );
});

ProgressPhotoSheet.displayName = 'ProgressPhotoSheet';

const styles = StyleSheet.create({
  content: { gap: space.md },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  pickRow: { flexDirection: 'row', gap: space.sm },
  previewWrap: { alignItems: 'center', gap: space.sm },
  preview: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.card },
  dateRow: { minHeight: 44, justifyContent: 'center' },
});
