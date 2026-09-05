import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { AppBackground } from '@/components/ui/AppBackground'
import { IconButton } from '@/components/ui/IconButton'
import { Screen } from '@/components/ui/Screen'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Text } from '@/components/ui/Text'
import { IconMoreHorizontal } from '@/components/ui/icons'
import { ExerciseMedia } from '@/components/exercises/ExerciseMedia'
import { AboutTab } from '@/components/exercises/page/AboutTab'
import { ChartsTab } from '@/components/exercises/page/ChartsTab'
import { ExerciseCtaDock } from '@/components/exercises/page/ExerciseCtaDock'
import { HistoryTab } from '@/components/exercises/page/HistoryTab'
import { RecordsTab } from '@/components/exercises/page/RecordsTab'
import { getCatalogExercise } from '@/catalog/index'
import { db } from '@/db/client'
import { archiveCustomExercise } from '@/db/repo/exercises'
import { useExerciseIndex } from '@/hooks/use-exercise-index'
import { useActiveWorkout } from '@/store/active-workout'
import { useRoutineEditor } from '@/store/routine-editor'
import { confirm } from '@/store/dialog'
import { useSettings } from '@/store/settings'
import { showToast } from '@/store/toast'
import { useTheme } from '@/theme/ThemeProvider'
import { radius, space } from '@/theme/tokens';

type Tab = 'about' | 'history' | 'charts' | 'records'

