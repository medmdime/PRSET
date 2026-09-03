import React, { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { IconFlame } from '@/components/ui/icons'
import { computeStreak, currentWeekProgress } from '@/domain/streak'
import { useSettings } from '@/store/settings'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { db } from '@/db/client'
import { workouts } from '@/db/schema'
import { and, eq, isNull } from 'drizzle-orm'
import { useTheme } from '@/theme/ThemeProvider'

export function StreakBadge() {
  const { t } = useTranslation()
  const { c } = useTheme()
  const weeklyGoal = useSettings((s) => s.weeklyGoal)
  const weekStart = useSettings((s) => s.weekStart)
  const { data: rows } = useLiveQuery(db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))))
  const times = ((rows as unknown as typeof workouts.$inferSelect[]) ?? []).map((w) => w.startedAt)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(id)
  }, [])
  const streak = React.useMemo(() => computeStreak(times as never, weeklyGoal as never, now, weekStart as never), [times, weeklyGoal, weekStart, now])
  const progress = React.useMemo(() => currentWeekProgress(times as never, weeklyGoal as never, now, weekStart as never), [times, weeklyGoal, weekStart, now])
  const ref = useRef<SheetHandle>(null)
  return (
    <>
      <Pressable onPress={() => ref.current?.present()} style={[styles.pill, { backgroundColor: c.s2 }]}>
        <View style={styles.row}>
          <IconFlame size={18} color={c.t1} />
          <Text variant="num">{String(streak)}</Text>
        </View>
      </Pressable>
      <Sheet ref={ref} snapPoints={['40%']}>
        <View style={styles.sheet}>
          <Text variant="headline">{t('home.streak.title', { count: streak })}</Text>
          <Text variant="bodySm" tone="t2">
            {t('home.streak.explain')}
          </Text>
          <View style={[styles.bar, { backgroundColor: c.line }]}>
            <View style={[styles.fill, { width: `${Math.min(100, (progress.done / weeklyGoal) * 100)}%`, backgroundColor: c.success }]} />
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
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sheet: { gap: 12, padding: 16 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8 },
})
