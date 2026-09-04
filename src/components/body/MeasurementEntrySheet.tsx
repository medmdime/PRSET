import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { Image } from 'expo-image';
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { displayValue, parseInput } from '@/components/body/format';
import { EnumPicker } from '@/components/exercises/EnumPicker';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { addMeasurement, deleteMeasurement, restoreMeasurement, updateMeasurement } from '@/db/repo/measurements';
import type { BodyMeasurement } from '@/db/schema';
import { formatNumber } from '@/domain/calc';
import { MEASUREMENT_KINDS, type MeasurementKind } from '@/domain/enums';
import { onWeightAdded } from '@/integrations/health/sync';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

export interface EntryOpen {
  kind: MeasurementKind;
  measurement?: BodyMeasurement;
}

export interface MeasurementEntrySheetHandle extends SheetHandle {
  open(target: EntryOpen): void;
}

/** Copy a picked photo into the app's measurements dir; null when cancelled. */
async function pickBodyPhoto(fromCamera: boolean): Promise<string | null> {
  const picker = await import('expo-image-picker');
  const res = fromCamera
    ? await picker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 })
    : await picker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
  if (res.canceled) return null;
  const asset = res.assets[0];
  return asset ? asset.uri : null;
}

async function persistBodyPhoto(id: string, sourceUri: string): Promise<string> {
  try {
    const { File, Directory, Paths } = await import('expo-file-system');
    const dir = new Directory(Paths.document, 'measurements');
    if (!dir.exists) dir.create();
    const dest = new File(dir, `${id}.jpg`);
    new File(sourceUri).copy(dest);
    return dest.uri;
  } catch {
    return sourceUri;
  }
}

