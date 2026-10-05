import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { headerActions } from '@/components/navigation/header-actions';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { IconCamera } from '@/components/ui/icons';
import { EnumPicker } from '@/components/exercises/EnumPicker';
import { Stepper } from '@/components/ui/Stepper';
import { db } from '@/db/client';
import { archiveCustomExercise, createCustomExercise, getCustomExercise, updateCustomExercise } from '@/db/repo/exercises';
import { useSettings } from '@/store/settings';
import { usePickerStore } from '@/store/picker';
import { showToast } from '@/store/toast';
import { confirm } from '@/store/dialog';
import { newId } from '@/lib/ids';
import type { Equipment, MeasureType, Muscle } from '@/domain/enums';
import { EQUIPMENT, MEASURE_TYPES, MUSCLES } from '@/domain/enums';
import { isValidExerciseName } from '@/domain/exercise-name';
import { useTheme } from '@/theme/ThemeProvider';
import { hasDuplicateName, pickExercisePhoto, useBeforeRemoveGuard } from '@/hooks/use-exercise-edit';
import { radius, screenMargin, space } from '@/theme/tokens';

export default function ExerciseEditScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; name?: string; returnTo?: string }>();
  const barDefault = useSettings((s) => s.barKg);
  const { c } = useTheme();
  const existing = params.id ? getCustomExercise(db, params.id) : null;
  const [name, setName] = useState(existing?.name ?? (params.name as string) ?? '');
  const [nameEn, setNameEn] = useState(existing?.nameEn ?? '');
  const [measureType, setMeasureType] = useState<MeasureType>((existing?.measureType as MeasureType) ?? 'weight_reps');
  const [primaryMuscle, setPrimaryMuscle] = useState<Muscle>((existing?.primaryMuscle as Muscle) ?? 'pectoraux');
  const [secondaryMuscles, setSecondaryMuscles] = useState<Muscle[]>((existing?.secondaryMuscles as Muscle[]) ?? []);
  const [equipment, setEquipment] = useState<Equipment>((existing?.equipment as Equipment) ?? 'autre');
  const [barKg, setBarKg] = useState(existing?.barKg ?? barDefault);
  const [photoUri, setPhotoUri] = useState(existing?.mediaUri ?? null);
  const [error, setError] = useState<string | null>(null);
  const photoSheet = useRef<SheetHandle>(null);

  const [snapshot] = useState({
    name: existing?.name ?? (params.name as string) ?? '',
    nameEn: existing?.nameEn ?? '',
    measureType: (existing?.measureType as MeasureType) ?? 'weight_reps',
    primaryMuscle: (existing?.primaryMuscle as Muscle) ?? 'pectoraux',
    secondaryMuscles: (existing?.secondaryMuscles as Muscle[]) ?? [],
    equipment: (existing?.equipment as Equipment) ?? 'autre',
    barKg: existing?.barKg ?? barDefault,
    photoUri: existing?.mediaUri ?? null,
  });
  const dirty =
    name !== snapshot.name ||
    nameEn !== snapshot.nameEn ||
    measureType !== snapshot.measureType ||
    primaryMuscle !== snapshot.primaryMuscle ||
    equipment !== snapshot.equipment ||
    barKg !== snapshot.barKg ||
    photoUri !== snapshot.photoUri ||
    secondaryMuscles.length !== snapshot.secondaryMuscles.length ||
    secondaryMuscles.some((m, i) => m !== snapshot.secondaryMuscles[i]);
  const [saved, setSaved] = useState(false);
  useBeforeRemoveGuard(dirty, saved);

  const duplicate = hasDuplicateName(db, name, params.id);
  const canSave = isValidExerciseName(name) && measureType != null && primaryMuscle != null;

  const doPickPhoto = (fromCamera: boolean) => {
    void pickExercisePhoto(params.id ?? newId(), fromCamera).then((uri) => {
      if (uri) setPhotoUri(uri);
      photoSheet.current?.dismiss();
    });
  };

  const onSave = () => {
    if (!isValidExerciseName(name)) {
      setError(t('exercises.form.errorName'));
      return;
    }
    if (params.id) {
      updateCustomExercise(db, params.id as string, { name: name.trim(), nameEn: nameEn || null, measureType, primaryMuscle, secondaryMuscles, equipment, barKg: equipment === 'barre' || equipment === 'smith' ? barKg : null, mediaUri: photoUri });
      if (params.returnTo === 'picker') usePickerStore.getState().setPreselectId(params.id as string);
    } else {
      const created = createCustomExercise(db, { id: newId(), name: name.trim(), nameEn: nameEn || null, measureType, primaryMuscle, secondaryMuscles, equipment, barKg: equipment === 'barre' || equipment === 'smith' ? barKg : null, mediaUri: photoUri });
      if (params.returnTo === 'picker') usePickerStore.getState().setPreselectId(created.id);
    }
    setSaved(true);
    showToast({ message: t('exercises.form.toastSaved') });
    router.back();
  };

  const onArchive = async () => {
    if (!params.id) return;
    const ok = await confirm({ title: t('exercises.form.archiveTitle', { name }), body: t('exercises.form.archiveBody'), confirmLabel: t('common.delete'), destructive: true });
    if (ok) {
      archiveCustomExercise(db, params.id as string);
      router.back();
    }
  };

  const onPrimaryChange = (v: Muscle) => {
    setPrimaryMuscle(v);
    setSecondaryMuscles((prev) => prev.filter((m) => m !== v));
  };

  return (
    <>
    {/* H-013: compact editor header — Annuler / Enregistrer live in the
        native header instead of the custom ModalHeader. */}
    <Stack.Screen
      options={{
        title: params.id ? t('exercises.form.editTitle') : t('exercises.form.newTitle'),
        ...headerActions({
          left: [{ kind: 'text', label: t('common.cancel'), onPress: () => router.back() }],
          right: [{ kind: 'text', role: 'confirm', variant: 'success', label: t('common.save'), disabled: !canSave, onPress: onSave }],
        }),
      }}
    />
    <Screen fixed>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text variant="caption" tone="t3">
            {t('exercises.form.photo')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('exercises.form.photo')}
            onPress={() => photoSheet.current?.present()}
            style={[styles.photoTile, { backgroundColor: c.s2, borderRadius: radius.lg }]}
          >
            {photoUri ? (
              <Image source={{ uri: photoUri }} cachePolicy="disk" style={[styles.photoImg, { borderRadius: radius.lg }]} />
            ) : (
              <IconCamera size={28} color={c.t3} />
            )}
          </Pressable>
          <Field
            label={t('exercises.form.name')}
            value={name}
            onChangeText={setName}
            placeholder={t('exercises.form.namePlaceholder')}
            maxLength={60}
            error={error ?? undefined}
            accessibilityHint={t('common.required')}
          />
          {duplicate ? (
            <Text variant="caption" tone="t3">
              {t('exercises.form.duplicateHint')}
            </Text>
          ) : null}
          <Field label={t('exercises.form.nameEn')} value={nameEn} onChangeText={setNameEn} placeholder={t('exercises.form.nameEn')} />
          <EnumPicker
            title={t('exercises.form.measureType')}
            options={[...MEASURE_TYPES]}
            labels={(v) => t(`measureTypes.${v}`)}
            helper={(v) => t(`exercises.form.measureTypeHelp.${v}`)}
            required
            value={measureType}
            onChange={(v) => setMeasureType(v as MeasureType)}
          />
          <EnumPicker
            title={t('exercises.form.primaryMuscle')}
            options={[...MUSCLES]}
            labels={(v) => t(`muscles.${v}`)}
            required
            value={primaryMuscle}
            onChange={(v) => onPrimaryChange(v as Muscle)}
          />
          <EnumPicker
            title={t('exercises.form.secondaryMuscles')}
            options={MUSCLES.filter((m) => m !== primaryMuscle)}
            labels={(v) => t(`muscles.${v}`)}
            value={secondaryMuscles}
            multi
            onChange={(v) => setSecondaryMuscles(v as Muscle[])}
          />
          <EnumPicker
            title={t('exercises.form.equipment')}
            options={[...EQUIPMENT]}
            labels={(v) => t(`equipment.${v}`)}
            value={equipment}
            onChange={(v) => setEquipment(v as Equipment)}
          />
          {equipment === 'barre' || equipment === 'smith' ? (
            <View style={styles.barRow}>
              <Text variant="caption" tone="t2">
                {t('exercises.form.barWeight')}
              </Text>
              <Stepper
                value={barKg}
                onChange={setBarKg}
                step={2.5}
                min={0}
                max={60}
                format={(n) => `${n} kg`}
                accessibilityLabel={t('exercises.form.barWeight')}
              />
            </View>
          ) : null}
          {params.id ? <Button title={t('exercises.form.archive')} variant="destructive" size="md" onPress={onArchive} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <Sheet ref={photoSheet} snapPoints={['32%']}>
        <View style={styles.sheet}>
          <Button title={t('common.takePhoto')} variant="ghost" onPress={() => doPickPhoto(true)} />
          <Button title={t('common.pickPhoto')} variant="ghost" onPress={() => doPickPhoto(false)} />
          {photoUri ? (
            <Button
              title={t('common.removePhoto')}
              variant="destructive"
              onPress={() => {
                setPhotoUri(null);
                photoSheet.current?.dismiss();
              }}
            />
          ) : null}
        </View>
      </Sheet>
    </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: screenMargin, paddingTop: space.md, paddingBottom: space.xl, gap: space.md },
  photoTile: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photoImg: { width: 96, height: 96 },
  barRow: { gap: space.sm },
  sheet: { gap: space.sm },
});
