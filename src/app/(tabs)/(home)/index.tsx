import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider'
import { SupportCard } from '@/components/home/SupportCard'
import { WorkoutCard } from '@/components/home/WorkoutCard'
import { db } from '@/db/client'
import { workouts, type Workout } from '@/db/schema'
import { useBottomInset } from '@/components/navigation/BannerSlot'
import { deleteWorkout, listWorkouts, restoreWorkout, workoutCardPreviews, type WorkoutCardPreview } from '@/db/repo/workouts'
import { useWorkoutActions } from '@/hooks/use-workout-actions'
import { confirm } from '@/store/dialog'
import { showToast } from '@/store/toast'
import { spring } from '@/theme/motion'
import { screenMargin, space } from '@/theme/tokens';

const PAGE = 20
const CARD_H = 96

// Deleted cards leave with a spring('ui') layout animation (spec 02-home):
// siblings reflow with LinearTransition, the removed row fades with FadeOut.
const uiSpring = spring('ui')
const rowLayoutAnimation = LinearTransition.springify()
  .dampingRatio(uiSpring.dampingRatio ?? 1)
  .duration(uiSpring.duration ?? 320)
const rowExitingAnimation = FadeOut.springify()
  .dampingRatio(uiSpring.dampingRatio ?? 1)
  .duration(uiSpring.duration ?? 320)

/**
 * The card ⋯ menu lives in WorkoutCard (native MenuView, H-012): exactly
 * Partager / Modifier / Supprimer (spec 02-home). The screen only provides
 * the three actions.
 */

