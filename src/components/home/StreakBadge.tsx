import React, { useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { computeStreak, currentWeekProgress } from '@/domain/streak'
import { useSettings } from '@/store/settings'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { db } from '@/db/client'
import { workouts } from '@/db/schema'
import { and, eq, isNull } from 'drizzle-orm'

export function StreakBadge() {
  const { t } = useTranslation()
  const weeklyGoal = useSettings((s) => s.weeklyGoal)
  const weekStart = useSettings((s) => s.weekStart)
  const { data: rows } = useLiveQuery(db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))))
  const times = ((rows as unknown as typeof workouts.$inferSelect[]) ?? []).map((w) => w.startedAt)
  const now = React.useSyncExternalStore(
    React.useCallback((cb: () => void) => {
      const id = setInterval(cb, 60000)
      return () => clearInterval(id)
    }, []),
    () => Date.now(),
    () => 0,
  )
  const streak = React.useMemo(() => computeStreak(times as never, weeklyGoal as never, now, weekStart as never), [times, weeklyGoal, weekStart, now])
  const progress = React.useMemo(() => currentWeekProgress(times as never, weeklyGoal as never, now, weekStart as never), [times, weeklyGoal, weekStart, now])
  const ref = useRef<SheetHandle>(null)
  return (
    <>
      <Pressable onPress={() => ref.current?.present()} style={styles.pill}>
        <Text variant="num">🔥 {streak}</Text>
      </Pressable>
      <Sheet ref={ref} snapPoints={['40%']}>
        <View style={styles.sheet}>
          <Text variant="headline">{t('home.streak.title', { count: streak })}</Text>
          <Text variant="bodySm" tone="t2">
            {t('home.streak.explain')}
          </Text>
          <View style={styles.bar}>
            <View style={[styles.fill, { width: `${Math.min(100, (progress.done / weeklyGoal) * 100)}%` }]} />
          </View>
          <Text variant="caption">
            {t('home.streakSheet', { done: progress.done, goal: weeklyGoal })}
          </Text>
        </View>
      </Sheet>
    </>
  )
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: '#222' },
  sheet: { gap: 12, padding: 16 },
  bar: { height: 8, backgroundColor: '#333', borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: '#31C431' },
})
