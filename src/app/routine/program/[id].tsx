import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Screen } from '@/components/ui/Screen'
import { Text } from '@/components/ui/Text'
import { getProgram } from '@/catalog/programs'
import { db } from '@/db/client'
import { createFolder, setRoutineExercises } from '@/db/repo/routines'
import { createRoutine } from '@/db/repo/routines'
import { resolveExercise } from '@/catalog/index'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { exercises, folders } from '@/db/schema'
import { isNull } from 'drizzle-orm'
import { formatTarget } from '@/domain/targets'
import { useSettings } from '@/store/settings'
import { showToast } from '@/store/toast'
import { haptics } from '@/lib/haptics'

export default function ProgramDetailScreen() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{ id: string }>()
  const id = params.id as string
  const program = getProgram(id)
  const weightUnit = useSettings((s) => s.weightUnit)
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)))
  const locale = i18n.language === 'en' ? 'en' : 'fr'

  if (!program) {
    return (
      <Screen title={t('common.error')}>
        <Text>{t('common.error')}</Text>
      </Screen>
    )
  }

  const onSave = () => {
    const baseName = program.name[locale]
    let folderName = baseName
    let suffix = 2
    try {
      const rows = db.select().from(folders).where(isNull(folders.deletedAt)).all() as { name: string }[]
      const existingNames = new Set(rows.map((r) => r.name))
      while (existingNames.has(folderName)) {
        folderName = `${baseName} (${suffix})`
        suffix += 1
      }
    } catch {}
    const folder = createFolder(db as unknown as import('@/db/types').AppDb, folderName)
    for (const routine of program.routines) {
      const title = (routine.title as unknown as string) ?? 'Routine'
      const r = createRoutine(db as unknown as import('@/db/types').AppDb, { title, folderId: folder.id })
      const inputs = routine.exercises.map((ex, idx) => ({
        exerciseId: ex.exerciseId,
        position: idx,
        restSeconds: ex.restSeconds ?? null,
        supersetGroup: ex.supersetGroup ?? null,
        sets: ex.sets.map((s, sIdx) => ({
          position: sIdx,
          setType: s.setType as import('@/domain/enums').SetType,
          targetRepsMin: s.targetRepsMin ?? null,
          targetRepsMax: s.targetRepsMax ?? null,
          targetWeightKg: s.targetWeightKg ?? null,
          targetRpe: s.targetRpe ?? null,
          targetDurationS: s.targetDurationS ?? null,
          targetDistanceM: s.targetDistanceM ?? null,
        })),
      }))
      setRoutineExercises(db as unknown as import('@/db/types').AppDb, r.id, inputs as never)
    }
    haptics.success()
    showToast({ message: t('programs.saved', { defaultValue: 'Programme ajouté' }) })
    router.replace('/(tabs)/routines' as never)
  }

  return (
    <Screen title={program.name[locale]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="bodySm" tone="t2">
          {program.description[locale]}
        </Text>
        <View style={styles.facts}>
          <Text variant="caption">{t(`programs.level.${program.level}`, { defaultValue: program.level })}</Text>
          <Text variant="caption">{t('programs.detail.days', { count: program.daysPerWeek, defaultValue: `${program.daysPerWeek} j / semaine` })}</Text>
          <Text variant="caption">{t('programs.detail.duration', { min: program.durationMin, defaultValue: `≈ ${program.durationMin} min` })}</Text>
          <Text variant="caption">{program.equipment.join(' · ')}</Text>
        </View>
        {program.routines.map((routine, idx) => (
          <Card key={idx} style={styles.routineCard}>
            <Text variant="headline">{(routine.title as unknown as string) ?? `Jour ${idx + 1}`}</Text>
            {routine.exercises.map((ex, exIdx) => {
              const view = resolveExercise(ex.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale as 'fr' | 'en')
              return (
                <View key={exIdx} style={styles.exerciseRow}>
                  <Text variant="bodySm">{view?.name ?? ex.exerciseId}</Text>
                  {ex.sets.map((s, sIdx) => (
                    <Text key={sIdx} variant="caption" tone="t3">
                      {sIdx + 1} · {formatTarget(s as never, (view?.measureType as never) ?? 'weight_reps', weightUnit as never)}
                    </Text>
                  ))}
                </View>
              )
            })}
          </Card>
        ))}
        <Button title={t('programs.detail.save', { defaultValue: 'Enregistrer dans mes routines' })} variant="primary" size="lg" onPress={onSave} />
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { gap: 12, padding: 16, paddingBottom: 40 },
  facts: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  routineCard: { gap: 8, padding: 12 },
  exerciseRow: { gap: 4, paddingVertical: 4 },
})
