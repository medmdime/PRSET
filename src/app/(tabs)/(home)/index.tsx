import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import * as DropdownMenu from '@rn-primitives/dropdown-menu'
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { Skeleton } from '@/components/ui/Skeleton'
import { Text } from '@/components/ui/Text'
import { StreakBadge } from '@/components/home/StreakBadge'
import { SupportCard } from '@/components/home/SupportCard'
import { WorkoutCard } from '@/components/home/WorkoutCard'
import { db } from '@/db/client'
import { workouts, type Workout } from '@/db/schema'
import { useBottomInset } from '@/components/navigation/BannerSlot'
import { deleteWorkout, listWorkouts, restoreWorkout, workoutCardPreviews, type WorkoutCardPreview } from '@/db/repo/workouts'
import { useWorkoutActions } from '@/hooks/use-workout-actions'
import { confirm } from '@/store/dialog'
import { showToast } from '@/store/toast'
import { useTheme } from '@/theme/ThemeProvider'
import { spring } from '@/theme/motion'
import { radius, screenMargin, space } from '@/theme/tokens';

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
 * Positions the card menu at the measured anchor (spec 02-home: the menu is
 * anchored to the ⋯). The ⋯ button itself is owned by WorkoutCard (G-009),
 * so the row view is measured and the top-right corner — the ⋯ area — is
 * used as the trigger position.
 */
function CardMenuAnchor({ pageX, pageY }: { pageX: number | undefined; pageY: number | undefined }) {
  const { setTriggerPosition, onOpenChange } = DropdownMenu.useRootContext()
  useEffect(() => {
    if (pageX === undefined || pageY === undefined) return
    setTriggerPosition({ width: 0, height: 0, pageX, pageY })
    onOpenChange(true)
  }, [pageX, pageY, onOpenChange, setTriggerPosition])
  return null
}

/** The card ⋯ menu: exactly Partager / Modifier / Supprimer (spec 02-home). */
function CardMenuContent({ workout }: { workout: Workout }) {
  const { t } = useTranslation()
  const { c } = useTheme()
  const router = useRouter()
  const { editWorkout } = useWorkoutActions()
  const { setTriggerPosition, onOpenChange } = DropdownMenu.useRootContext()

  const close = () => {
    setTriggerPosition(null)
    onOpenChange(false)
  }

  const onShare = () => {
    const id = workout.id
    close()
    router.push({ pathname: '/logger/share', params: { workoutId: id } })
  }

  const onEdit = () => {
    const id = workout.id
    close()
    void editWorkout(id)
  }

  const onDelete = async () => {
    const target = workout
    close()
    const body = target.stravaState === 'sent' ? `${t('workoutDetail.deleteBody')}\n${t('strava.deleteWarning')}` : t('workoutDetail.deleteBody')
    const ok = await confirm({ title: t('workoutDetail.deleteTitle'), body, confirmLabel: t('workout.delete.confirm'), cancelLabel: t('common.cancel'), destructive: true })
    if (ok) {
      deleteWorkout(db, target.id)
      showToast({ message: t('home.deletedToast'), durationMs: 5000, action: { label: t('common.undo'), onPress: () => restoreWorkout(db, target.id) } })
    }
  }

  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Overlay style={StyleSheet.absoluteFill} />
      <DropdownMenu.Content
        side="bottom"
        align="end"
        sideOffset={8}
        style={{ minWidth: 200, padding: space.xs, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, backgroundColor: c.s2, borderColor: c.line }}
      >
        <DropdownMenu.Item accessibilityLabel={t('common.share')} onPress={onShare} style={styles.menuItem}>
          <Text variant="bodySm">{t('common.share')}</Text>
        </DropdownMenu.Item>
        <DropdownMenu.Item accessibilityLabel={t('common.edit')} onPress={onEdit} style={styles.menuItem}>
          <Text variant="bodySm">{t('common.edit')}</Text>
        </DropdownMenu.Item>
        <DropdownMenu.Item accessibilityLabel={t('common.delete')} onPress={() => void onDelete()} style={styles.menuItem}>
          <Text variant="bodySm" tone="fail">
            {t('common.delete')}
          </Text>
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  )
}

export default function HomeScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const bottomInset = useBottomInset()
  const { data: rows } = useLiveQuery(
    db.select().from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))).orderBy(desc(workouts.startedAt)).limit(PAGE),
  )
  const [extra, setExtra] = useState<Workout[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [menu, setMenu] = useState<{ workout: Workout; pageX: number; pageY: number } | null>(null)
  const rowRefs = useRef(new Map<string, View>())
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

  const openMenu = useCallback((workout: Workout) => {
    // Measure the row and anchor the dropdown to its top-right corner (the ⋯
    // area). WorkoutCard owns the ⋯ button itself (G-009) and only exposes
    // `onMenu`, so the row view is the closest measurable anchor.
    rowRefs.current.get(workout.id)?.measure((_x, _y, width, _height, pageX, pageY) => {
      setMenu({ workout, pageX: pageX + width, pageY })
    })
  }, [])

  const renderItem = useCallback(
    ({ item, index }: { item: Workout; index: number }) => (
      <Animated.View
        layout={rowLayoutAnimation}
        exiting={rowExitingAnimation}
        ref={(node: View | null) => {
          if (node) rowRefs.current.set(item.id, node)
          else rowRefs.current.delete(item.id)
        }}
        collapsable={false}
        style={styles.item}
      >
        <WorkoutCard workout={item} preview={previews[item.id]} onMenu={() => openMenu(item)} />
        {index === 2 ? <SupportCard /> : null}
      </Animated.View>
    ),
    [openMenu, previews],
  )

  const getItemLayout = useCallback((_: unknown, index: number) => ({ length: CARD_H, offset: (CARD_H + space.md) * index, index }), [])

  const empty = isReady && list.length === 0 ? (
    <>
      <EmptyState
        title={t('home.emptyTitle')}
        body={t('home.emptyBody')}
        cta={{ title: t('home.emptyCta'), onPress: () => router.push('/(tabs)/workout'), size: 'lg' }}
      />
      <Button title={t('home.logPast')} variant="ghost" onPress={() => router.push({ pathname: '/logger', params: { pastDate: '1' } })} />
    </>
  ) : null

  return (
    // H-013: the native large title replaces the branded Wordmark header
    // (tap-to-top on the wordmark goes with it); the streak badge moves into
    // the content. The inner list drives the large-title collapse.
    <Screen fixed>
      <View style={styles.top}>
        <StreakBadge />
      </View>
      {!isReady ? (
        <View style={styles.skeletons}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height={CARD_H} radius={12} />
          ))}
        </View>
      ) : empty ? (
        empty
      ) : (
        <FlatList
          ref={listRef}
          data={list}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 16 }]}
          contentInsetAdjustmentBehavior="automatic"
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
      )}
      <DropdownMenu.Root
        onOpenChange={(open) => {
          if (!open) setMenu(null)
        }}
      >
        <CardMenuAnchor pageX={menu?.pageX} pageY={menu?.pageY} />
        {menu ? <CardMenuContent workout={menu.workout} /> : null}
      </DropdownMenu.Root>
    </Screen>
  )
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: screenMargin, alignItems: 'flex-start' },
  list: { gap: space.md, paddingHorizontal: screenMargin },
  item: { gap: space.md },
  footer: { gap: space.md },
  skeletons: { gap: space.md, paddingHorizontal: screenMargin },
  menuItem: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.sm },
})