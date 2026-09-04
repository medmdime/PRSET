import React, { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Screen } from '@/components/ui/Screen'
import { Text } from '@/components/ui/Text'
import { EnumPicker } from '@/components/exercises/EnumPicker'
import { Stepper } from '@/components/ui/Stepper'
import { db } from '@/db/client'
import { archiveCustomExercise, createCustomExercise, updateCustomExercise } from '@/db/repo/exercises'
import { useSettings } from '@/store/settings'
import { usePickerStore } from '@/store/picker'
import { showToast } from '@/store/toast'
import { confirm } from '@/store/dialog'
import { newId } from '@/lib/ids'
import type { Equipment, MeasureType, Muscle } from '@/domain/enums'
import { EQUIPMENT, MEASURE_TYPES, MUSCLES } from '@/domain/enums'
import { exercises } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { useTheme } from '@/theme/ThemeProvider'
import { hasDuplicateName, pickExercisePhoto, useBeforeRemoveGuard } from '@/hooks/use-exercise-edit'
import { radius, space } from '@/theme/tokens'

export default function ExerciseEditScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{ id?: string; name?: string; returnTo?: string }>()
  const barDefault = useSettings((s) => s.barKg)
  const { c } = useTheme()
  const existing = params.id ? (db.select().from(exercises).where(eq(exercises.id, params.id as string)).get() as typeof exercises.$inferSelect | undefined) : undefined
  const [name, setName] = useState(existing?.name ?? (params.name as string) ?? '')
  const [nameEn, setNameEn] = useState(existing?.nameEn ?? '')
  const [measureType, setMeasureType] = useState<MeasureType>((existing?.measureType as MeasureType) ?? 'weight_reps')
  const [primaryMuscle, setPrimaryMuscle] = useState<Muscle>((existing?.primaryMuscle as Muscle) ?? 'pectoraux')
  const [secondaryMuscles, setSecondaryMuscles] = useState<Muscle[]>((existing?.secondaryMuscles as Muscle[]) ?? [])
  const [equipment, setEquipment] = useState<Equipment>((existing?.equipment as Equipment) ?? 'barre')
  const [barKg, setBarKg] = useState(existing?.barKg ?? barDefault)
  const [photoUri, setPhotoUri] = useState(existing?.mediaUri ?? null)
  const [error, setError] = useState<string | null>(null)

  const [snapshot] = useState({
    name: existing?.name ?? (params.name as string) ?? '',
    nameEn: existing?.nameEn ?? '',
    measureType: (existing?.measureType as MeasureType) ?? 'weight_reps',
    primaryMuscle: (existing?.primaryMuscle as Muscle) ?? 'pectoraux',
    secondaryMuscles: (existing?.secondaryMuscles as Muscle[]) ?? [],
    equipment: (existing?.equipment as Equipment) ?? 'barre',
    barKg: existing?.barKg ?? barDefault,
    photoUri: existing?.mediaUri ?? null,
  })
  const dirty =
    name !== snapshot.name ||
    nameEn !== snapshot.nameEn ||
    measureType !== snapshot.measureType ||
    primaryMuscle !== snapshot.primaryMuscle ||
    equipment !== snapshot.equipment ||
    barKg !== snapshot.barKg ||
    photoUri !== snapshot.photoUri ||
    secondaryMuscles.length !== snapshot.secondaryMuscles.length ||
    secondaryMuscles.some((m, i) => m !== snapshot.secondaryMuscles[i])
  const [saved, setSaved] = useState(false)
  useBeforeRemoveGuard(dirty, saved)

  const duplicate = hasDuplicateName(name, params.id)

  const onPickPhoto = (fromCamera: boolean) => {
    void pickExercisePhoto(params.id ?? newId(), fromCamera).then((uri) => {
      if (uri) setPhotoUri(uri)
    })
  }

  const onSave = () => {
    if (!name.trim()) {
      setError(t('exercises.form.errorName'))
      return
    }
    if (params.id) {
      updateCustomExercise(db, params.id as string, { name: name.trim(), nameEn: nameEn || null, measureType, primaryMuscle, secondaryMuscles, equipment, barKg: equipment === 'barre' || equipment === 'smith' ? barKg : null, mediaUri: photoUri })
      if (params.returnTo === 'picker') usePickerStore.getState().setPreselectId(params.id as string)
    } else {
      const created = createCustomExercise(db, { id: newId(), name: name.trim(), nameEn: nameEn || null, measureType, primaryMuscle, secondaryMuscles, equipment, barKg: equipment === 'barre' || equipment === 'smith' ? barKg : null, mediaUri: photoUri })
      if (params.returnTo === 'picker') usePickerStore.getState().setPreselectId(created.id)
    }
    setSaved(true)
    showToast({ message: t('exercises.form.toastSaved') })
    router.back()
  }

  const onArchive = async () => {
    if (!params.id) return
    const ok = await confirm({ title: t('exercises.form.archiveTitle', { name }), body: t('exercises.form.archiveBody'), confirmLabel: t('common.delete'), destructive: true })
    if (ok) {
      archiveCustomExercise(db, params.id as string)
      router.back()
    }
  }

  const onPrimaryChange = (v: Muscle) => {
    setPrimaryMuscle(v)
    setSecondaryMuscles((prev) => prev.filter((m) => m !== v))
  }

  return (
    <Screen title={params.id ? t('exercises.form.editTitle') : t('exercises.form.newTitle')}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text variant="caption" tone="t3">
            {t('exercises.form.private')}
          </Text>
          <Field label={t('exercises.form.name')} value={name} onChangeText={setName} placeholder={t('exercises.form.namePlaceholder')} />
          {error ? <Text variant="caption" tone="fail">{error}</Text> : null}
          {duplicate ? (
            <Text variant="caption" tone="t3">
              {t('exercises.form.duplicateHint')}
            </Text>
          ) : null}
          <Field label={t('exercises.form.nameEn')} value={nameEn} onChangeText={setNameEn} placeholder={t('exercises.form.nameEn')} />
          <EnumPicker title={t('exercises.form.measureType')} options={[...MEASURE_TYPES]} labels={(v) => t(`measureTypes.${v}`)} value={measureType} onChange={(v) => setMeasureType(v as MeasureType)} />
          <EnumPicker title={t('exercises.form.primaryMuscle')} options={[...MUSCLES]} labels={(v) => t(`muscles.${v}`)} value={primaryMuscle} onChange={(v) => onPrimaryChange(v as Muscle)} />
          <EnumPicker title={t('exercises.form.secondaryMuscles')} options={MUSCLES.filter((m) => m !== primaryMuscle)} labels={(v) => t(`muscles.${v}`)} value={secondaryMuscles} multi onChange={(v) => setSecondaryMuscles(v as Muscle[])} />
          <EnumPicker title={t('exercises.form.equipment')} options={[...EQUIPMENT]} labels={(v) => t(`equipment.${v}`)} value={equipment} onChange={(v) => setEquipment(v as Equipment)} />
          {(equipment === 'barre' || equipment === 'smith') && <Stepper value={barKg} onChange={setBarKg} step={2.5} min={5} max={30} format={(n) => `${n} kg`} />}
          <View style={styles.photoRow}>
            {photoUri ? <Image source={{ uri: photoUri }} style={styles.photo} /> : <View style={[styles.photoPlaceholder, { backgroundColor: c.s2 }]} />}
            <Button title={t('exercises.form.photo')} variant="ghost" size="sm" onPress={() => onPickPhoto(false)} />
            <Button title={t('common.camera')} variant="ghost" size="sm" onPress={() => onPickPhoto(true)} />
            {photoUri ? <Button title={t('common.remove')} variant="ghost" size="sm" onPress={() => setPhotoUri(null)} /> : null}
          </View>
          <Button title={t('common.save')} variant="primary" size="lg" onPress={onSave} />
          {params.id ? <Button title={t('exercises.form.archive')} variant="ghost" size="md" onPress={onArchive} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: space.md, padding: space.lg },
  photoRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  photo: { width: 64, height: 64, borderRadius: radius.sm },
  photoPlaceholder: { width: 64, height: 64, borderRadius: radius.sm },
})