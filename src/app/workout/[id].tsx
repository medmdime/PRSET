import React from 'react'
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconButton } from '@/components/ui/IconButton'
import { Screen } from '@/components/ui/Screen'
import { Text } from '@/components/ui/Text'
import { Silhouette } from '@/components/silhouette/Silhouette'
import { db } from '@/db/client'
import { getWorkout, deleteWorkout } from '@/db/repo/workouts'
import { routineFromWorkout } from '@/db/repo/routines'
import { resolveExercise } from '@/catalog/index'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { exercises } from '@/db/schema'
import { isNull } from 'drizzle-orm'
import { formatChrono, formatSetShort, formatWeight } from '@/domain/calc'
import { useSettings } from '@/store/settings'
import { useActiveWorkout } from '@/store/active-workout'
import { showToast } from '@/store/toast'
import { confirm } from '@/store/dialog'
import type { Muscle } from '@/domain/enums'

export default function WorkoutDetailScreen() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id as string
  const weightUnit = useSettings((s) => s.weightUnit)
  const workout = (() => {
    try {
      return getWorkout(db as unknown as import('@/db/types').AppDb, id)
    } catch {
      return null
    }
  })()
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)))
  const locale = i18n.language === 'en' ? 'en' : 'fr'

  if (!workout) {
    return (
      <Screen title={t('workout.detail.notFound', { defaultValue: 'Introuvable' })}>
        <Button title={t('common.back')} variant="ghost" onPress={() => router.back()} />
      </Screen>
    )
  }

  const duration = workout.endedAt ? Math.floor((workout.endedAt - workout.startedAt) / 1000) : 0
  const primaries: Muscle[] = []
  const secondaries: Muscle[] = []
  for (const we of workout.exercises) {
    const view = resolveExercise(we.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale as never)
    if (view) {
      if (!primaries.includes(view.primaryMuscle as Muscle)) primaries.push(view.primaryMuscle as Muscle)
      for (const m of (view.secondaryMuscles as Muscle[]) ?? []) if (!secondaries.includes(m) && !primaries.includes(m)) secondaries.push(m)
    }
  }

  const onRepeat = async () => {
    const active = useActiveWorkout.getState().workout
    if (active) {
      const ok = await confirm({ title: t('workout.alreadyActiveTitle'), body: t('workout.alreadyActiveTitle'), confirmLabel: t('workout.alreadyActiveReplace') })
      if (!ok) return
      await useActiveWorkout.getState().abandon()
    }
    const { startWorkoutFromWorkout } = await import('@/db/repo/workouts')
    const { db: dbClient } = await import('@/db/client')
    startWorkoutFromWorkout(dbClient as unknown as import('@/db/types').AppDb, id)
    await useActiveWorkout.getState().hydrate()
    router.push('/logger' as never)
  }

  const onSaveRoutine = () => {
    const r = routineFromWorkout(db as unknown as import('@/db/types').AppDb, id)
    showToast({ message: t('workout.routineSaved', { title: r.title }) })
    router.push(`/routine/${r.id}` as never)
  }

  const onDelete = async () => {
    const ok = await confirm({ title: t('home.delete.title'), body: t('home.delete.body'), confirmLabel: t('common.delete'), destructive: true })
    if (ok) {
      deleteWorkout(db as unknown as import('@/db/types').AppDb, id)
      showToast({ message: t('home.deleted') })
      router.back()
    }
  }

  return (
    <Screen title={workout.title}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="caption" tone="t3">
          {new Date(workout.startedAt).toLocaleDateString(locale)} · {new Date(workout.startedAt).toLocaleTimeString()} → {workout.endedAt ? new Date(workout.endedAt).toLocaleTimeString() : '—'}
        </Text>
        <Card style={styles.stats}>
          <View style={styles.stat}>
            <Text variant="numLg">{formatChrono(duration)}</Text>
            <Text variant="micro" tone="t3">
              {t('workout.summary.duration')}
            </Text>
          </View>
          <View style={styles.stat}>
            <Text variant="numLg">{formatWeight(workout.volumeKg, weightUnit as never)}</Text>
            <Text variant="micro" tone="t3">
              {t('workout.summary.volume')}
            </Text>
          </View>
          <View style={styles.stat}>
            <Text variant="numLg">{workout.setCount}</Text>
            <Text variant="micro" tone="t3">
              {t('workout.summary.sets')}
            </Text>
          </View>
          {workout.prCount > 0 ? (
            <View style={styles.stat}>
              <Text variant="numLg">🏆 {workout.prCount}</Text>
              <Text variant="micro" tone="t3">
                {t('workout.summary.records')}
              </Text>
            </View>
          ) : null}
        </Card>
        <Card>
          <Silhouette primary={primaries} secondary={secondaries} width={200} />
        </Card>
        {workout.description ? (
          <Card>
            <Text variant="bodySm">{workout.description}</Text>
          </Card>
        ) : null}
        {workout.exercises.map((we) => {
          const view = resolveExercise(we.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale as never)
          return (
            <Card key={we.id} style={styles.exercise}>
              <Pressable onPress={() => router.push(`/exercise/${we.exerciseId}` as never)}>
                <Text variant="headline">{view?.name ?? we.exerciseId}</Text>
              </Pressable>
              {we.note ? <Text variant="caption" tone="t3">{we.note}</Text> : null}
              {we.sets.map((s, idx) => (
                <View key={s.id} style={styles.setRow}>
                  <View style={[styles.pill, { backgroundColor: s.setType === 'W' ? '#FFAE00' : s.setType === 'F' ? '#FF5A5F' : s.setType === 'D' ? '#7B8FE8' : 'transparent', borderColor: '#333' }]}>
                    <Text variant="caption" tone={s.setType === 'W' ? 'ink' : 't1'}>
                      {s.setType === 'W' ? 'W' : s.setType === 'F' ? 'F' : s.setType === 'D' ? 'D' : String(idx + 1)}
                    </Text>
                  </View>
                  <Text variant="caption">{formatSetShort(s as never, (view?.measureType as never) ?? 'weight_reps', weightUnit as never)}</Text>
                  <Text variant="caption" tone="t3">
                    {s.rpe ? `RPE ${s.rpe}` : ''}
                  </Text>
                  {s.prFlags && (s.prFlags as unknown as string[]).length > 0 ? <Text>🏆</Text> : null}
                </View>
              ))}
            </Card>
          )
        })}
        {workout.photos.length > 0 ? (
          <View style={styles.photos}>
            {workout.photos.map((p) => (
              <Image key={p.id} source={{ uri: p.uri }} style={styles.photo} />
            ))}
          </View>
        ) : null}
        <View style={styles.actions}>
          <Button title={t('workout.actions.repeat')} variant="primary" size="md" onPress={onRepeat} />
          <Button title={t('workout.actions.saveRoutine')} variant="secondary" size="md" onPress={onSaveRoutine} />
          <Button title={t('workout.actions.delete')} variant="ghost" size="md" onPress={onDelete} />
        </View>
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { gap: 12, padding: 16, paddingBottom: 40 },
  stats: { flexDirection: 'row', justifyContent: 'space-around', padding: 12 },
  stat: { alignItems: 'center', gap: 4 },
  exercise: { gap: 8, padding: 12 },
  setRow: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 2 },
  pill: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  photos: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  photo: { width: 96, height: 96, borderRadius: 8 },
  actions: { gap: 8, marginTop: 12 },
})
