import { useRouter } from 'expo-router'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Text } from '@/components/ui/Text'
import { computeStreak, currentWeekProgress } from '@/domain/streak'
import { useSettings } from '@/store/settings'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { db } from '@/db/client'
import { workouts } from '@/db/schema'
import { and, eq, isNull } from 'drizzle-orm'
import { useTheme } from '@/theme/ThemeProvider'
import { PRESS_SCALE, spring } from '@/theme/motion'
import { radius, space } from '@/theme/tokens'

/**
 * Streak chip + sheet (J-006): `compact` renders the 36-pt header pill for
 * the native `headerRight` (same veil + hairline as `Chip`, same sheet);
 * the default is the in-content `Chip sm`.
 */
export function StreakBadge({ compact }: { compact?: boolean }) {
  const { t } = useTranslation()
  const { c } = useTheme()
  const router = useRouter()
  const weeklyGoal = useSettings((s) => s.weeklyGoal)
  const weekStart = useSettings((s) => s.weekStart)
  const { data: rows } = useLiveQuery(db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))))
  // Built in a memo on `rows` so the dependent memos and the 60 s interval stop recomputing every render (G-060).
  const times = useMemo(() => ((rows as unknown as typeof workouts.$inferSelect[]) ?? []).map((w) => w.startedAt), [rows])
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(id)
  }, [])
  const streak = useMemo(() => computeStreak(times as never, weeklyGoal as never, now, weekStart as never), [times, weeklyGoal, weekStart, now])
  const progress = useMemo(() => currentWeekProgress(times as never, weeklyGoal as never, now, weekStart as never), [times, weeklyGoal, weekStart, now])
  const filled = Math.min(progress.done, weeklyGoal)
  const ref = useRef<SheetHandle>(null)
  const scale = useSharedValue(1)
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }))

  return (
    <>
      {compact ? (
        <Animated.View style={animated}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.streakA11y', { count: streak })}
            hitSlop={8}
            onPressIn={() => scale.set(withSpring(PRESS_SCALE, spring('ui')))}
            onPressOut={() => scale.set(withSpring(1, spring('ui')))}
            onPress={() => ref.current?.present()}
            style={[styles.headerPill, { backgroundColor: c.s2, borderColor: c.line }]}
          >
            <Text variant="caption" tone="t1" tabular>
              {t('home.streakChip', { count: streak })}
            </Text>
          </Pressable>
        </Animated.View>
      ) : (
        <Chip size="sm" label={t('home.streakChip', { count: streak })} onPress={() => ref.current?.present()} />
      )}
      <Sheet ref={ref} snapPoints={['44%']}>
        <View style={styles.sheet}>
          <Text variant="headline">{t('home.streak.title', { count: streak })}</Text>
          <Text variant="bodySm" tone="t2">
            {t('home.streak.explain')}
          </Text>
          <Text variant="micro" tone="t3">
            {t('home.streak.sectionLabel')}
          </Text>
          <View style={styles.progressRow}>
            <View style={styles.dots}>
              {Array.from({ length: weeklyGoal }, (_, i) => (
                <View key={i} style={[styles.dot, { backgroundColor: i < filled ? c.t1 : c.s2 }]} />
              ))}
            </View>
            <Text variant="num">{t('home.streakSheet', { done: progress.done, goal: weeklyGoal })}</Text>
          </View>
          <Text variant="caption">
            {progress.remaining === 0 ? t('home.streak.weekDone') : t('home.streak.remaining', { count: progress.remaining })}
          </Text>
          <Button
            title={t('home.streak.editGoal')}
            variant="ghost"
            size="sm"
            onPress={() => {
              ref.current?.dismiss()
              router.push('/settings/workout')
            }}
          />
        </View>
      </Sheet>
    </>
  )
}

const styles = StyleSheet.create({
  headerPill: {
    height: 36,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
  },
  sheet: { gap: space.md, padding: space.xs },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dots: { flexDirection: 'row', gap: space.sm, paddingVertical: space.xs },
  dot: { width: 12, height: 12, borderRadius: radius.pill },
})
