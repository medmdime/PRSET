import React, { useMemo, useRef, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Skeleton } from '@/components/ui/Skeleton'
import { Wordmark } from '@/components/brand/Wordmark'
import { StreakBadge } from '@/components/home/StreakBadge'
import { SupportCard } from '@/components/home/SupportCard'
import { WorkoutCard } from '@/components/home/WorkoutCard'
import { SaveRoutineSheet, type SaveRoutineSheetHandle } from '@/components/workout/SaveRoutineSheet'
import { LogPastWorkoutSheet, type LogPastWorkoutSheetHandle } from '@/components/workout/LogPastWorkoutSheet'
import { db } from '@/db/client'
import { workouts, type Workout } from '@/db/schema'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { useLiveQuery } from 'drizzle-orm/expo-sqlite'
import { useBottomInset } from '@/components/navigation/BannerSlot'
import { deleteWorkout, listWorkouts, restoreWorkout, workoutCardPreviews } from '@/db/repo/workouts'
import { useWorkoutActions } from '@/hooks/use-workout-actions'
import { confirm } from '@/store/dialog'
import { showToast } from '@/store/toast'
import { space } from '@/theme/tokens';

const PAGE = 20
const CARD_H = 96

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
  const [menuFor, setMenuFor] = useState<Workout | null>(null)
  const menuRef = useRef<SheetHandle>(null)
  const saveRoutineRef = useRef<SaveRoutineSheetHandle>(null)
  const logPastRef = useRef<LogPastWorkoutSheetHandle>(null)
  const { editWorkout, repeatWorkout } = useWorkoutActions()
  const isReady = rows !== undefined

  const list = useMemo(() => [...((rows as unknown as Workout[]) ?? []), ...extra], [rows, extra])
  const previews = useMemo(() => {
    try {
      return workoutCardPreviews(db, list.map((w) => w.id))
    } catch {
      return {} as ReturnType<typeof workoutCardPreviews>
    }
  }, [list])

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

  const onDelete = async () => {
    if (!menuFor) return
    menuRef.current?.dismiss()
    const body = menuFor.stravaState === 'sent' ? `${t('workout.delete.body')}\n${t('strava.deleteWarning')}` : t('workout.delete.body')
    const ok = await confirm({ title: t('workout.delete.title'), body, confirmLabel: t('workout.delete.confirm'), cancelLabel: t('common.cancel'), destructive: true })
    if (ok) {
      deleteWorkout(db, menuFor.id)
      showToast({ message: t('workout.delete.done'), action: { label: t('common.undo'), onPress: () => restoreWorkout(db, menuFor.id) } })
    }
  }

  const onEdit = () => {
    if (!menuFor) return
    menuRef.current?.dismiss()
    void editWorkout(menuFor.id)
  }

  const onRepeat = () => {
    if (!menuFor) return
    menuRef.current?.dismiss()
    void repeatWorkout(menuFor.id)
  }

  const onSaveRoutine = () => {
    if (!menuFor) return
    const id = menuFor.id
    const title = menuFor.title
    menuRef.current?.dismiss()
    saveRoutineRef.current?.open(id, title)
  }

  const onShare = () => {
    if (!menuFor) return
    const id = menuFor.id
    menuRef.current?.dismiss()
    router.push(`/logger/share?workoutId=${id}` as never)
  }

  const empty = isReady && list.length === 0 ? (
    <>
      <EmptyState title={t('home.emptyTitle')} body={t('home.emptyBody')} cta={{ title: t('home.emptyCta'), onPress: () => router.push('/(tabs)/workout' as never) }} />
      <Button title={t('home.logPast')} variant="ghost" onPress={() => logPastRef.current?.open()} />
    </>
  ) : null

  return (
    <Screen title={<Wordmark size={34} />} accessory={<StreakBadge />} fixed>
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
          data={list}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 16 }]}
          renderItem={({ item, index }) => (
            <View style={styles.item}>
              <WorkoutCard
                workout={item}
                preview={previews[item.id]}
                onMenu={() => {
                  setMenuFor(item)
                  menuRef.current?.present()
                }}
              />
              {index === 2 ? <SupportCard /> : null}
            </View>
          )}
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
      <Sheet ref={menuRef} snapPoints={['44%']}>
        <View style={styles.menu}>
          <Button title={t('workout.actions.edit')} variant="ghost" onPress={onEdit} />
          <Button title={t('workout.actions.repeat')} variant="ghost" onPress={onRepeat} />
          <Button title={t('home.menu.share')} variant="ghost" onPress={onShare} />
          <Button title={t('workout.actions.saveAsRoutine')} variant="ghost" onPress={onSaveRoutine} />
          <Button title={t('workout.actions.delete')} variant="ghost" onPress={() => void onDelete()} />
        </View>
      </Sheet>
      <SaveRoutineSheet ref={saveRoutineRef} />
      <LogPastWorkoutSheet ref={logPastRef} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  list: { gap: space.md, paddingHorizontal: space.lg },
  item: { gap: space.md },
  footer: { gap: space.md },
  skeletons: { gap: space.md, paddingHorizontal: space.lg },
  menu: { gap: space.sm },
})