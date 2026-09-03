import React, { useMemo, useRef, useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Screen } from '@/components/ui/Screen'
import { EmptyState } from '@/components/ui/EmptyState'
import { DetailActions } from '@/components/workout/detail/DetailActions'
import { DetailBlocks } from '@/components/workout/detail/DetailBlocks'
import { DetailHeader } from '@/components/workout/detail/DetailHeader'
import { PhotoViewer } from '@/components/workout/detail/PhotoViewer'
import { SaveRoutineSheet, type SaveRoutineSheetHandle } from '@/components/workout/SaveRoutineSheet'
import { db } from '@/db/client'
import { getWorkout } from '@/db/repo/workouts'
import { useWorkoutActions } from '@/hooks/use-workout-actions'
import { useExerciseIndex } from '@/hooks/use-exercise-index'
import { useLocale } from '@/lib/locale'
import { useSettings } from '@/store/settings'
import { space } from '@/theme/tokens';

export default function WorkoutDetailScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const locale = useLocale()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id as string
  const weightUnit = useSettings((s) => s.weightUnit)
  const { index } = useExerciseIndex()
  const [viewerFor, setViewerFor] = useState<string | null>(null)
  const saveRoutineRef = useRef<SaveRoutineSheetHandle>(null)
  const { editWorkout, removeWorkout, repeatWorkout } = useWorkoutActions()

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

  if (!workout) {
    return (
      <Screen title={t('common.error')}>
        <EmptyState title={t('workoutDetail.notFoundTitle')} cta={{ title: t('common.back'), onPress: () => router.back() }} />
      </Screen>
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

  return (
    <Screen title={workout.title}>
      <ScrollView contentContainerStyle={styles.content}>
        <DetailHeader workout={workout} locale={locale} onEdit={onEdit} onSaveRoutine={onSaveRoutine} onShare={() => router.push(`/logger/share?workoutId=${id}` as never)} onDelete={() => void onDelete()} />
        <DetailBlocks workout={workout} views={views} unit={weightUnit} onOpenExercise={(eid) => router.push(`/exercise/${eid}` as never)} onOpenPhoto={setViewerFor} />
        <DetailActions onRepeat={onRepeat} />
      </ScrollView>
      <PhotoViewer uri={viewerFor} onClose={() => setViewerFor(null)} />
      <SaveRoutineSheet ref={saveRoutineRef} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { gap: space.md, padding: space.lg, paddingBottom: space.xxl },
})
