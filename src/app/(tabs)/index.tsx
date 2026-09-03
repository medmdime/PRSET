import React from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { Text } from '@/components/ui/Text'
import { StreakBadge } from '@/components/home/StreakBadge'
import { WorkoutCard } from '@/components/home/WorkoutCard'
import { db } from '@/db/client'
import { workouts } from '@/db/schema'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { useBottomInset } from '@/components/navigation/BannerSlot'

export default function HomeScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const bottomInset = useBottomInset()
  const { data: rows } = useLiveQuery(db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))).orderBy(desc(workouts.startedAt)).limit(20))
  const list = (rows as unknown as typeof workouts.$inferSelect[]) ?? []

  if (list.length === 0) {
    return (
      <Screen title="PRSET">
        <View style={styles.header}>
          <Text variant="hLg">PRSET</Text>
          <StreakBadge />
        </View>
        <EmptyState title={t('home.emptyTitle')} body={t('home.emptyBody')} cta={{ title: t('home.emptyCta'), onPress: () => router.push('/(tabs)/workout' as never) }} />
        <Button title={t('home.logPast')} variant="ghost" onPress={() => router.push('/(tabs)/workout' as never)} />
      </Screen>
    )
  }

  return (
    <Screen title="PRSET">
      <View style={styles.header}>
        <Text variant="hLg">PRSET</Text>
        <StreakBadge />
      </View>
      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 16 }]}
        renderItem={({ item }) => <WorkoutCard workout={item} />}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  list: { gap: 12, padding: 16 },
})
