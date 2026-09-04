import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { Image } from 'expo-image';
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { displayValue, parseInput } from '@/components/body/format';
import { pickProgressPhoto } from '@/components/body/photo-pick';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { addMeasurement, deleteMeasurement, latestByKind, linkWeightToPhotosOnDay, restoreMeasurement, updateMeasurement } from '@/db/repo/measurements';
import type { BodyMeasurement } from '@/db/schema';
import { formatNumber } from '@/domain/calc';
import type { MeasurementKind } from '@/domain/enums';
import { onWeightAdded } from '@/integrations/health/sync';
import { haptics } from '@/lib/haptics';
import { getLocale, useLocale } from '@/lib/locale';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { radius, space } from '@/theme/tokens';

export interface EntryOpen {
  kind: MeasurementKind;
  measurement?: BodyMeasurement;
  /** Last canonical value of the kind (kg / % / cm); shown as placeholder. Falls back to the repo latest. */
  lastValue?: number | null;
}

export interface MeasurementEntrySheetHandle extends SheetHandle {
  open(target: EntryOpen): void;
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

/** B2 entry sheet (spec 07.2): the kind comes from the caller (toolbar title), value in the user's unit, date, note, photo. */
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
  const [placeholder, setPlaceholder] = useState('');
  const [dateMs, setDateMs] = useState(Date.now());
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);

  useImperativeHandle(ref, () => ({
    present: () => sheetRef.current?.present(),
    dismiss: () => sheetRef.current?.dismiss(),
    open: (target) => {
      const m = target.measurement;
      const k = m ? (m.kind as MeasurementKind) : target.kind;
      setKind(k);
      setEditingId(m ? m.id : null);
      setExistingPhoto(m?.photoUri ?? null);
      const s = useSettings.getState();
      const u = { weightUnit: s.weightUnit, lengthUnit: s.lengthUnit };
      const loc = getLocale();
      setText(m ? formatNumber(displayValue(m.kind as MeasurementKind, m.value, u, loc).value, loc, 2) : '');
      const last = target.lastValue ?? latestByKind(db)[k]?.value ?? null;
      setPlaceholder(last == null ? '' : formatNumber(displayValue(k, last, u, loc).value, loc, 1));
      setDateMs(m?.measuredAt ?? Date.now());
      setNote(m?.note ?? '');
      setPhotoUri(null);
      setPhotoRemoved(false);
      setDateOpen(false);
      sheetRef.current?.present();
    },
  }));

  const units = { weightUnit, lengthUnit };
  const unitLabel = kind === 'weight' ? t(`units.${weightUnit}`) : kind === 'bodyfat' ? t('units.percent') : t(`units.${lengthUnit}`);
  const dateLocale = locale === 'en' ? enUS : fr;
  const sameDay = new Date(dateMs).toDateString() === new Date().toDateString();
  const dateLabel = sameDay ? t('body.entry.today', { date: format(new Date(dateMs), 'd MMM', { locale: dateLocale }) }) : format(new Date(dateMs), 'd MMM yyyy', { locale: dateLocale });
  const shownPhoto = photoUri ?? existingPhoto;

  const parsed = parseInput(kind, text, units);
  const invalid = text.trim().length > 0 && parsed == null;

  const onPickPhoto = () => {
    const labels = [t('common.camera'), t('common.gallery')];
    const run = (index: number) => {
      void pickProgressPhoto(index === 0).then((picked) => {
        if (picked) setPhotoUri(picked.uri);
      });
    };
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ options: [...labels, t('common.cancel')], cancelButtonIndex: 2 }, run);
    } else {
      Alert.alert(t('body.entry.addPhoto'), undefined, [{ text: labels[0], onPress: () => run(0) }, { text: labels[1]!, onPress: () => run(1) }, { text: t('common.cancel'), style: 'cancel' }]);
    }
  };

  const onSave = () => {
    const canonical = parseInput(kind, text, units);
    if (canonical == null) return;
    const trimmedNote = note.trim().slice(0, 80);
    const savePhoto = async (id: string) => {
      if (photoUri) {
        const dest = await persistBodyPhoto(id, photoUri);
        updateMeasurement(db, id, { photoUri: dest });
      }
    };
    const at = Math.min(dateMs, Date.now());
    if (editingId) {
      updateMeasurement(db, editingId, { value: canonical, measuredAt: at, note: trimmedNote || null, photoUri: photoUri ? null : photoRemoved ? null : undefined });
      void savePhoto(editingId);
    } else {
      const row = addMeasurement(db, { kind, value: canonical, measuredAt: at, note: trimmedNote || null });
      void savePhoto(row.id);
      // Health mirror (T-113): a weigh-in flows to Health when the source of
      // truth is PRSET. Fire-and-forget: Health never fails the save.
      if (kind === 'weight') void onWeightAdded(canonical, at).catch(() => {});
    }
    if (kind === 'weight') linkWeightToPhotosOnDay(db, at, canonical);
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
          <Button title={t('common.save')} variant="primary" size="sm" disabled={parsed == null} onPress={onSave} />
        </View>
        <Field
          label={t('body.entry.value')}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          error={invalid ? t('errors.invalidNumber') : undefined}
          keyboardType="decimal-pad"
          inSheet
          returnKeyType="done"
          accessibilityLabel={t('body.entry.valueLabel', { unit: unitLabel })}
          style={styles.valueField}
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
            onValueChange={(_, d) => {
              setDateMs(Math.min(d.getTime(), Date.now()));
              if (Platform.OS === 'android') setDateOpen(false);
            }}
            onDismiss={() => setDateOpen(false)}
          />
        ) : null}
        <Field label={t('body.entry.note')} value={note} onChangeText={(v) => setNote(v.slice(0, 80))} placeholder={t('body.entry.notePlaceholder')} maxLength={80} inSheet />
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
          <Button title={t('body.entry.addPhoto')} variant="ghost" size="md" onPress={onPickPhoto} />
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
  valueField: { minHeight: 56 },
  dateRow: { minHeight: 44, justifyContent: 'center' },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  thumb: { width: 56, height: 56, borderRadius: radius.md },
});
