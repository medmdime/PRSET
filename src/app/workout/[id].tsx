import React, { useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Screen } from '@/components/ui/Screen'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { DetailActions } from '@/components/workout/detail/DetailActions'
import { DetailBlocks } from '@/components/workout/detail/DetailBlocks'
import { DetailHeader, DetailMenuButton, detailMenuActions, runDetailMenuAction } from '@/components/workout/detail/DetailHeader'
import { PhotoViewer } from '@/components/workout/detail/PhotoViewer'
import { SaveRoutineSheet, type SaveRoutineSheetHandle } from '@/components/workout/SaveRoutineSheet'
import { useBottomInset } from '@/components/navigation/BannerSlot'
import { HeaderActions, sheetCloseAction, sheetCloseHeader } from '@/components/navigation/header-actions'
import { SheetBackground } from '@/components/navigation/sheet'
import { db } from '@/db/client'
import { getWorkout } from '@/db/repo/workouts'
import { useWorkoutActions } from '@/hooks/use-workout-actions'
import { useExerciseIndex } from '@/hooks/use-exercise-index'
import { useLocale } from '@/lib/locale'
import { useActiveWorkout } from '@/store/active-workout'
import { useSettings } from '@/store/settings'

/** Scroll reserve above the docked CTA: dock (~64) + breathing room (G-066). */
const DOCK_RESERVE = 96

export default function WorkoutDetailScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const locale = useLocale()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id as string
  const weightUnit = useSettings((s) => s.weightUnit)
  const { index } = useExerciseIndex()
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const saveRoutineRef = useRef<SaveRoutineSheetHandle>(null)
  const { editWorkout, removeWorkout, repeatWorkout } = useWorkoutActions()
  const activeId = useActiveWorkout((s) => s.workout?.id)
  const bottomInset = useBottomInset()

  const workout = useMemo(() => {
    try {
      return getWorkout(db, id)
    } catch {
      return null
    }
  }, [id])
  const views = useMemo(() => {
    const out: Record<string, (typeof index)[number]> = {}
    for (const we of workout?.exercises ?? []) {
      const v = index.find((x) => x.id === we.exerciseId)
      if (v) out[we.exerciseId] = v
    }
    return out
  }, [workout, index])

  useEffect(() => {
    const handle = setTimeout(() => setReady(true), 0)
    return () => clearTimeout(handle)
  }, [])

  // The active workout lives in /logger: viewing it here redirects there.
  useEffect(() => {
    if (activeId != null && activeId === id) router.replace('/logger')
  }, [activeId, id, router])

  const viewingActive = activeId != null && activeId === id
  if (viewingActive || !ready) {
    return (
      <Screen>
        <Skeleton height={96} />
        <Skeleton height={180} />
        <Skeleton height={180} />
      </Screen>
    )
  }

  if (!workout) {
    return (
      <>
        <Stack.Screen options={{ title: t('workoutDetail.notFoundTitle'), ...sheetCloseHeader() }} />
        <Screen>
          <EmptyState title={t('workoutDetail.notFoundTitle')} cta={{ title: t('common.back'), onPress: () => router.back() }} />
        </Screen>
      </>
    )
  }

  const onRepeat = () => {
    void repeatWorkout(id)
  }

  const onEdit = () => {
    void editWorkout(id)
  }

  const onSaveRoutine = () => {
    saveRoutineRef.current?.open(id, workout.title)
  }

  const onDelete = async () => {
    const deleted = await removeWorkout(id, workout.stravaState)
    if (deleted) router.back()
  }

  const onOpenPhoto = (uri: string) => {
    const found = workout.photos.findIndex((p) => p.uri === uri)
    setViewerIndex(found >= 0 ? found : 0)
  }

  // The Répéter CTA is docked below the scroll (DetailActions), so the
  // scroll content reserves its height (G-066).
  const menuHandlers = { onEdit, onSaveRoutine, onShare: () => router.push({ pathname: '/logger/share', params: { workoutId: id } }), onDelete: () => void onDelete() }

  return (
    <View style={styles.root}>
      {/* The workout opens as a sheet: title, ✕, and the ⋯ menu on the right. */}
      <Stack.Screen
        options={{
          title: workout.title,
        }}
      />
      <HeaderActions
        left={[sheetCloseAction()]}
        right={[{ kind: 'menu', label: t('common.moreActions'), actions: detailMenuActions(t), onAction: (action) => runDetailMenuAction(action, menuHandlers), android: <DetailMenuButton {...menuHandlers} /> }]}
      />
      <Screen
        contentContainerStyle={{ paddingBottom: bottomInset + DOCK_RESERVE }}
        style={styles.scroll}
      >
        <DetailHeader workout={workout} locale={locale} />
        <DetailBlocks workout={workout} views={views} unit={weightUnit} onOpenExercise={(eid) => router.push({ pathname: '/exercise/[id]', params: { id: eid } })} onOpenPhoto={onOpenPhoto} />
      </Screen>
      <DetailActions onRepeat={onRepeat} />
      <PhotoViewer photos={workout.photos} index={viewerIndex} onClose={() => setViewerIndex(null)} />
      <SaveRoutineSheet ref={saveRoutineRef} />
      <SheetBackground />
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
})