export default function ExercisePage() {
  const { t } = useTranslation()
  const router = useRouter()
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ id: string; modal?: string }>()
  // Param validation (G-063): expo-router may hand an array or undefined.
  const idParam = params.id
  const id = typeof idParam === 'string' && idParam.length > 0 ? idParam : null
  // `?modal=1` marks the sheet presentation (logger block name, routine editor):
  // the leading control is then ✕ (common.close) instead of ‹.
  const isModal = params.modal === '1'
  const weightUnit = useSettings((s) => s.weightUnit)
  const { index, isReady } = useExerciseIndex()
  const [tab, setTab] = useState<Tab>('about')
  const view = index.find((v) => v.id === id) ?? null
  const raw = id ? getCatalogExercise(id) : undefined
  const active = useActiveWorkout((s) => s.workout)
  const addExercise = useActiveWorkout((s) => s.addExercises)
  const routineOpen = useRoutineEditor((s) => s.draft !== null)

  if (!id) {
    return (
      <>
        <Stack.Screen options={{ title: t('common.error') }} />
        <Screen>
          <EmptyState title={t('exercises.page.notFound')} cta={{ title: t('common.back'), onPress: () => router.back() }} />
        </Screen>
      </>
    )
  }

  if (!isReady || !view) {
    return (
      <>
        <Stack.Screen options={{ title: t('common.error') }} />
        <Screen>
          <Text>{isReady ? t('exercises.page.notFound') : t('common.loading')}</Text>
          {isReady ? <Button title={t('common.back')} variant="ghost" onPress={() => router.back()} /> : null}
        </Screen>
      </>
    )
  }

  const onAdd = async () => {
    if (routineOpen) {
      useRoutineEditor.getState().addExercises([id])
      showToast({ message: t('exercises.page.addedToRoutine') })
      return
    }
    if (!active) return
    await addExercise([id])
    showToast({ message: t('exercises.page.addedToWorkout') })
  }

  // I-005: floating CTA when no workout is active — start an empty workout
  // with this exercise instead of sending the user to the hub.
  const onStart = async () => {
    await useActiveWorkout.getState().startEmpty()
    await addExercise([id])
    showToast({ message: t('exercises.page.addedToWorkout') })
  }

  const onArchive = async () => {
    const ok = await confirm({ title: t('exercises.form.archiveTitle', { name: view.name }), body: t('exercises.form.archiveBody'), confirmLabel: t('common.delete'), destructive: true })
    if (ok) {
      archiveCustomExercise(db, id)
      router.back()
    }
  }

  const menuActions: MenuAction[] = [
    { id: 'edit', title: t('common.edit'), image: 'pencil' },
    { id: 'archive', title: t('exercises.form.archive'), image: 'archivebox' },
  ]

  const onPressMenuAction = ({ nativeEvent }: NativeActionEvent) => {
    if (nativeEvent.event === 'edit') router.push({ pathname: '/exercise/edit', params: { id } })
    else if (nativeEvent.event === 'archive') void onArchive()
  }

  const showAdd = routineOpen || active != null

  return (
    <>
    {/* H-013: native header carries the exercise name; the back chevron (or
        ✕ in sheet mode) replaces the custom back control. */}
    <Stack.Screen
      options={{
        title: view.name,
        headerLeft:
          isModal
            ? () => <IconButton icon="close" label={t('common.close')} size={36} variant="header" onPress={() => router.back()} />
            : undefined,
      }}
    />
    <View style={styles.fill}>
    <Screen
      stickyHeaderIndices={[2]}
      // I-005: the floating CTA (lg = 56 pt) sits `space.lg` above the bottom
      // safe inset — the last section needs its height + both gaps on top of
      // the offset so it is never hidden under the button.
      contentContainerStyle={{ paddingBottom: insets.bottom + space.lg + 56 + space.lg }}
    >
      <View style={styles.header}>
        <ExerciseMedia mediaKey={view.media} name={view.name} primary={[view.primaryMuscle]} secondary={view.secondaryMuscles} />
        {/* I-015: the native large title carries the exercise name — no
            in-content duplicate. The Perso badge stays for customs. */}
        {view.isCustom ? (
          <View style={styles.titleRow}>
            <View style={[styles.perso, { backgroundColor: c.s2 }]}>
              <Text variant="micro" tone="t2">
                {t('exercises.custom')}
              </Text>
            </View>
          </View>
        ) : null}
        <Text variant="caption" tone="t3">
          {t(`muscles.${view.primaryMuscle}`)} · {t(`equipment.${view.equipment}`)} · {t(`measureTypes.${view.measureType}`)}
        </Text>
        <View style={styles.actions}>
          {showAdd ? (
            <Button
              title={t('common.add')}
              accessibilityLabel={t(routineOpen ? 'exercises.page.addToRoutine' : 'exercises.page.addToWorkout')}
              variant="secondary"
              size="sm"
              onPress={onAdd}
            />
          ) : null}
          {view.isCustom ? (
            <MenuView actions={menuActions} onPressAction={onPressMenuAction} shouldOpenOnLongPress={false}>
              {/* J-007: trigger keeps a subtle veil, no hairline border (the
                  header close button already uses IconButton header variant). */}
              <View style={[styles.more, { backgroundColor: c.s1 }]} accessibilityRole="button" accessibilityLabel={t('common.moreActions')}>
                <IconMoreHorizontal size={18} color={c.t1} />
              </View>
            </MenuView>
          ) : null}
        </View>
      </View>
      <View style={styles.sticky}>
        <SegmentedControl
          options={[
            { key: 'about', label: t('exercises.tabs.about') },
            { key: 'history', label: t('exercises.tabs.history') },
            { key: 'charts', label: t('exercises.tabs.charts') },
            { key: 'records', label: t('exercises.tabs.records') },
          ]}
          value={tab}
          onChange={(k) => setTab(k as Tab)}
        />
      </View>
      <View>
        {tab === 'about' ? <AboutTab view={view} raw={raw} hasMedia={view.media != null} /> : null}
        {tab === 'history' ? <HistoryTab exerciseId={id} measureType={view.measureType} unit={weightUnit} /> : null}
        {tab === 'charts' ? <ChartsTab exerciseId={id} measureType={view.measureType} unit={weightUnit} /> : null}
        {tab === 'records' ? <RecordsTab exerciseId={id} unit={weightUnit} /> : null}
      </View>
    </Screen>
    {/* I-005: floating bottom CTA — `space.lg` above the home indicator, pill,
        raised; "Ajouter" into the active workout/routine, otherwise start an
        empty workout with this exercise. */}
    <ExerciseCtaDock
      title={showAdd ? t('common.add') : t('workout.startEmpty')}
      accessibilityLabel={showAdd ? t(routineOpen ? 'exercises.page.addToRoutine' : 'exercises.page.addToWorkout') : t('workout.startEmpty')}
      onPress={showAdd ? onAdd : onStart}
    />
    {/* J-001: modals that present on their own carry their own background
        copy. It sits behind the content (`behind`) so `Screen` stays the
        first descendant and the large native title keeps collapsing. */}
    <View pointerEvents="none" style={styles.behind}>
      <AppBackground />
    </View>
    </View>
    </>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // J-001: the modal's own background copy, layered behind the content.
  behind: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 },
  header: { gap: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flexShrink: 1 },
  perso: { height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: radius.pill },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sticky: { paddingVertical: space.xs },
  more: { width: 36, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
})
