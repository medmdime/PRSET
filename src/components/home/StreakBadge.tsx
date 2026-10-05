import { useRouter } from 'expo-router'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import type { HeaderAction } from '@/components/navigation/header-actions'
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

/** The current streak (weeks) and this week's progress, live on the completed workouts. */
function useStreak() {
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
  const streak = useMemo(() => computeStreak(times, weeklyGoal, now, weekStart), [times, weeklyGoal, weekStart, now])
  const progress = useMemo(() => currentWeekProgress(times, weeklyGoal, now, weekStart), [times, weeklyGoal, weekStart, now])
  return { streak, progress, weeklyGoal }
}

type StreakState = ReturnType<typeof useStreak>

/** The sheet the streak opens: what it counts, this week's dots, the link to the goal. */
function StreakSheet({ sheetRef, streak, progress, weeklyGoal }: StreakState & { sheetRef: React.RefObject<SheetHandle | null> }) {
  const { t } = useTranslation()
  const { c } = useTheme()
  const router = useRouter()
  const filled = Math.min(progress.done, weeklyGoal)
  return (
    <Sheet ref={sheetRef} snapPoints={['44%']}>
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
            sheetRef.current?.dismiss()
            router.push('/settings/workout')
          }}
        />
      </View>
    </Sheet>
  )
}

/**
 * Streak chip + sheet (J-006): `compact` renders the 36-pt header pill for
 * the Android header (same veil + hairline as `Chip`, same sheet); the
 * default is the in-content `Chip sm`. The iOS header does not use it: see
 * `useStreakHeader`.
 */
export function StreakBadge({ compact }: { compact?: boolean }) {
  const { t } = useTranslation()
  const { c } = useTheme()
  const state = useStreak()
  const { streak } = state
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
      <StreakSheet sheetRef={ref} {...state} />
    </>
  )
}

interface StreakHeader {
  /** The header action: pass it to `headerActions({ right: [action] })`. */
  action: HeaderAction
  /** The sheet the action opens; render it next to the stack. `null` where the action carries its own. */
  sheet: React.ReactNode
}

/**
 * iOS: the streak is one bar button item of the system (flame + count as its
 * title, so the header's glass capsule is the only chrome). An item is plain
 * data and cannot hold the sheet, so the layout renders it.
 */
function useStreakHeaderNative(): StreakHeader {
  const { t } = useTranslation()
  const state = useStreak()
  const ref = useRef<SheetHandle>(null)
  return {
    action: {
      kind: 'text',
      label: t('home.streakChip', { count: state.streak }),
      accessibilityLabel: t('home.streakA11y', { count: state.streak }),
      onPress: () => ref.current?.present(),
    },
    sheet: <StreakSheet sheetRef={ref} {...state} />,
  }
}

const KIT_HEADER: StreakHeader = { action: { kind: 'custom', element: <StreakBadge compact /> }, sheet: null }

/** Android: the kit pill, which owns its sheet. */
function useStreakHeaderKit(): StreakHeader {
  return KIT_HEADER
}

/** The streak of the Historique header, drawn by the platform (see `headerActions`). */
export const useStreakHeader: () => StreakHeader = Platform.OS === 'ios' ? useStreakHeaderNative : useStreakHeaderKit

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
