import React, { useState } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'

import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { SyncedImage } from '@/components/ui/SyncedImage'
import { Text } from '@/components/ui/Text'
import { IconChevronRight, IconTrophy } from '@/components/ui/icons'
import { RecordBadge } from '@/components/records/RecordBadge'
import { Silhouette } from '@/components/silhouette/Silhouette'
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb'
import { db } from '@/db/client'
import { listRecords } from '@/db/repo/records'
import { markStravaPending } from '@/db/repo/workouts'
import { formatChrono, formatDurationHuman, formatSetShort, formatWeight, workoutDurationS, type WeightUnit } from '@/domain/calc'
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

/** Blocks of the workout detail: strava, stats, records, muscles, description, photos, exercises. */
export function DetailBlocks({ workout, views, unit, onOpenExercise, onOpenPhoto }: Props) {
  const { t, i18n } = useTranslation()
  const { c, scheme } = useTheme()
  const router = useRouter()
  const [expanded, setExpanded] = useState(false)
  const [tappedMuscle, setTappedMuscle] = useState<Muscle | null>(null)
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
  const locale = i18n.language?.startsWith('fr') ? 'fr' : 'en'
  const volumeLabel = formatWeight(workout.volumeKg, unit, { tonnes: true, locale })
  const durationLabel = formatDurationHuman(durationS, locale)
  const statsA11y = `${t('workout.summary.duration')} ${durationLabel}, ${t('workout.summary.volume')} ${volumeLabel}, ${workout.setCount} ${t('workout.summary.sets')}, ${workout.prCount} ${t('workout.summary.records')}`

  return (
    <View style={styles.container}>
      {workout.stravaState !== 'none' ? (
        <View style={styles.strava}>
          {workout.stravaState === 'sent' && workout.stravaActivityId != null ? (
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(`https://www.strava.com/activities/${workout.stravaActivityId}`)}>
              <Text variant="caption" tone="t3">
                {t('workoutDetail.stravaPublished')}
              </Text>
            </Pressable>
          ) : (
            <Text variant="caption" tone="t3">
              {workout.stravaState === 'failed' ? t('workoutDetail.stravaFailed') : t('workoutDetail.stravaPending')}
            </Text>
          )}
          {workout.stravaState === 'failed' ? (
            <Button variant="ghost" size="sm" title={t('strava.retry')} onPress={() => markStravaPending(db, workout.id)} />
          ) : null}
          {workout.importSource === 'strava' ? (
            <View style={styles.poweredRow}>
              <Text variant="micro" tone="t3">
                {t('strava.poweredBy')}
              </Text>
              <Image
                source={scheme === 'dark' ? PoweredLight : PoweredBlack}
                cachePolicy="disk"
                style={styles.poweredImage}
                contentFit="contain"
                accessibilityLabel={t('strava.poweredBy')}
              />
            </View>
          ) : null}
        </View>
      ) : null}
      <Card accessible accessibilityLabel={statsA11y} style={styles.stats}>
        <View style={styles.stat}>
          <Text variant="numLg" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {formatChrono(durationS)}
          </Text>
          <Text variant="micro" tone="t3" align="center" numberOfLines={1}>
            {t('workout.summary.duration')}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text variant="numLg" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {volumeLabel}
          </Text>
          <Text variant="micro" tone="t3" align="center" numberOfLines={1}>
            {t('workout.summary.volume')}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text variant="numLg" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {workout.setCount}
          </Text>
          <Text variant="micro" tone="t3" align="center" numberOfLines={1}>
            {t('workout.summary.sets')}
          </Text>
        </View>
        <View style={styles.stat}>
          <View style={styles.statRecords}>
            <IconTrophy size={22} color={c.record} />
            <Text variant="numLg" align="center" numberOfLines={1}>
              {workout.prCount}
            </Text>
          </View>
          <Text variant="micro" tone="t3" align="center" numberOfLines={1}>
            {t('workout.summary.records')}
          </Text>
        </View>
      </Card>
      {records.length > 0 ? (
        <Card>
          {records.map((r) => {
            // reps_at_weight labels interpolate the tier ("Reps @ {{weight}}");
            // without the param the raw "{{weight}}" stays visible (G-066).
            const kindLabel = r.kind === 'reps_at_weight' && r.weightKg != null ? t('records.kind.reps_at_weight', { weight: formatWeight(r.weightKg, unit, { locale }) }) : t(`records.kind.${r.kind}`)
            return (
              <Pressable key={r.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: r.exerciseId, tab: 'records' } })} style={styles.recordRow}>
                <View style={styles.recordMain}>
                  <Text variant="headline" numberOfLines={1}>
                    {views[r.exerciseId]?.name ?? r.exerciseId}
                  </Text>
                  <Text variant="caption" tone="t3" numberOfLines={1}>
                    {kindLabel}
                  </Text>
                </View>
                <Text variant="num" tabular numberOfLines={1}>
                  {formatRecordValue(r.kind, r.value, unit)}
                </Text>
                {r.previousValue != null ? (
                  <View style={[styles.deltaPill, { borderColor: c.line }]}>
                    <Text variant="caption" tone="success" numberOfLines={1}>
                      {t('workoutDetail.recordDelta', { delta: formatRecordValue(r.kind, r.value - r.previousValue, unit) })}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            )
          })}
        </Card>
      ) : null}
      {primaries.length > 0 ? (
        <View style={styles.muscles}>
          <Text variant="micro" tone="t3">
            {t('workout.summary.muscles')}
          </Text>
          <Silhouette primary={primaries} secondary={secondaries} width={358} onPressRegion={setTappedMuscle} />
          {tappedMuscle != null ? (
            <Text variant="caption" tone="t2">
              {t(`muscles.${tappedMuscle}`)}
            </Text>
          ) : null}
        </View>
      ) : null}
      {workout.description ? (
        <View style={styles.description}>
          <Text variant="body" tone="t2" numberOfLines={expanded ? undefined : 3}>
            {workout.description}
          </Text>
          <Button variant="ghost" size="sm" title={t('common.seeMore')} onPress={() => setExpanded((v) => !v)} />
        </View>
      ) : null}
      {workout.photos.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photosContent}>
          {workout.photos.map((p, i) => (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={t('workoutDetail.photoA11y', { n: i + 1, total: workout.photos.length })} onPress={() => onOpenPhoto(p.uri)}>
              <SyncedImage table="workout_photos" id={p.id} uri={p.uri} style={styles.photo} contentFit="cover" />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {workout.exercises.map((we) => {
        const view = views[we.exerciseId]
        const completed = we.sets.filter((s) => s.completed)
        return (
          <Card key={we.id} style={styles.exercise}>
            <Pressable accessibilityRole="button" onPress={() => onOpenExercise(we.exerciseId)} style={styles.exHeader}>
              <ExerciseThumb name={view?.name ?? we.exerciseId} mediaKey={view?.media ?? null} size={40} />
              <Text variant="headline" style={styles.exName}>
                {view?.name ?? we.exerciseId}
              </Text>
              {view?.isCustom ? <Chip size="sm" label={t('exercises.custom')} /> : null}
              <IconChevronRight size={20} color={c.t3} />
            </Pressable>
            {we.note ? (
              <Text variant="caption" tone="t3">
                {we.note}
              </Text>
            ) : null}
            <View style={styles.setRow}>
              <Text variant="micro" tone="t3" numberOfLines={1} style={styles.colIndex}>
                {t('workout.columns.set')}
              </Text>
              <Text variant="micro" tone="t3" numberOfLines={1} style={styles.colType}>
                {t('workoutDetail.columnType')}
              </Text>
              <Text variant="micro" tone="t3" numberOfLines={1} style={styles.col}>
                {t('workoutDetail.columnLoad')}
              </Text>
              <Text variant="micro" tone="t3" numberOfLines={1} style={styles.colRpe}>
                {t('workout.rpe')}
              </Text>
              <View style={styles.colTrophy} />
            </View>
            {completed.map((s, i) => (
              <View key={s.id} style={styles.setRow}>
                <Text variant="caption" tabular numberOfLines={1} style={styles.colIndex}>
                  {i + 1}
                </Text>
                <View style={styles.colType}>
                  <View style={[styles.pill, { backgroundColor: s.setType === 'W' ? c.warm : s.setType === 'F' ? c.fail : s.setType === 'D' ? c.drop : 'transparent', borderColor: c.line }]}>
                    <Text variant="caption" tone={s.setType === 'N' ? 't1' : 'ink'}>
                      {s.setType === 'N' ? '—' : t(`setTypes.short.${s.setType}`)}
                    </Text>
                  </View>
                </View>
                <Text variant="caption" tabular numberOfLines={1} style={styles.col}>
                  {formatSetShort(s, view?.measureType ?? 'weight_reps', unit)}
                </Text>
                <Text variant="caption" tabular tone="t3" numberOfLines={1} style={styles.colRpe}>
                  {s.rpe != null ? String(s.rpe) : '—'}
                </Text>
                <View style={styles.colTrophy}>{s.prFlags && (s.prFlags as unknown as string[]).length > 0 ? <RecordBadge size={22} /> : null}</View>
              </View>
            ))}
          </Card>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: space.md },
  stats: { flexDirection: 'row', justifyContent: 'space-around', gap: space.sm },
  stat: { flex: 1, alignItems: 'stretch', gap: space.xs },
  statRecords: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs },
  muscles: { gap: space.sm },
  description: { gap: space.xs },
  exercise: { gap: space.sm },
  exHeader: { flexDirection: 'row', gap: space.sm, alignItems: 'center', minHeight: 44 },
  exName: { flex: 1 },
  setRow: { flexDirection: 'row', gap: space.sm, alignItems: 'center', minHeight: 40 },
  col: { flex: 1, textAlign: 'left' },
  colIndex: { width: 44, textAlign: 'left' },
  colType: { width: 64, alignItems: 'center', justifyContent: 'center' },
  colRpe: { width: 48, textAlign: 'right' },
  colTrophy: { width: 24, alignItems: 'center', justifyContent: 'center' },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56 },
  recordMain: { flex: 1, gap: 2 },
  deltaPill: { height: 28, paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  pill: { width: 28, height: 24, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  photosContent: { gap: space.sm },
  photo: { width: 96, height: 96, borderRadius: radius.md },
  strava: { gap: space.xs },
  poweredRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  poweredImage: { height: 16, aspectRatio: 365 / 37 },
})
