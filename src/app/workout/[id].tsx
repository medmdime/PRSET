import React, { useMemo, useState } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Screen } from '@/components/ui/Screen'
import { EmptyState } from '@/components/ui/EmptyState'
import { DetailActions } from '@/components/workout/detail/DetailActions'
import { DetailBlocks } from '@/components/workout/detail/DetailBlocks'
import { DetailHeader } from '@/components/workout/detail/DetailHeader'
import { PhotoViewer } from '@/components/workout/detail/PhotoViewer'
import { db } from '@/db/client'
import { deleteWorkout, getWorkout, restoreWorkout } from '@/db/repo/workouts'
import { routineFromWorkout } from '@/db/repo/routines'
import { useExerciseIndex } from '@/hooks/use-exercise-index'
import { useLocale } from '@/lib/locale'
import { useSettings } from '@/store/settings'
import { useActiveWorkout } from '@/store/active-workout'
import { confirm } from '@/store/dialog'
import { showToast } from '@/store/toast'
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

  const onRepeat = async () => {
    const active = useActiveWorkout.getState().workout
    if (active) {
      const ok = await confirm({ title: t('workout.alreadyActiveTitle'), body: t('workout.alreadyActiveTitle'), confirmLabel: t('workout.alreadyActiveReplace') })
      if (!ok) return
      await useActiveWorkout.getState().abandon()
    }
    await useActiveWorkout.getState().repeatWorkout(id)
    router.push('/logger' as never)
  }

  const onSaveRoutine = () => {
    const r = routineFromWorkout(db, id)
    showToast({ message: t('workoutDetail.savedAsRoutineToast') })
    router.push(`/routine/${r.id}` as never)
  }

  const onDelete = async () => {
    const ok = await confirm({ title: t('workoutDetail.deleteTitle'), body: t('workoutDetail.deleteBody'), confirmLabel: t('common.delete'), destructive: true })
    if (ok) {
      deleteWorkout(db, id)
      showToast({ message: t('home.deletedToast'), action: { label: t('common.undo'), onPress: () => restoreWorkout(db, id) } })
      router.back()
    }
  }

  return (
    <Screen title={workout.title}>
      <ScrollView contentContainerStyle={styles.content}>
        <DetailHeader workout={workout} locale={locale} onSaveRoutine={onSaveRoutine} onDelete={onDelete} />
        <DetailBlocks workout={workout} views={views} unit={weightUnit} onOpenExercise={(eid) => router.push(`/exercise/${eid}` as never)} onOpenPhoto={setViewerFor} />
        <DetailActions onRepeat={onRepeat} />
      </ScrollView>
      <PhotoViewer uri={viewerFor} onClose={() => setViewerFor(null)} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { gap: space.md, padding: space.lg, paddingBottom: space.xxl },
})