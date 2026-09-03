import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { Stepper } from '@/components/ui/Stepper'
import { Text } from '@/components/ui/Text'
import { IconFlame } from '@/components/ui/icons'
import { computeStreak, currentWeekProgress, dayKey, weekStartOf } from '@/domain/streak'
import { useSettings } from '@/store/settings'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { db } from '@/db/client'
import { workouts } from '@/db/schema'
import { and, eq, isNull } from 'drizzle-orm'
import { useTheme } from '@/theme/ThemeProvider'
import { radius, space } from '@/theme/tokens'

const DAY_MS = 86_400_000

export function StreakBadge() {
  const { t } = useTranslation()
  const { c } = useTheme()
  const weeklyGoal = useSettings((s) => s.weeklyGoal)
  const weekStart = useSettings((s) => s.weekStart)
  const set = useSettings((s) => s.set)
  const { data: rows } = useLiveQuery(db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))))
  const times = ((rows as unknown as typeof workouts.$inferSelect[]) ?? []).map((w) => w.startedAt)
  const [now, setNow] = useState(() => Date.now())
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(id)
  }, [])
  const streak = useMemo(() => computeStreak(times as never, weeklyGoal as never, now, weekStart as never), [times, weeklyGoal, weekStart, now])
  const progress = useMemo(() => currentWeekProgress(times as never, weeklyGoal as never, now, weekStart as never), [times, weeklyGoal, weekStart, now])
  const doneKeys = useMemo(() => new Set(times.map((ts) => dayKey(ts))), [times])
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => weekStartOf(now, weekStart).getTime() + i * DAY_MS), [now, weekStart])
  const ref = useRef<SheetHandle>(null)

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={t('home.streakA11y', { count: streak })} onPress={() => ref.current?.present()} style={[styles.pill, { backgroundColor: c.s2 }]}>
        <View style={styles.row}>
          <IconFlame size={18} color={streak === 0 ? c.t3 : c.t1} />
          <Text variant="num" tone={streak === 0 ? 't3' : 't1'}>
            {String(streak)}
          </Text>
        </View>
      </Pressable>
      <Sheet ref={ref} snapPoints={['44%']} onDismiss={() => setEditing(false)}>
        <View style={styles.sheet}>
          <Text variant="headline">{t('home.streak.title', { count: streak })}</Text>
          <Text variant="bodySm" tone="t2">
            {t('home.streak.explain')}
          </Text>
          <View style={styles.dots}>
            {weekDays.map((d) => {
              const done = doneKeys.has(dayKey(d))
              return <View key={d} style={[styles.dot, { backgroundColor: done ? c.t1 : c.s1, borderColor: c.line, borderWidth: StyleSheet.hairlineWidth }]} />
            })}
          </View>
          <View style={[styles.bar, { backgroundColor: c.line }]}>
            <View style={[styles.fill, { width: `${Math.min(100, (progress.done / weeklyGoal) * 100)}%`, backgroundColor: c.success }]} />
          </View>
          <Text variant="caption">
            {progress.remaining === 0 ? t('home.streak.weekDone') : t('home.streak.remaining', { count: progress.remaining })}
          </Text>
          {editing ? (
            <Stepper value={weeklyGoal} onChange={(n) => set({ weeklyGoal: n })} step={1} min={1} max={7} format={(n) => `${n}`} />
          ) : (
            <Button title={t('home.streak.editGoal')} variant="ghost" size="sm" onPress={() => setEditing(true)} />
          )}
        </View>
      </Sheet>
    </>
  )
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  sheet: { gap: space.md, padding: space.xs },
  dots: { flexDirection: 'row', gap: space.sm, paddingVertical: space.xs },
  dot: { width: 14, height: 14, borderRadius: radius.pill },
  bar: { height: 8, borderRadius: radius.xs, overflow: 'hidden' },
  fill: { height: 8 },
})