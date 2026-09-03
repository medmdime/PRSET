import React from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'

import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { IconButton } from '@/components/ui/IconButton'
import { Text } from '@/components/ui/Text'
import { formatDurationHuman, formatWeight } from '@/domain/calc'
import { resolveExercise } from '@/catalog/index'
import { db } from '@/db/client'
import { exercises } from '@/db/schema'
import { isNull } from 'drizzle-orm'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import type { Workout } from '@/db/schema'
import { useSettings } from '@/store/settings'
import { deleteWorkout } from '@/db/repo/workouts'
import { confirm } from '@/store/dialog'
import { showToast } from '@/store/toast'
import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'

export function WorkoutCard({ workout }: { workout: Workout }) {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const weightUnit = useSettings((s) => s.weightUnit)
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)))
  const menuRef = React.useRef<SheetHandle>(null)
  const preview = React.useMemo(() => {
    try {
      const workoutExercises = (require('@/db/schema') as typeof import('@/db/schema')).workoutExercises
      const workoutSets = (require('@/db/schema') as typeof import('@/db/schema')).workoutSets
      const { eq, and, asc } = require('drizzle-orm') as typeof import('drizzle-orm')
      const exRows = db.select().from(workoutExercises).where(and(eq(workoutExercises.workoutId, workout.id), isNull(workoutExercises.deletedAt))).orderBy(asc(workoutExercises.position)).all() as typeof workoutExercises.$inferSelect[]
      return exRows.slice(0, 3).map((we) => {
        const view = resolveExercise(we.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], i18n.language === 'en' ? 'en' : 'fr')
        const sets = db.select().from(workoutSets).where(and(eq(workoutSets.workoutExerciseId, we.id), isNull(workoutSets.deletedAt))).all() as typeof workoutSets.$inferSelect[]
        return { name: view?.name ?? we.exerciseId, sets: sets.length }
      })
    } catch {
      return []
    }
  }, [workout.id, custom, i18n.language])
  const relative = React.useMemo(() => {
    try {
      const { formatDistanceToNowStrict } = require('date-fns') as typeof import('date-fns')
      const { fr } = require('date-fns/locale/fr') as typeof import('date-fns/locale/fr')
      return formatDistanceToNowStrict(new Date(workout.startedAt), { addSuffix: true, locale: i18n.language === 'en' ? undefined : fr })
    } catch {
      return new Date(workout.startedAt).toLocaleDateString()
    }
  }, [workout.startedAt, i18n.language])
  return (
    <>
      <Pressable onPress={() => router.push(`/workout/${workout.id}` as never)}>
        <Card style={styles.card}>
          <View style={styles.header}>
            <Text variant="headline">{workout.title}</Text>
            <Text variant="caption" tone="t3">
              {relative}
            </Text>
            <IconButton icon="more-horizontal" label={t('common.moreActions')} size={36} onPress={() => menuRef.current?.present()} />
          </View>
          <View style={styles.chips}>
            <Chip label={`⏱ ${formatDurationHuman((workout.endedAt ?? workout.startedAt) - workout.startedAt)}`} />
            <Chip label={`🏋️ ${formatWeight(workout.volumeKg, weightUnit as never)}`} />
            {workout.prCount > 0 ? <Chip label={`🏆 ${workout.prCount}`} /> : null}
          </View>
          {preview.map((p, i) => (
            <Text key={i} variant="bodySm">
              {p.sets} × {p.name}
            </Text>
          ))}
          {workout.volumeKg === 0 ? null : null}
        </Card>
      </Pressable>
      <Sheet ref={menuRef} snapPoints={['30%']}>
        <View style={styles.menu}>
          <Button title={t('home.menu.share', { defaultValue: 'Partager' })} variant="ghost" onPress={() => { menuRef.current?.dismiss(); router.push(`/share/${workout.id}` as never) }} />
          <Button title={t('home.menu.edit', { defaultValue: 'Modifier' })} variant="ghost" onPress={() => { menuRef.current?.dismiss(); router.push({ pathname: '/logger', params: { edit: workout.id } } as never) }} />
          <Button
            title={t('home.menu.delete', { defaultValue: 'Supprimer' })}
            variant="ghost"
            onPress={async () => {
              const ok = await confirm({ title: t('home.delete.title'), body: t('home.delete.body'), confirmLabel: t('common.delete'), destructive: true })
              if (ok) {
                deleteWorkout(db as unknown as import('@/db/types').AppDb, workout.id)
                showToast({ message: t('home.deleted') })
                menuRef.current?.dismiss()
              }
            }}
          />
        </View>
      </Sheet>
    </>
  )
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', gap: 8 },
  menu: { gap: 8, padding: 16 },
})