/** B2 entry sheet (spec 07.2): kind, value in the user's unit, date, note, photo. */
export const MeasurementEntrySheet = forwardRef<MeasurementEntrySheetHandle, { onSaved?: () => void }>(function MeasurementEntrySheet({ onSaved }, ref) {
  const { t } = useTranslation();
  const locale = useLocale();
  const weightUnit = useSettings((s) => s.weightUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);
  const sheetRef = useRef<SheetHandle>(null);

  const [kind, setKind] = useState<MeasurementKind>('weight');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingPhoto, setExistingPhoto] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [dateMs, setDateMs] = useState(Date.now());
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({
    present: () => sheetRef.current?.present(),
    dismiss: () => sheetRef.current?.dismiss(),
    open: (target) => {
      const m = target.measurement;
      setKind(m ? (m.kind as MeasurementKind) : target.kind);
      setEditingId(m ? m.id : null);
      setExistingPhoto(m?.photoUri ?? null);
      setText(m ? formatNumber(displayValue(m.kind as MeasurementKind, m.value, { weightUnit, lengthUnit }).value, locale, 2) : '');
      setDateMs(m?.measuredAt ?? Date.now());
      setNote(m?.note ?? '');
      setPhotoUri(null);
      setPhotoRemoved(false);
      setDateOpen(false);
      setError(null);
      sheetRef.current?.present();
    },
  }));

  const units = { weightUnit, lengthUnit };
  const unitLabel = kind === 'weight' ? t(`units.${weightUnit}`) : kind === 'bodyfat' ? t('units.percent') : t(`units.${lengthUnit}`);
  const dateLocale = locale === 'en' ? enUS : fr;
  const sameDay = new Date(dateMs).toDateString() === new Date().toDateString();
  const dateLabel = sameDay ? t('body.entry.today', { date: format(new Date(dateMs), 'd MMM', { locale: dateLocale }) }) : format(new Date(dateMs), 'd MMM yyyy', { locale: dateLocale });
  const shownPhoto = photoUri ?? existingPhoto;

  const onSave = () => {
    const canonical = parseInput(kind, text, units);
    if (canonical == null) {
      setError(t('body.entry.invalid'));
      return;
    }
    setError(null);
    const trimmedNote = note.trim().slice(0, 80);
    const savePhoto = async (id: string) => {
      if (photoUri) {
        const dest = await persistBodyPhoto(id, photoUri);
        updateMeasurement(db, id, { photoUri: dest });
      }
    };
    if (editingId) {
      updateMeasurement(db, editingId, { kind, value: canonical, measuredAt: Math.min(dateMs, Date.now()), note: trimmedNote || null, photoUri: photoUri ? null : photoRemoved ? null : undefined });
      void savePhoto(editingId);
    } else {
      const at = Math.min(dateMs, Date.now());
      const row = addMeasurement(db, { kind, value: canonical, measuredAt: at, note: trimmedNote || null });
      void savePhoto(row.id);
      // Health mirror (T-113): a weigh-in flows to Health when the source of
      // truth is PRSET. Fire-and-forget: Health never fails the save.
      if (kind === 'weight') void onWeightAdded(canonical, at).catch(() => {});
    }
    haptics.light();
    showToast({ message: t('body.saved') });
    sheetRef.current?.dismiss();
    onSaved?.();
  };

  const onDelete = () => {
    if (!editingId) return;
    const id = editingId;
    void confirm({ title: t('body.entry.deleteConfirm'), confirmLabel: t('common.delete'), cancelLabel: t('common.cancel'), destructive: true }).then((ok) => {
      if (!ok) return;
      deleteMeasurement(db, id);
      haptics.rigid();
      showToast({ message: t('body.detail.deleted'), action: { label: t('common.undo'), onPress: () => restoreMeasurement(db, id) } });
      sheetRef.current?.dismiss();
      onSaved?.();
    });
  };

  return (
    <Sheet ref={sheetRef} snapPoints={['75%']}>
      <View style={styles.content}>
        <View style={styles.toolbar}>
          <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={() => sheetRef.current?.dismiss()} />
          <Text variant="hSm">{t(`body.kinds.${kind}`)}</Text>
          <Button title={t('body.entry.save')} variant="primary" size="sm" onPress={onSave} />
        </View>
        <EnumPicker title={t('body.entry.kind')} options={[...MEASUREMENT_KINDS]} labels={(v) => t(`body.kinds.${v}`)} value={kind} onChange={(v) => setKind(v as MeasurementKind)} />
        <Field
          label={t('body.entry.value')}
          value={text}
          onChangeText={(v) => {
            setText(v);
            if (error) setError(null);
          }}
          placeholder="78,4"
          error={error ?? undefined}
          keyboardType="decimal-pad"
          autoFocus
          returnKeyType="done"
          accessibilityLabel={t('body.entry.valueLabel', { unit: unitLabel })}
          right={
            <Text variant="caption" tone="t3">
              {unitLabel}
            </Text>
          }
        />
        <Pressable accessibilityRole="button" accessibilityLabel={t('body.entry.date')} onPress={() => setDateOpen((v) => !v)} style={styles.dateRow}>
          <Text variant="bodySm">{dateLabel}</Text>
        </Pressable>
        {dateOpen ? (
          <DateTimePicker
            value={new Date(Math.min(dateMs, Date.now()))}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={new Date()}
            onChange={(_, d) => {
              if (d) setDateMs(Math.min(d.getTime(), Date.now()));
              if (Platform.OS === 'android') setDateOpen(false);
            }}
          />
        ) : null}
        <Field label={t('body.entry.note')} value={note} onChangeText={(v) => setNote(v.slice(0, 80))} placeholder={t('body.entry.notePlaceholder')} maxLength={80} />
        <Text variant="caption" tone="t3">
          {t('body.entry.photo')}
        </Text>
        {shownPhoto ? (
          <View style={styles.photoRow}>
            <Image source={{ uri: shownPhoto }} cachePolicy="disk" style={styles.thumb} contentFit="cover" />
            <Button
              title={t('common.remove')}
              variant="ghost"
              size="sm"
              onPress={() => {
                setPhotoUri(null);
                setExistingPhoto(null);
                setPhotoRemoved(true);
              }}
            />
          </View>
        ) : (
          <View style={styles.photoRow}>
            <Button title={t('common.camera')} variant="secondary" size="sm" onPress={() => void pickBodyPhoto(true).then((uri) => uri && setPhotoUri(uri))} />
            <Button title={t('common.gallery')} variant="secondary" size="sm" onPress={() => void pickBodyPhoto(false).then((uri) => uri && setPhotoUri(uri))} />
          </View>
        )}
        {editingId ? <Button title={t('common.delete')} variant="destructive" size="md" onPress={onDelete} /> : null}
      </View>
    </Sheet>
  );
});

MeasurementEntrySheet.displayName = 'MeasurementEntrySheet';

const styles = StyleSheet.create({
  content: { gap: space.md },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  dateRow: { minHeight: 44, justifyContent: 'center' },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  thumb: { width: 56, height: 56, borderRadius: 12 },
});
