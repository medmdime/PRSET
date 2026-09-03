import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { Image } from 'expo-image'

import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { IconButton } from '@/components/ui/IconButton'
import { IconDumbbell, IconTimer } from '@/components/ui/icons'
import { Text } from '@/components/ui/Text'
import { formatDurationHuman, formatWeight } from '@/domain/calc'
import { useLocale } from '@/lib/locale'
import { dateCaption } from '@/lib/date-caption'
import type { Workout } from '@/db/schema'
import type { WorkoutCardPreview } from '@/db/repo/workouts'
import { useSettings } from '@/store/settings'
import { radius, space } from '@/theme/tokens'

export const WorkoutCard = React.memo(function WorkoutCard({ workout, preview, onMenu, compact }: { workout: Workout; preview?: WorkoutCardPreview; onMenu?: () => void; compact?: boolean }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const router = useRouter()
  const weightUnit = useSettings((s) => s.weightUnit)
  const photo = preview?.photoUri ?? null

  if (compact) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={t('home.cardA11y', { title: workout.title, date: dateCaption(workout.startedAt, locale, t), volume: formatWeight(workout.volumeKg, weightUnit), records: workout.prCount })} onPress={() => router.push(`/workout/${workout.id}` as never)}>
        <Card style={styles.compact}>
          <View style={styles.compactRow}>
            <Text variant="headline" numberOfLines={1} style={styles.title}>
              {workout.title}
            </Text>
            <Text variant="caption" tone="t3">
              {dateCaption(workout.startedAt, locale, t)}
            </Text>
          </View>
          <View style={styles.chips}>
            <Chip label={formatDurationHuman((workout.endedAt ?? workout.startedAt) - workout.startedAt, locale)} leading={<IconTimer size={14} />} />
            <Chip label={formatWeight(workout.volumeKg, weightUnit)} leading={<IconDumbbell size={14} />} />
            {workout.prCount > 0 ? <Chip label={`🏆 ${workout.prCount}`} /> : null}
          </View>
          {workout.importSource === 'strava' ? (
            <Text variant="micro" tone="t3">
              {t('strava.poweredBy')}
            </Text>
          ) : null}
        </Card>
      </Pressable>
    )
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('home.cardA11y', { title: workout.title, date: dateCaption(workout.startedAt, locale, t), volume: formatWeight(workout.volumeKg, weightUnit), records: workout.prCount })} onPress={() => router.push(`/workout/${workout.id}` as never)}>
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text variant="headline" numberOfLines={1} style={styles.title}>
            {workout.title}
          </Text>
          <Text variant="caption" tone="t3">
            {dateCaption(workout.startedAt, locale, t)}
          </Text>
          <IconButton icon="more-horizontal" label={t('common.moreActions')} size={36} onPress={onMenu ?? (() => {})} />
        </View>
        <View style={styles.chips}>
          <Chip label={formatDurationHuman((workout.endedAt ?? workout.startedAt) - workout.startedAt, locale)} leading={<IconTimer size={14} />} />
          <Chip label={formatWeight(workout.volumeKg, weightUnit)} leading={<IconDumbbell size={14} />} />
          {workout.prCount > 0 ? <Chip label={`🏆 ${workout.prCount}`} /> : null}
        </View>
        {workout.importSource === 'strava' ? (
          <Text variant="micro" tone="t3">
            {t('strava.poweredBy')}
          </Text>
        ) : null}
        {photo ? <Image source={{ uri: photo }} cachePolicy="disk" contentFit="cover" transition={150} style={styles.photo} /> : null}
        {preview && preview.exerciseCount > 0 ? (
          <Text variant="caption" tone="t3">
            {t('home.seeAllExercises', { count: preview.exerciseCount })}
          </Text>
        ) : null}
      </Card>
    </Pressable>
  )
})

const styles = StyleSheet.create({
  card: { gap: space.sm, padding: space.md },
  compact: { gap: space.xs, padding: space.md, minHeight: 72 },
  compactRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1 },
  chips: { flexDirection: 'row', gap: space.sm },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md },
})