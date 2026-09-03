import React, { useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Screen } from '@/components/ui/Screen'
import { Text } from '@/components/ui/Text'
import { filterPrograms, programs } from '@/catalog/programs'
import type { ProgramGoal, ProgramLevel } from '@/catalog/programs'
import { useSettings } from '@/store/settings'

export default function ProgramsScreen() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const experience = useSettings((s) => s.experience)
  const goals = useSettings((s) => s.goals)
  const [level, setLevel] = useState<ProgramLevel | null>(() => (experience as ProgramLevel) ?? null)
  const [goalFilter, setGoalFilter] = useState<ProgramGoal | null>(() => (goals[0] as ProgramGoal) ?? null)
  const [equipmentFilter, setEquipmentFilter] = useState<string | null>(null)
  const locale = i18n.language === 'en' ? 'en' : 'fr'

  const filtered = useMemo(() => filterPrograms(programs, { level, goals: goalFilter ? [goalFilter] : undefined, equipment: equipmentFilter ? [equipmentFilter] : undefined }), [level, goalFilter, equipmentFilter])

  return (
    <Screen title={t('programs.title', { defaultValue: 'Programmes' })}>
      <View style={styles.filters}>
        <View style={styles.row}>
          <Chip label={t('programs.filters.clear', { defaultValue: 'Tout effacer' })} onPress={() => { setLevel(null); setGoalFilter(null); setEquipmentFilter(null) }} />
        </View>
        <View style={styles.row}>
          {(['beginner', 'intermediate', 'advanced'] as ProgramLevel[]).map((l) => (
            <Chip key={l} label={t(`programs.level.${l}`, { defaultValue: l })} selected={level === l} onPress={() => setLevel(level === l ? null : l)} />
          ))}
        </View>
        <View style={styles.row}>
          {(['muscle', 'strength', 'fat_loss', 'fitness'] as ProgramGoal[]).map((g) => (
            <Chip key={g} label={t(`programs.goal.${g}`, { defaultValue: g })} selected={goalFilter === g} onPress={() => setGoalFilter(goalFilter === g ? null : g)} />
          ))}
        </View>
      </View>
      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text tone="t3">{t('programs.empty', { defaultValue: 'Aucun programme pour ces filtres' })}</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(p) => p.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.column}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push(`/routine/program/${item.id}` as never)} style={styles.cardWrap}>
              <Card style={styles.card}>
                <Text variant="headline">{item.name[locale]}</Text>
                <Text variant="caption" tone="t3">
                  {t(`programs.level.${item.level}`, { defaultValue: item.level })} · {item.daysPerWeek} j
                </Text>
                <Text variant="caption" tone="t3" numberOfLines={1}>
                  {item.equipment.slice(0, 3).join(' · ')}
                </Text>
              </Card>
            </Pressable>
          )}
        />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  filters: { gap: 8, padding: 16 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  empty: { alignItems: 'center', padding: 24 },
  grid: { gap: 12, padding: 16 },
  column: { gap: 12 },
  cardWrap: { flex: 1 },
  card: { gap: 4, padding: 12 },
})
