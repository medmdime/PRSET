import React, { useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Field } from '@/components/ui/Field'
import { IconButton } from '@/components/ui/IconButton'
import { Screen } from '@/components/ui/Screen'
import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { ExerciseRow } from '@/components/exercises/ExerciseRow'
import { ExerciseFilters } from '@/components/exercises/ExerciseFilters'
import { buildIndex, searchIndex } from '@/catalog/index'
import type { ExerciseView } from '@/catalog/types'
import { db } from '@/db/client'
import { exercises } from '@/db/schema'
import { isNull } from 'drizzle-orm'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { usageStats } from '@/db/repo/exercises'
import type { Equipment, Muscle } from '@/domain/enums'

type Sort = 'az' | 'frequent' | 'recent'

export default function ExercisesScreen() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const locale = i18n.language === 'en' ? 'en' : 'fr'
  const [query, setQuery] = useState('')
  const [muscles, setMuscles] = useState<Set<Muscle>>(new Set())
  const [equipment, setEquipment] = useState<Set<Equipment>>(new Set())
  const [sort, setSort] = useState<Sort>('az')
  const sheetRef = React.useRef<SheetHandle>(null)
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)))
  const stats = useMemo(() => {
    try {
      return usageStats(db as unknown as import('@/db/types').AppDb)
    } catch {
      return { frequency: {} as Record<string, number>, recency: {} as Record<string, number> }
    }
  }, [custom])
  const index = useMemo(() => buildIndex((custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale as never), [custom, locale])
  const filtered = useMemo(() => {
    let list: ExerciseView[]
    if (query.trim()) {
      list = searchIndex(index, query, { frequency: stats.frequency, recency: stats.recency, limit: 200 })
    } else {
      list = [...index]
      if (sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name, locale))
      else if (sort === 'frequent') list.sort((a, b) => (stats.frequency[b.id] ?? 0) - (stats.frequency[a.id] ?? 0) || a.name.localeCompare(b.name, locale))
      else if (sort === 'recent') list.sort((a, b) => (stats.recency[b.id] ?? 0) - (stats.recency[a.id] ?? 0) || a.name.localeCompare(b.name, locale))
    }
    if (muscles.size > 0) {
      list = list.filter((v) => muscles.has(v.primaryMuscle as Muscle) || v.secondaryMuscles.some((m) => muscles.has(m as Muscle)))
    }
    if (equipment.size > 0) {
      list = list.filter((v) => equipment.has(v.equipment as Equipment))
    }
    if (query.trim() && sort === 'az') return list
    if (query.trim()) return list
    return list
  }, [index, query, muscles, equipment, sort, stats, locale])

  return (
    <Screen title={t('exercises.title')}>
      <View style={styles.header}>
        <Field value={query} onChangeText={setQuery} placeholder={t('common.search')} style={styles.search} />
        <IconButton icon="plus" label={t('exercises.create')} onPress={() => router.push('/exercise/edit' as never)} size={44} />
      </View>
      <ExerciseFilters muscles={muscles} equipment={equipment} onChangeMuscles={setMuscles} onChangeEquipment={setEquipment} />
      <Pressable onPress={() => sheetRef.current?.present()} style={styles.sortBtn}>
        <Text variant="caption" tone="t3">
          {t(`exercises.sort.${sort}`)}
        </Text>
      </Pressable>
      {filtered.length === 0 ? (
        <EmptyState
          title={t('exercises.empty', { defaultValue: 'Aucun exercice ne correspond.' })}
          body={query ? t('exercises.emptyCreate', { query, defaultValue: `Créer « ${query} »` }) : undefined}
          cta={
            query
              ? {
                  title: t('exercises.emptyCreate', { query, defaultValue: `Créer « ${query} »` }),
                  onPress: () => router.push({ pathname: '/exercise/edit', params: { name: query } } as never),
                }
              : undefined
          }
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          getItemLayout={(_, index) => ({ length: 56, offset: 56 * index, index })}
          initialNumToRender={20}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <ExerciseRow view={item} onPress={() => router.push(`/exercise/${item.id}` as never)} />}
          contentContainerStyle={styles.list}
        />
      )}
      <Sheet ref={sheetRef} snapPoints={['30%']}>
        <View style={styles.sheet}>
          {(['az', 'frequent', 'recent'] as Sort[]).map((s) => (
            <Pressable key={s} onPress={() => { setSort(s); sheetRef.current?.dismiss() }} style={styles.sortRow}>
              <Text variant="bodySm" tone={sort === s ? 't1' : 't3'}>
                {t(`exercises.sort.${s}`)}
              </Text>
              {sort === s ? <Text>✓</Text> : null}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', gap: 8, padding: 16, alignItems: 'center' },
  search: { flex: 1 },
  sortBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  list: { gap: 4, padding: 16 },
  sheet: { gap: 12, padding: 16 },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
})