export default function HomeScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { present } = useWorkoutPresentation()
  const bottomInset = useBottomInset()
  const { editWorkout } = useWorkoutActions()
  const { data: rows } = useLiveQuery(
    db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))).orderBy(desc(workouts.startedAt)).limit(PAGE),
  )
  const [extra, setExtra] = useState<Workout[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const listRef = useRef<FlatList<Workout> | null>(null)
  const isReady = rows !== undefined

  const list = useMemo(() => [...((rows as unknown as Workout[]) ?? []), ...extra], [rows, extra])
  // Preview cache: `loadMore` appends rows while the live-query snapshot is
  // stable, so only the ids never seen before hit SQLite; the rest is served
  // from the ref. A new snapshot may carry edits, so it invalidates the cache.
  const previewCache = useRef<Record<string, WorkoutCardPreview>>({})
  const lastRows = useRef<unknown>(null)
  const [previews, setPreviews] = useState<Record<string, WorkoutCardPreview>>({})
  useEffect(() => {
    // Deferred one frame like `loadMore`/`onRefresh` below: keeps the sync
    // SQLite read off the render path.
    const frame = requestAnimationFrame(() => {
      const ids = list.map((w) => w.id)
      if (lastRows.current !== rows) {
        lastRows.current = rows
        previewCache.current = {}
      }
      const missing = ids.filter((id) => previewCache.current[id] === undefined)
      if (missing.length > 0) {
        try {
          Object.assign(previewCache.current, workoutCardPreviews(db, missing))
        } catch {
          // Keep serving the cached entries.
        }
      }
      const out: Record<string, WorkoutCardPreview> = {}
      for (const id of ids) {
        const p = previewCache.current[id]
        if (p) out[id] = p
      }
      for (const id of Object.keys(previewCache.current)) {
        if (!ids.includes(id)) delete previewCache.current[id]
      }
      setPreviews(out)
    })
    return () => cancelAnimationFrame(frame)
  }, [list, rows])

  const loadMore = () => {
    if (!hasMore || loadingMore || list.length === 0) return
    // Flip to loading first so the footer Skeletons paint for at least a
    // frame; the SQLite read itself is synchronous.
    setLoadingMore(true)
    requestAnimationFrame(() => {
      const before = list[list.length - 1]!.startedAt
      const page = listWorkouts(db, { limit: PAGE, before }).filter((w) => w.status === 'completed')
      setExtra((prev) => [...prev, ...page.filter((w) => !prev.some((p) => p.id === w.id))])
      if (page.length < PAGE) setHasMore(false)
      setLoadingMore(false)
    })
  }

  const onRefresh = () => {
    setRefreshing(true)
    setExtra([])
    setHasMore(true)
    setLoadingMore(false)
    requestAnimationFrame(() => setRefreshing(false))
  }

  const onShare = useCallback((workout: Workout) => {
    router.push({ pathname: '/logger/share', params: { workoutId: workout.id } })
  }, [router])

  const onEdit = useCallback((workout: Workout) => {
    void editWorkout(workout.id)
  }, [editWorkout])

  const onDelete = useCallback((workout: Workout) => {
    const body = workout.stravaState === 'sent' ? `${t('workoutDetail.deleteBody')}\n${t('strava.deleteWarning')}` : t('workoutDetail.deleteBody')
    void confirm({ title: t('workoutDetail.deleteTitle'), body, confirmLabel: t('workout.delete.confirm'), cancelLabel: t('common.cancel'), destructive: true }).then((ok) => {
      if (ok) {
        deleteWorkout(db, workout.id)
        showToast({ message: t('home.deletedToast'), durationMs: 5000, action: { label: t('common.undo'), onPress: () => restoreWorkout(db, workout.id) } })
      }
    })
  }, [t])

  const renderItem = useCallback(
    ({ item, index }: { item: Workout; index: number }) => (
      <Animated.View
        layout={rowLayoutAnimation}
        exiting={rowExitingAnimation}
        collapsable={false}
        style={styles.item}
      >
        <WorkoutCard workout={item} preview={previews[item.id]} chrome={index < 3} onShare={() => onShare(item)} onEdit={() => onEdit(item)} onDelete={() => onDelete(item)} />
        {index === 2 ? <SupportCard /> : null}
      </Animated.View>
    ),
    [onShare, onEdit, onDelete, previews],
  )

  const getItemLayout = useCallback((_: unknown, index: number) => ({ length: CARD_H, offset: (CARD_H + space.md) * index, index }), [])

  const empty = (
    <View style={styles.empty}>
      <EmptyState
        title={t('home.emptyTitle')}
        body={t('home.emptyBody')}
        cta={{ title: t('home.emptyCta'), onPress: () => router.push('/(tabs)/(workout)/workout'), size: 'lg' }}
      />
      <Button title={t('home.logPast')} variant="ghost" onPress={() => present({ past: true })} />
    </View>
  )

  const skeletons = (
    <View style={styles.skeletons}>
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} height={CARD_H} radius={12} />
      ))}
    </View>
  )

  // K-010: the FlatList is the screen's first child at the top edge with
  // `contentInsetAdjustmentBehavior="automatic"` so the native large title
  // collapses and blurs like Profil. No `Screen fixed` wrapper (margins and
  // bottom inset come from the content container via `useBottomInset`).
  // Skeleton / empty states render through `ListEmptyComponent` so the list
  // stays mounted; there are no header controls on this tab.
  return (
    // H-013: the native large title replaces the branded Wordmark header
    // (tap-to-top on the wordmark goes with it). J-006: the streak badge
    // lives in the native headerRight — the first card starts right under
    // the large title. J-001: the root app background shows through the
    // transparent surface.
    <FlatList
      ref={listRef}
      style={styles.flex}
      data={!isReady ? [] : list}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 16 }]}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={null}
      ListEmptyComponent={!isReady ? skeletons : list.length === 0 ? empty : null}
      renderItem={renderItem}
      getItemLayout={getItemLayout}
      windowSize={7}
      refreshing={refreshing}
      onRefresh={onRefresh}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        loadingMore ? (
          <View style={styles.footer}>
            <Skeleton height={CARD_H} radius={12} />
            <Skeleton height={CARD_H} radius={12} />
          </View>
        ) : null
      }
    />
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: space.md, paddingHorizontal: screenMargin },
  item: { gap: space.md },
  footer: { gap: space.md },
  skeletons: { gap: space.md },
  empty: { gap: space.md },
})