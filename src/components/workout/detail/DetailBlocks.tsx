import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Image } from 'expo-image'

import { Card } from '@/components/ui/Card'
import { SyncedImage } from '@/components/ui/SyncedImage'
import { Text } from '@/components/ui/Text'
import { Silhouette } from '@/components/silhouette/Silhouette'
import { db } from '@/db/client'
import { listRecords } from '@/db/repo/records'
import { formatChrono, formatSetShort, formatWeight, workoutDurationS, type WeightUnit } from '@/domain/calc'
import { formatRecordValue } from '@/domain/records'
import type { ExerciseView } from '@/catalog/types'
import type { WorkoutTree } from '@/db/repo/workouts'
import type { Muscle } from '@/domain/enums'
import { useTheme } from '@/theme/ThemeProvider'
import { radius, space } from '@/theme/tokens'
import PoweredBlack from '@/assets/strava/api_logo_pwrdBy_strava_horiz_black.png'
import PoweredLight from '@/assets/strava/api_logo_pwrdBy_strava_horiz_light.png'

interface Props {
  workout: WorkoutTree;
  views: Record<string, ExerciseView>;
  unit: WeightUnit;
  onOpenExercise: (id: string) => void;
  onOpenPhoto: (uri: string) => void;
}

/** Blocks of the workout detail: stats, muscles, exercises, records, Strava, photos. */
export function DetailBlocks({ workout, views, unit, onOpenExercise, onOpenPhoto }: Props) {
  const { t } = useTranslation()
  const { c, scheme } = useTheme()
  const primaries: Muscle[] = []
  const secondaries: Muscle[] = []
  for (const we of workout.exercises) {
    const view = views[we.exerciseId]
    if (!view) continue
    if (!primaries.includes(view.primaryMuscle)) primaries.push(view.primaryMuscle)
    for (const m of view.secondaryMuscles) {
      if (!secondaries.includes(m) && !primaries.includes(m)) secondaries.push(m)
    }
  }
  const records = (() => {
    try {
      return listRecords(db, { workoutId: workout.id })
    } catch {
      return []
    }
  })()
  const durationS = workoutDurationS(workout.startedAt, workout.endedAt ?? workout.startedAt)

  return (
    <View style={styles.container}>
      <Card style={styles.stats}>
        <View style={styles.stat}>
          <Text variant="numLg">{formatChrono(durationS)}</Text>
          <Text variant="micro" tone="t3">
            {t('workout.summary.duration')}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text variant="numLg">{formatWeight(workout.volumeKg, unit)}</Text>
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
      {primaries.length > 0 ? (
        <Card>
          <Silhouette primary={primaries} secondary={secondaries} width={200} />
        </Card>
      ) : null}
      {workout.description ? (
        <Card>
          <Text variant="bodySm">{workout.description}</Text>
        </Card>
      ) : null}
      {workout.exercises.map((we) => {
        const view = views[we.exerciseId]
        return (
          <Card key={we.id} style={styles.exercise}>
            <Pressable onPress={() => onOpenExercise(we.exerciseId)}>
              <Text variant="headline">{view?.name ?? we.exerciseId}</Text>
            </Pressable>
            {we.note ? (
              <Text variant="caption" tone="t3">
                {we.note}
              </Text>
            ) : null}
            <View style={styles.setRow}>
              <Text variant="micro" tone="t3" style={styles.col}>
                {t('workoutDetail.columnType')}
              </Text>
              <Text variant="micro" tone="t3" style={styles.col}>
                {t('workoutDetail.columnLoad')}
              </Text>
              <View style={styles.col} />
            </View>
            {we.sets.map((s) => (
              <View key={s.id} style={styles.setRow}>
                <View style={[styles.pill, { backgroundColor: s.setType === 'W' ? c.warm : s.setType === 'F' ? c.fail : s.setType === 'D' ? c.drop : 'transparent', borderColor: c.line }]}>
                  <Text variant="caption" tone={s.setType === 'N' ? 't1' : 'ink'}>
                    {t(`setTypes.short.${s.setType}`)}
                  </Text>
                </View>
                <Text variant="caption" tabular style={styles.col}>
                  {formatSetShort(s as never, (view?.measureType as never) ?? 'weight_reps', unit)}
                </Text>
                <Text variant="caption" tone="t3" style={styles.col}>
                  {s.rpe ? `RPE ${s.rpe}` : ''}
                </Text>
                {s.prFlags && (s.prFlags as unknown as string[]).length > 0 ? <Text>🏆</Text> : null}
              </View>
            ))}
          </Card>
        )
      })}
      {records.length > 0 ? (
        <Card>
          <Text variant="headline">{t('workout.summary.records')}</Text>
          {records.map((r) => (
            <Text key={r.id} variant="bodySm">
              {t('workoutDetail.recordLine', {
                exercise: views[r.exerciseId]?.name ?? r.exerciseId,
                kind: t(`records.kind.${r.kind}`),
                value: formatRecordValue(r.kind, r.value, unit),
              })}
            </Text>
          ))}
        </Card>
      ) : null}
      {workout.stravaActivityId != null ? (
        <View style={styles.strava}>
          <Text variant="caption" tone="t3">
            {workout.stravaState === 'sent' ? t('workoutDetail.stravaPublished') : workout.stravaState === 'pending' ? t('workoutDetail.stravaPending') : t('workoutDetail.stravaFailed')}
          </Text>
          {workout.importSource === 'strava' ? (
            <View style={styles.poweredRow}>
              <Text variant="micro" tone="t3">
                {t('strava.poweredBy')}
              </Text>
              <Image
                source={scheme === 'dark' ? PoweredLight : PoweredBlack}
                style={styles.poweredImage}
                contentFit="contain"
                accessibilityLabel={t('strava.poweredBy')}
              />
            </View>
          ) : null}
        </View>
      ) : null}
      {workout.photos.length > 0 ? (
        <View style={styles.photos}>
          {workout.photos.map((p, i) => (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={t('workoutDetail.photoA11y', { n: i + 1, total: workout.photos.length })} onPress={() => onOpenPhoto(p.uri)}>
              <SyncedImage table="workout_photos" id={p.id} uri={p.uri} style={styles.photo} contentFit="cover" />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: space.md },
  stats: { flexDirection: 'row', justifyContent: 'space-around', padding: space.md },
  stat: { alignItems: 'center', gap: space.xs },
  exercise: { gap: space.sm, padding: space.md },
  setRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingVertical: 2 },
  col: { flex: 1, textAlign: 'left' },
  pill: { width: 28, height: 24, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  photos: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  photo: { width: 96, height: 96, borderRadius: radius.sm },
  strava: { gap: space.xs },
  poweredRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  poweredImage: { height: 16, aspectRatio: 365 / 37 },
})