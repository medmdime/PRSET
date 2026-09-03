import React, { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconButton } from '@/components/ui/IconButton'
import { Screen } from '@/components/ui/Screen'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Text } from '@/components/ui/Text'
import { Silhouette } from '@/components/silhouette/Silhouette'
import { LineChart } from '@/components/charts/LineChart'
import { BarChart } from '@/components/charts/BarChart'
import { PeriodControl } from '@/components/charts/PeriodControl'
import { getCatalogExercise, resolveExercise } from '@/catalog/index'
import { db } from '@/db/client'
import { exercises } from '@/db/schema'
import { isNull } from 'drizzle-orm'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { exerciseHistory } from '@/db/repo/workouts'
import { getBests, repsByWeightTable } from '@/db/repo/records'
import { epley1RM, formatSetShort, formatWeight } from '@/domain/calc'
import { useActiveWorkout } from '@/store/active-workout'
import { showToast } from '@/store/toast'
import { useSettings } from '@/store/settings'
import type { Period } from '@/components/charts/period'
import { periodStart } from '@/components/charts/period'
import { useTheme } from '@/theme/ThemeProvider'

export default function ExercisePage() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id as string
  const weightUnit = useSettings((s) => s.weightUnit)
  const { c } = useTheme()
  const locale = i18n.language === 'en' ? 'en' : 'fr'
  const [tab, setTab] = useState<'about' | 'history' | 'charts' | 'records'>('about')
  const [period, setPeriod] = useState<Period>('3M')
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)))
  const customRow = (custom as unknown as typeof exercises.$inferSelect[])?.find((r) => r.id === id)
  const view = resolveExercise(id, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale as never)
  const raw = getCatalogExercise(id)
  const active = useActiveWorkout((s) => s.workout)
  const addExercise = useActiveWorkout((s) => s.addExercises)

  if (!view) {
    return (
      <Screen title={t('common.error')}>
        <Text>{t('exercises.page.notFound')}</Text>
        <Button title={t('common.back')} variant="ghost" onPress={() => router.back()} />
      </Screen>
    )
  }

  const onAdd = async () => {
    if (!active) return
    await addExercise([id])
    showToast({ message: t('exercises.page.addedToWorkout') })
    router.push('/logger' as never)
  }

  return (
    <Screen title={view.name}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={[styles.media, { backgroundColor: c.s2 }]} />
          <Text variant="h">{view.name}</Text>
          <Text variant="caption" tone="t3">
            {t(`muscles.${view.primaryMuscle}`)} · {t(`equipment.${view.equipment}`)}
          </Text>
          {active ? <Button title={t('exercises.page.addToWorkout')} variant="secondary" size="sm" onPress={onAdd} /> : null}
          {customRow ? <IconButton icon="more-horizontal" label={t('common.edit')} size={36} onPress={() => router.push(`/exercise/edit?id=${id}` as never)} /> : null}
        </View>
        <SegmentedControl
          options={[
            { key: 'about', label: t('exercises.tabs.about') },
            { key: 'history', label: t('exercises.tabs.history') },
            { key: 'charts', label: t('exercises.tabs.charts') },
            { key: 'records', label: t('exercises.tabs.records') },
          ]}
          value={tab}
          onChange={(k) => setTab(k as never)}
        />
        {tab === 'about' && (
          <View style={styles.tab}>
            <Card>
              <Silhouette primary={[view.primaryMuscle as never]} secondary={view.secondaryMuscles as never} width={200} />
            </Card>
            {raw?.steps ? (
              <Card>
                <Text variant="headline">{t('exercises.page.stepsTitle')}</Text>
                {((raw.steps as unknown as { fr: string[] }).fr as string[]).map((s, i) => (
                  <View key={i} style={styles.stepRow}>
                    <Text variant="num">{String(i + 1)}</Text>
                    <Text variant="bodySm" style={styles.stepText}>
                      {s}
                    </Text>
                  </View>
                ))}
              </Card>
            ) : null}
            {raw?.mistakes ? (
              <Card>
                <Text variant="headline">{t('exercises.page.mistakesTitle')}</Text>
                {((raw.mistakes as unknown as { fr: string[] }).fr as string[]).map((m, i) => (
                  <Text key={i} variant="bodySm">
                    • {m}
                  </Text>
                ))}
              </Card>
            ) : null}
            {raw?.alt ? (
              <Pressable onPress={() => router.push(`/exercise/${raw.alt}` as never)}>
                <Card>
                  <Text variant="caption" tone="t3">
                    {t('exercises.page.alternativeTitle')}
                  </Text>
                  <Text variant="bodySm">{raw.alt}</Text>
                </Card>
              </Pressable>
            ) : null}
          </View>
        )}
        {tab === 'history' && (
          <View style={styles.tab}>
            {(() => {
              const hist = (() => {
                try {
                  return exerciseHistory(db as unknown as import('@/db/types').AppDb, id, { limit: 20 })
                } catch {
                  return []
                }
              })()
              if (hist.length === 0) return <Text tone="t3">{t('exercises.page.emptyHistory.title')}</Text>
              return hist.map((h, idx) => (
                <Pressable key={idx} onPress={() => router.push(`/workout/${h.workout.id}` as never)}>
                  <Card>
                    <Text variant="caption">{new Date(h.workout.startedAt).toLocaleDateString(locale)}</Text>
                    <Text variant="headline">{h.workout.title}</Text>
                    {h.sets.map((s, sIdx) => (
                      <View key={sIdx} style={styles.setRow}>
                        <Text variant="caption">{sIdx + 1}</Text>
                        <Text variant="caption">{s.setType}</Text>
                        <Text variant="caption">{formatSetShort(s as never, view.measureType as never, weightUnit as never)}</Text>
                        {s.prFlags && (s.prFlags as unknown as string[]).length > 0 ? <Text>🏆</Text> : null}
                      </View>
                    ))}
                  </Card>
                </Pressable>
              ))
            })()}
          </View>
        )}
        {tab === 'charts' && (
          <View style={styles.tab}>
            <PeriodControl value={period} onChange={setPeriod} />
            {(() => {
              const hist = (() => {
                try {
                  return exerciseHistory(db as unknown as import('@/db/types').AppDb, id)
                } catch {
                  return []
                }
              })()
              const start = periodStart(period)
              const filtered = start ? hist.filter((h) => h.workout.startedAt >= start) : hist
              const maxWeightData = filtered.map((h) => {
                const max = Math.max(0, ...h.sets.filter((s) => s.completed).map((s) => s.weightKg ?? 0))
                return { t: h.workout.startedAt, v: max, workoutId: h.workout.id }
              })
              const e1rmData = filtered.map((h) => {
                let best: number | null = null
                for (const s of h.sets) {
                  if (!s.completed || s.setType === 'W' || !s.weightKg || !s.reps || s.reps > 12) continue
                  const e = epley1RM(s.weightKg, s.reps)
                  if (e != null && (best == null || e > best)) best = e
                }
                return { t: h.workout.startedAt, v: best ?? 0, workoutId: h.workout.id }
              })
              const volData = filtered.map((h) => {
                let vol = 0
                for (const s of h.sets) if (s.completed && s.setType !== 'W') vol += (s.weightKg ?? 0) * (s.reps ?? 0)
                return { key: String(h.workout.id), label: new Date(h.workout.startedAt).toLocaleDateString(), v: vol }
              })
              return (
                <View style={styles.charts}>
                  <Card>
                    <Text variant="headline">{t('exercises.charts.maxWeight')}</Text>
                    <LineChart data={maxWeightData as never} />
                  </Card>
                  <Card>
                    <Text variant="headline">{t('exercises.charts.e1rm')}</Text>
                    <LineChart data={e1rmData as never} />
                  </Card>
                  <Card>
                    <Text variant="headline">{t('exercises.charts.volume')}</Text>
                    <BarChart data={volData as never} />
                  </Card>
                </View>
              )
            })()}
          </View>
        )}
        {tab === 'records' && (
          <View style={styles.tab}>
            {(() => {
              try {
                const bests = getBests(db as unknown as import('@/db/types').AppDb, id)
                const table = repsByWeightTable(db as unknown as import('@/db/types').AppDb, id)
                return (
                  <View style={styles.records}>
                    <View style={styles.grid}>
                      <Card>
                        <Text variant="micro">{t('exercises.records.maxWeight')}</Text>
                        <Text variant="numLg">{bests.maxWeightKg ? formatWeight(bests.maxWeightKg, weightUnit as never) : '—'}</Text>
                      </Card>
                      <Card>
                        <Text variant="micro">{t('exercises.records.e1rm')}</Text>
                        <Text variant="numLg">{bests.e1rmKg ? formatWeight(bests.e1rmKg, weightUnit as never) : '—'}</Text>
                      </Card>
                      <Card>
                        <Text variant="micro">{t('exercises.records.sessionVolume')}</Text>
                        <Text variant="numLg">{bests.sessionVolumeKg ? formatWeight(bests.sessionVolumeKg, weightUnit as never) : '—'}</Text>
                      </Card>
                      <Card>
                        <Text variant="micro">{t('exercises.records.maxReps')}</Text>
                        <Text variant="numLg">{table[0] ? String(table[0].weightKg) : '—'}</Text>
                      </Card>
                    </View>
                    <Card>
                      <Text variant="headline">{t('exercises.records.tableTitle')}</Text>
                      {Array.from({ length: 13 }).map((_, i) => {
                        const reps = i === 12 ? 13 : i + 1
                        const row = table.find((r) => r.reps === reps)
                        return (
                          <Pressable key={reps} onPress={() => row && router.push(`/workout/${row.workoutId}` as never)} style={styles.tableRow}>
                            <Text variant="caption">{reps === 13 ? '13+' : String(reps)}</Text>
                            <Text variant="caption">{row ? formatWeight(row.weightKg, weightUnit as never) : '—'}</Text>
                            <Text variant="caption" tone="t3">
                              {row ? new Date(row.date).toLocaleDateString() : '—'}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </Card>
                  </View>
                )
              } catch {
                return <Text>{t('common.error')}</Text>
              }
            })()}
          </View>
        )}
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { gap: 12, padding: 16 },
  header: { gap: 8, padding: 16 },
  media: { height: 180, borderRadius: 12 },
  tab: { gap: 12, padding: 16 },
  stepRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  stepText: { flex: 1 },
  setRow: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  charts: { gap: 12 },
  records: { gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
})
