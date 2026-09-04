import React, { useMemo } from 'react'
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { Image } from 'expo-image'

import { Card } from '@/components/ui/Card'
import { PressableScale } from '@/components/ui/PressableScale'
import { Chip } from '@/components/ui/Chip'
import { IconButton } from '@/components/ui/IconButton'
import { Text } from '@/components/ui/Text'
import { formatDurationHuman, formatWeight } from '@/domain/calc'
import { useExerciseIndex } from '@/hooks/use-exercise-index'
import { useLocale } from '@/lib/locale'
import { dateCaption } from '@/lib/date-caption'
import type { Workout } from '@/db/schema'
import type { WorkoutCardPreview } from '@/db/repo/workouts'
import { useSettings } from '@/store/settings'
import { radius, space } from '@/theme/tokens'

interface WorkoutCardProps {
  workout: Workout
  preview?: WorkoutCardPreview
  onMenu?: () => void
  onShare?: () => void
  onEdit?: () => void
  onDelete?: () => void
  compact?: boolean
}

export const WorkoutCard = React.memo(function WorkoutCard({ workout, preview, onMenu, onShare, onEdit, onDelete, compact }: WorkoutCardProps) {
  const { t } = useTranslation()
  const locale = useLocale()
  const router = useRouter()
  const weightUnit = useSettings((s) => s.weightUnit)
  const { index } = useExerciseIndex()
  const photo = preview?.photoUri ?? null

  const names = useMemo(() => {
    const out = new Map<string, string>()
    for (const v of index) out.set(v.id, v.name)
    return out
  }, [index])

  const durationS = Math.max(0, Math.round(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000))
  const durationHuman = formatDurationHuman(durationS, locale)
  const volumeHuman = formatWeight(workout.volumeKg, weightUnit, { tonnes: true, locale })
  const a11yLabel = t('home.cardA11y', { title: workout.title, date: dateCaption(workout.startedAt, locale, t), volume: volumeHuman, records: workout.prCount })

  const onShareAction = onShare ?? onMenu ?? (() => {})
  const onEditAction = onEdit ?? onMenu ?? (() => {})
  const onDeleteAction = onDelete ?? onMenu ?? (() => {})
  const actions = [
    { name: 'share', label: t('common.share') },
    { name: 'edit', label: t('common.edit') },
    { name: 'delete', label: t('common.delete') },
  ]
  const onAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'share') onShareAction()
    else if (event.nativeEvent.actionName === 'edit') onEditAction()
    else if (event.nativeEvent.actionName === 'delete') onDeleteAction()
  }

  const chips = (
    <View style={styles.chips}>
      <Chip size="sm" label={t('home.chipDuration', { duration: durationHuman })} />
      <Chip size="sm" label={t('home.chipVolume', { volume: volumeHuman })} />
      {workout.prCount > 0 ? <Chip size="sm" selected label={t('home.chipRecords', { count: workout.prCount })} /> : null}
    </View>
  )

  if (compact) {
    return (
      <PressableScale accessibilityRole="button" accessibilityLabel={a11yLabel} accessibilityActions={actions} onAccessibilityAction={onAction} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}>
        <Card style={styles.compact}>
          <View style={styles.compactRow}>
            <Text variant="headline" numberOfLines={1} style={styles.title}>
              {workout.title}
            </Text>
            <Text variant="caption" tone="t3">
              {dateCaption(workout.startedAt, locale, t)}
            </Text>
          </View>
          {chips}
          {workout.importSource === 'strava' ? (
            <Text variant="micro" tone="t3">
              {t('strava.poweredBy')}
            </Text>
          ) : null}
        </Card>
      </PressableScale>
    )
  }

  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={a11yLabel} accessibilityActions={actions} onAccessibilityAction={onAction} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}>
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text variant="headline" numberOfLines={1} style={styles.title}>
            {workout.title}
          </Text>
          <IconButton icon="more-horizontal" label={t('common.moreActions')} size={44} onPress={onMenu ?? (() => {})} />
        </View>
        <Text variant="caption" tone="t3">
          {t('home.cardMeta', { relative: dateCaption(workout.startedAt, locale, t), duration: durationHuman })}
        </Text>
        {chips}
        {preview ? (
          <View style={styles.preview}>
            {preview.exercises.slice(0, 3).map((e) => (
              <Text key={e.exerciseId} variant="bodySm" tone="t2" numberOfLines={1}>
                {t('home.exerciseLine', { count: e.setCount, name: names.get(e.exerciseId) ?? e.exerciseId })}
              </Text>
            ))}
          </View>
        ) : null}
        {preview && preview.exerciseCount > 3 ? (
          <Text variant="caption" tone="t3">
            {t('home.seeAllExercises', { count: preview.exerciseCount })}
          </Text>
        ) : null}
        {workout.importSource === 'strava' ? (
          <Text variant="micro" tone="t3">
            {t('strava.poweredBy')}
          </Text>
        ) : null}
        {photo ? <Image source={{ uri: photo }} cachePolicy="disk" contentFit="cover" transition={150} style={styles.photo} /> : null}
      </Card>
    </PressableScale>
  )
})

const styles = StyleSheet.create({
  card: { gap: space.sm },
  compact: { gap: space.xs, minHeight: 72 },
  compactRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1 },
  chips: { flexDirection: 'row', gap: space.sm },
  preview: { gap: space.xs },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md },
})
